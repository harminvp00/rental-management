import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🏁 Creating PostgreSQL stored functions for temporary checkout reservations...');

  // Drop existing functions to avoid parameter signature duplication and overloading ambiguity
  await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS fn_reserve_inventory_item(uuid, uuid, timestamp with time zone, timestamp with time zone);');
  await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS fn_reserve_inventory_item(uuid, uuid, uuid, timestamp with time zone, timestamp with time zone);');
  await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS fn_reserve_inventory_item(uuid, uuid, timestamp with time zone, timestamp with time zone, integer);');
  await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS fn_expire_reservations();');

  // 1. Create reserve inventory item function
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION fn_reserve_inventory_item(
        p_customer_id UUID,
        p_variant_id UUID,
        p_start_date TIMESTAMPTZ,
        p_end_date TIMESTAMPTZ
    ) RETURNS UUID AS $$
    DECLARE
        v_item_id UUID;
        v_res_id UUID;
        v_expires_at TIMESTAMPTZ;
    BEGIN
        -- 1. Find the first available inventory item for the variant, locking it to prevent concurrency race conditions
        SELECT id INTO v_item_id
        FROM inventory_items
        WHERE product_variant_id = p_variant_id
          AND status = 'AVAILABLE'
          AND is_deleted = false
        LIMIT 1
        FOR UPDATE SKIP LOCKED;

        IF v_item_id IS NULL THEN
            RAISE EXCEPTION 'No available physical assets in stock for this variant';
        END IF;

        -- 2. Determine expiration time (15 minutes from now)
        v_expires_at := now() + INTERVAL '15 minutes';
        v_res_id := gen_random_uuid();

        -- 3. Create reservation record
        INSERT INTO reservations (id, customer_id, inventory_item_id, status, start_date, end_date, expires_at, created_at, updated_at)
        VALUES (v_res_id, p_customer_id, v_item_id, 'PENDING', p_start_date, p_end_date, v_expires_at, now(), now());

        -- 4. Update the inventory item
        UPDATE inventory_items
        SET status = 'RESERVED',
            current_reservation_id = v_res_id,
            updated_at = now()
        WHERE id = v_item_id;

        RETURN v_res_id;
    END;
    $$ LANGUAGE plpgsql;
  `);

  // 2. Create expire reservations sweep function
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION fn_expire_reservations() RETURNS INT AS $$
    DECLARE
        v_expired_count INT := 0;
        v_res RECORD;
    BEGIN
        FOR v_res IN
            SELECT id, inventory_item_id
            FROM reservations
            WHERE status = 'PENDING'
              AND expires_at <= now()
        LOOP
            -- Reset inventory item status back to AVAILABLE
            UPDATE inventory_items
            SET status = 'AVAILABLE',
                current_reservation_id = NULL,
                updated_at = now()
            WHERE id = v_res.inventory_item_id
              AND current_reservation_id = v_res.id;

            -- Mark reservation as EXPIRED
            UPDATE reservations
            SET status = 'EXPIRED',
                updated_at = now()
            WHERE id = v_res.id;

            v_expired_count := v_expired_count + 1;
        END LOOP;

        RETURN v_expired_count;
    END;
    $$ LANGUAGE plpgsql;
  `);

  console.log('✅ Temporary hold reservation stored procedures applied successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error executing stored procedures script:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
