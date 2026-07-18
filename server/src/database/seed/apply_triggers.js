import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🏁 Creating PostgreSQL DB triggers for inventory management...');

  // 1. Drop existing triggers if they exist
  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS trg_bump_inventory_item_version ON inventory_items;
    DROP TRIGGER IF EXISTS trg_validate_inventory_status_transition ON inventory_items;
    DROP FUNCTION IF EXISTS fn_bump_inventory_item_version;
    DROP FUNCTION IF EXISTS fn_validate_inventory_status_transition;
  `).catch(e => console.log('Cleanup warning (safe to ignore):', e.message));

  // 2. Create version bump trigger
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION fn_bump_inventory_item_version()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.version := OLD.version + 1;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER trg_bump_inventory_item_version
    BEFORE UPDATE ON inventory_items
    FOR EACH ROW
    EXECUTE FUNCTION fn_bump_inventory_item_version();
  `);

  // 3. Create status transition validation trigger
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION fn_validate_inventory_status_transition()
    RETURNS TRIGGER AS $$
    BEGIN
        IF OLD.status = 'RETIRED' AND NEW.status != 'RETIRED' THEN
            RAISE EXCEPTION 'Inventory item is RETIRED and cannot change status';
        END IF;
        
        -- Support general transition constraints
        IF OLD.status = 'AVAILABLE' AND NEW.status NOT IN ('RESERVED', 'RENTED', 'IN_REPAIR', 'RETIRED') THEN
            RAISE EXCEPTION 'Illegal inventory status transition AVAILABLE -> %', NEW.status;
        END IF;
        
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER trg_validate_inventory_status_transition
    BEFORE UPDATE ON inventory_items
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION fn_validate_inventory_status_transition();
  `);

  console.log('✅ All inventory database triggers created successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error applying triggers:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
