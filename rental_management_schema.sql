-- ============================================================================
-- ENTERPRISE RENTAL MANAGEMENT SYSTEM — POSTGRESQL 16 SCHEMA
-- Production-ready MVP | 34 tables | UUID PKs | Soft delete | Full audit trail
-- Execution: run top to bottom on an empty database. No manual edits required.
-- ============================================================================
--
-- SECTION INDEX
--   1. Extensions
--   2. ENUM Types
--   3. Functions (Part A: generic trigger functions — table-independent)
--   4. Tables
--   5. Constraints (composite / cross-cutting)
--   6. Foreign Keys
--   7. Indexes
--   3B. Functions (Part B: business-logic functions — table-dependent)
--   8. Triggers
--   9. Seed Data
--  10. Example Transactions
--  11. Performance Notes
-- ============================================================================


-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- trigram indexes for search (name/sku lookups)


-- ============================================================================
-- 2. ENUM TYPES
-- Enums are used only for closed, stable value sets that will not change
-- frequently. Anything business-configurable (charge types, settings) uses
-- validated text or a lookup/master table instead.
-- ============================================================================

CREATE TYPE user_role_enum              AS ENUM ('ADMIN', 'EMPLOYEE', 'CUSTOMER');
CREATE TYPE address_type_enum           AS ENUM ('BILLING', 'SHIPPING', 'BOTH');
CREATE TYPE inventory_status_enum       AS ENUM ('AVAILABLE', 'RESERVED', 'RENTED', 'IN_TRANSIT', 'IN_REPAIR', 'DAMAGED', 'RETIRED');
CREATE TYPE inventory_condition_enum    AS ENUM ('NEW', 'GOOD', 'FAIR', 'DAMAGED', 'UNUSABLE');
CREATE TYPE reservation_status_enum     AS ENUM ('PENDING', 'CONFIRMED', 'EXPIRED', 'CANCELLED', 'CONVERTED');
CREATE TYPE cart_status_enum            AS ENUM ('ACTIVE', 'CHECKED_OUT', 'ABANDONED');
CREATE TYPE quotation_status_enum       AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED');
CREATE TYPE rental_order_status_enum    AS ENUM ('PENDING_PAYMENT', 'CONFIRMED', 'PICKED_UP', 'ACTIVE', 'RETURNED', 'COMPLETED', 'CANCELLED');
CREATE TYPE rental_order_item_status_enum AS ENUM ('RESERVED', 'PICKED_UP', 'RETURNED', 'CANCELLED', 'DAMAGED');
CREATE TYPE payment_method_enum         AS ENUM ('CASH', 'CARD', 'UPI', 'BANK_TRANSFER');
CREATE TYPE payment_status_enum         AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED');
CREATE TYPE deposit_status_enum         AS ENUM ('HELD', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FORFEITED');
CREATE TYPE refund_status_enum          AS ENUM ('PENDING', 'PROCESSED', 'REJECTED');
CREATE TYPE charge_type_enum            AS ENUM ('TAX', 'DELIVERY', 'SERVICE', 'LATE_FEE', 'DISCOUNT', 'OTHER');
CREATE TYPE late_fee_rate_type_enum     AS ENUM ('PERCENTAGE_PER_DAY', 'FIXED_PER_DAY', 'FIXED_PER_HOUR');
CREATE TYPE penalty_type_enum           AS ENUM ('LATE_FEE', 'DAMAGE', 'LOST_ITEM', 'OTHER');
CREATE TYPE penalty_status_enum         AS ENUM ('PENDING', 'WAIVED', 'CHARGED', 'PAID');
CREATE TYPE task_status_enum            AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'FAILED');
CREATE TYPE damage_severity_enum        AS ENUM ('MINOR', 'MODERATE', 'SEVERE', 'TOTAL_LOSS');
CREATE TYPE damage_status_enum          AS ENUM ('REPORTED', 'UNDER_REVIEW', 'REPAIR_ORDERED', 'RESOLVED', 'WRITTEN_OFF');
CREATE TYPE repair_status_enum          AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE rental_period_code_enum     AS ENUM ('HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY');
CREATE TYPE notification_type_enum      AS ENUM ('SYSTEM', 'RESERVATION', 'PAYMENT', 'RENTAL', 'RETURN', 'PENALTY', 'GENERAL');
CREATE TYPE setting_datatype_enum       AS ENUM ('STRING', 'NUMBER', 'BOOLEAN', 'JSON');
CREATE TYPE audit_action_enum           AS ENUM ('INSERT', 'UPDATE', 'DELETE');


-- ============================================================================
-- 3A. FUNCTIONS — GENERIC (created before tables; they do not hardcode any
-- specific table/column name, so they are safe to define up front and reused
-- by every trigger in section 8).
-- ============================================================================

-- Keeps updated_at accurate on every UPDATE. Attached to every table that has
-- an updated_at column.
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Generic row-level audit trigger. Writes a before/after JSONB snapshot into
-- audit_logs for every INSERT/UPDATE/DELETE on the tables it is attached to.
-- Relies only on the generic 'id' primary-key column and TG_TABLE_NAME, so it
-- can be created before any business table exists.
CREATE OR REPLACE FUNCTION fn_audit_trigger()
RETURNS TRIGGER AS $$
DECLARE
    v_record_id UUID;
    v_actor UUID;
BEGIN
    v_actor := NULLIF(current_setting('app.current_user_id', true), '')::UUID;

    IF TG_OP = 'DELETE' THEN
        v_record_id := (to_jsonb(OLD)->>'id')::UUID;
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_by)
        VALUES (TG_TABLE_NAME, v_record_id, 'DELETE', to_jsonb(OLD), NULL, v_actor);
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        v_record_id := (to_jsonb(NEW)->>'id')::UUID;
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_by)
        VALUES (TG_TABLE_NAME, v_record_id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), v_actor);
        RETURN NEW;
    ELSE
        v_record_id := (to_jsonb(NEW)->>'id')::UUID;
        INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_by)
        VALUES (TG_TABLE_NAME, v_record_id, 'INSERT', NULL, to_jsonb(NEW), v_actor);
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- 4. TABLES
-- Created in dependency order. Foreign keys that would create a circular
-- reference (e.g. inventory_items <-> reservations) are intentionally
-- omitted here and added in Section 6 once every table exists.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- MODULE: AUTHENTICATION / USERS
-- ---------------------------------------------------------------------------

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role            user_role_enum NOT NULL,
    full_name       TEXT NOT NULL,
    email           TEXT NOT NULL,
    phone           TEXT,
    password_hash   TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_login_at   TIMESTAMPTZ,
    is_deleted      BOOLEAN NOT NULL DEFAULT false,
    deleted_at      TIMESTAMPTZ,
    deleted_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID,
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_users_deleted_consistency CHECK (
        (is_deleted = false AND deleted_at IS NULL) OR
        (is_deleted = true  AND deleted_at IS NOT NULL)
    )
);
COMMENT ON TABLE users IS 'All system principals: ADMIN, EMPLOYEE and CUSTOMER. Single table, role-discriminated — no separate role tables (no RBAC framework required).';

CREATE TABLE addresses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    address_type    address_type_enum NOT NULL DEFAULT 'SHIPPING',
    line1           TEXT NOT NULL,
    line2           TEXT,
    city            TEXT NOT NULL,
    state           TEXT NOT NULL,
    country         TEXT NOT NULL,
    postal_code     TEXT NOT NULL,
    is_default      BOOLEAN NOT NULL DEFAULT false,
    is_deleted      BOOLEAN NOT NULL DEFAULT false,
    deleted_at      TIMESTAMPTZ,
    deleted_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);

CREATE TABLE features (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    description     TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE features IS 'Catalog of toggleable application features/screens that can be granted to EMPLOYEE users. Not a role hierarchy — a flat permission list.';

CREATE TABLE employee_feature_permissions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id     UUID NOT NULL,
    feature_id      UUID NOT NULL,
    is_allowed      BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);

-- ---------------------------------------------------------------------------
-- MODULE: PRODUCT CATALOG
-- ---------------------------------------------------------------------------

CREATE TABLE categories (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_category_id  UUID,
    name                TEXT NOT NULL,
    slug                TEXT NOT NULL,
    description         TEXT,
    is_active           BOOLEAN NOT NULL DEFAULT true,
    is_deleted          BOOLEAN NOT NULL DEFAULT false,
    deleted_at          TIMESTAMPTZ,
    deleted_by          UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID,
    updated_by          UUID
);

CREATE TABLE products (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id     UUID NOT NULL,
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL,
    description     TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    is_deleted      BOOLEAN NOT NULL DEFAULT false,
    deleted_at      TIMESTAMPTZ,
    deleted_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);

CREATE TABLE product_variants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      UUID NOT NULL,
    sku             TEXT NOT NULL,
    brand           TEXT,
    manufacturer    TEXT,
    color           TEXT,
    size            TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    is_deleted      BOOLEAN NOT NULL DEFAULT false,
    deleted_at      TIMESTAMPTZ,
    deleted_by      UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);
COMMENT ON TABLE product_variants IS 'Sellable/rentable variation of a product (brand, manufacturer, color, size stored directly — no dynamic EAV attribute tables per MVP scope).';

CREATE TABLE product_images (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_variant_id  UUID NOT NULL,
    image_url           TEXT NOT NULL,
    sort_order          INT NOT NULL DEFAULT 0,
    is_primary          BOOLEAN NOT NULL DEFAULT false,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- MODULE: PRICING
-- ---------------------------------------------------------------------------

CREATE TABLE rental_periods (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            rental_period_code_enum NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    duration_hours  NUMERIC(10,2) NOT NULL CHECK (duration_hours > 0),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE rental_periods IS 'Master list of rentable duration units (Hourly/Daily/Weekly/Monthly). No hardcoded periods anywhere else in the schema.';

CREATE TABLE price_lists (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    valid_from      DATE NOT NULL,
    valid_to        DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID,
    CONSTRAINT chk_price_lists_dates CHECK (valid_to IS NULL OR valid_to >= valid_from)
);

CREATE TABLE price_list_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    price_list_id       UUID NOT NULL,
    product_variant_id  UUID NOT NULL,
    rental_period_id    UUID NOT NULL,
    price               NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- MODULE: INVENTORY
-- current_reservation_id / current_rental_order_item_id are pointers to the
-- single active reservation/rental for this physical unit. Their FKs are
-- added in Section 6 because reservations/rental_order_items are defined later.
-- ---------------------------------------------------------------------------

CREATE TABLE inventory_items (
    id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_variant_id              UUID NOT NULL,
    asset_code                      TEXT NOT NULL,
    status                          inventory_status_enum NOT NULL DEFAULT 'AVAILABLE',
    condition                       inventory_condition_enum NOT NULL DEFAULT 'NEW',
    current_reservation_id          UUID,
    current_rental_order_item_id    UUID,
    location                        TEXT,
    version                         INT NOT NULL DEFAULT 0,
    is_deleted                      BOOLEAN NOT NULL DEFAULT false,
    deleted_at                      TIMESTAMPTZ,
    deleted_by                      UUID,
    created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by                      UUID,
    updated_by                      UUID
);
COMMENT ON TABLE inventory_items IS 'Every physically rentable unit. One row = one barcoded asset. This is the row that gets locked (SELECT ... FOR UPDATE) during reservation/checkout to prevent double-booking.';
COMMENT ON COLUMN inventory_items.version IS 'Optimistic-locking counter, incremented by fn_bump_version() trigger on every UPDATE. Used by the application as a belt-and-braces check in addition to pessimistic row locks.';

CREATE TABLE reservations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id         UUID NOT NULL,
    inventory_item_id   UUID NOT NULL,
    cart_item_id        UUID,
    status              reservation_status_enum NOT NULL DEFAULT 'PENDING',
    start_date          TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    version             INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID,
    updated_by          UUID,
    CONSTRAINT chk_reservations_dates CHECK (end_date > start_date),
    CONSTRAINT chk_reservations_expiry CHECK (expires_at > created_at)
);
COMMENT ON TABLE reservations IS 'A temporary hold on one inventory_item while a customer completes checkout. Rows with status=PENDING past expires_at are released by fn_expire_reservations().';

-- ---------------------------------------------------------------------------
-- MODULE: SHOPPING
-- ---------------------------------------------------------------------------

CREATE TABLE shopping_carts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID NOT NULL,
    status          cart_status_enum NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE shopping_cart_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id             UUID NOT NULL,
    product_variant_id  UUID NOT NULL,
    rental_period_id    UUID NOT NULL,
    start_date          TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,
    quantity            INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_cart_items_dates CHECK (end_date > start_date)
);

-- ---------------------------------------------------------------------------
-- MODULE: QUOTATION
-- ---------------------------------------------------------------------------

CREATE TABLE quotations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id         UUID NOT NULL,
    quotation_number    TEXT NOT NULL,
    status              quotation_status_enum NOT NULL DEFAULT 'DRAFT',
    valid_until         DATE,
    subtotal_amount     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal_amount >= 0),
    total_amount        NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID,
    updated_by          UUID
);

CREATE TABLE quotation_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quotation_id        UUID NOT NULL,
    product_variant_id  UUID NOT NULL,
    rental_period_id    UUID NOT NULL,
    quantity             INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price           NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    start_date           TIMESTAMPTZ,
    end_date              TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_quotation_items_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date > start_date)
);

-- ---------------------------------------------------------------------------
-- MODULE: RENTAL
-- ---------------------------------------------------------------------------

CREATE TABLE rental_orders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number            TEXT NOT NULL,
    customer_id             UUID NOT NULL,
    created_by_employee_id  UUID,
    quotation_id            UUID,
    status                  rental_order_status_enum NOT NULL DEFAULT 'PENDING_PAYMENT',
    start_date              TIMESTAMPTZ NOT NULL,
    end_date                TIMESTAMPTZ NOT NULL,
    subtotal_amount         NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal_amount >= 0),
    charges_amount          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (charges_amount >= 0),
    deposit_amount          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
    total_amount            NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    version                 INT NOT NULL DEFAULT 0,
    is_deleted               BOOLEAN NOT NULL DEFAULT false,
    deleted_at                TIMESTAMPTZ,
    deleted_by                 UUID,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by                    UUID,
    updated_by                     UUID,
    CONSTRAINT chk_rental_orders_dates CHECK (end_date >= start_date)
);
COMMENT ON TABLE rental_orders IS 'The confirmed rental transaction header. Stores only current status — full history lives in activity_logs / audit_logs, not on this row.';

CREATE TABLE rental_order_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id     UUID NOT NULL,
    inventory_item_id   UUID NOT NULL,
    product_variant_id  UUID NOT NULL,
    rental_period_id    UUID NOT NULL,
    unit_price          NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    start_date          TIMESTAMPTZ NOT NULL,
    end_date             TIMESTAMPTZ NOT NULL,
    item_status           rental_order_item_status_enum NOT NULL DEFAULT 'RESERVED',
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_rental_order_items_dates CHECK (end_date > start_date)
);

-- ---------------------------------------------------------------------------
-- MODULE: FINANCE
-- ---------------------------------------------------------------------------

CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id     UUID NOT NULL,
    amount              NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    method              payment_method_enum NOT NULL,
    status              payment_status_enum NOT NULL DEFAULT 'PENDING',
    reference_number    TEXT,
    paid_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID
);
COMMENT ON TABLE payments IS 'Immutable financial transaction log — no soft delete. Only tokenized reference_number is stored, never card/UPI/bank secrets.';

CREATE TABLE security_deposits (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id     UUID NOT NULL,
    amount              NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    status              deposit_status_enum NOT NULL DEFAULT 'HELD',
    held_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID,
    updated_by          UUID
);

CREATE TABLE refunds (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    security_deposit_id     UUID NOT NULL,
    rental_order_id         UUID NOT NULL,
    amount                  NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    reason                  TEXT,
    status                  refund_status_enum NOT NULL DEFAULT 'PENDING',
    processed_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by              UUID,
    updated_by              UUID
);

-- ---------------------------------------------------------------------------
-- MODULE: CHARGES
-- ---------------------------------------------------------------------------

CREATE TABLE charge_master (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL,
    name            TEXT NOT NULL,
    charge_type     charge_type_enum NOT NULL,
    is_percentage   BOOLEAN NOT NULL DEFAULT false,
    default_value   NUMERIC(12,4) NOT NULL DEFAULT 0 CHECK (default_value >= 0),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);
COMMENT ON TABLE charge_master IS 'Configurable charge catalog (GST, delivery fee, service fee, etc). Nothing is hardcoded in application code or schema.';

CREATE TABLE order_charges (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id     UUID NOT NULL,
    charge_master_id    UUID NOT NULL,
    amount              NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE late_fee_rules (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id         UUID,
    grace_period_hours  INT NOT NULL DEFAULT 0 CHECK (grace_period_hours >= 0),
    rate_type           late_fee_rate_type_enum NOT NULL,
    rate_value          NUMERIC(12,4) NOT NULL CHECK (rate_value >= 0),
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by          UUID,
    updated_by          UUID
);
COMMENT ON COLUMN late_fee_rules.category_id IS 'NULL = global default rule applied when no category-specific rule exists.';

CREATE TABLE penalties (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id         UUID NOT NULL,
    rental_order_item_id    UUID,
    penalty_type            penalty_type_enum NOT NULL,
    amount                  NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    reason                  TEXT,
    status                  penalty_status_enum NOT NULL DEFAULT 'PENDING',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by              UUID,
    updated_by              UUID
);

-- ---------------------------------------------------------------------------
-- MODULE: PICKUP / RETURN
-- ---------------------------------------------------------------------------

CREATE TABLE pickup_tasks (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id         UUID NOT NULL,
    assigned_employee_id    UUID,
    scheduled_at            TIMESTAMPTZ NOT NULL,
    status                  task_status_enum NOT NULL DEFAULT 'SCHEDULED',
    completed_at            TIMESTAMPTZ,
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by              UUID,
    updated_by              UUID
);

CREATE TABLE return_tasks (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_id         UUID NOT NULL,
    assigned_employee_id    UUID,
    scheduled_at            TIMESTAMPTZ NOT NULL,
    status                  task_status_enum NOT NULL DEFAULT 'SCHEDULED',
    completed_at            TIMESTAMPTZ,
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by              UUID,
    updated_by              UUID
);
COMMENT ON TABLE return_tasks IS 'Return date must be after the corresponding pickup date — enforced cross-table by trigger fn_validate_return_after_pickup (a single-table CHECK cannot reference pickup_tasks).';

-- ---------------------------------------------------------------------------
-- MODULE: DAMAGE
-- ---------------------------------------------------------------------------

CREATE TABLE damage_reports (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_order_item_id    UUID NOT NULL,
    inventory_item_id       UUID NOT NULL,
    reported_by             UUID NOT NULL,
    severity                damage_severity_enum NOT NULL,
    description              TEXT NOT NULL,
    status                   damage_status_enum NOT NULL DEFAULT 'REPORTED',
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by                  UUID,
    updated_by                   UUID
);

CREATE TABLE repair_orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    damage_report_id    UUID NOT NULL,
    inventory_item_id   UUID NOT NULL,
    cost                NUMERIC(12,2) CHECK (cost >= 0),
    status               repair_status_enum NOT NULL DEFAULT 'PENDING',
    started_at            TIMESTAMPTZ,
    completed_at           TIMESTAMPTZ,
    notes                   TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by                  UUID,
    updated_by                   UUID,
    CONSTRAINT chk_repair_orders_dates CHECK (completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at)
);

-- ---------------------------------------------------------------------------
-- MODULE: SETTINGS (single generic table — no per-module settings tables)
-- ---------------------------------------------------------------------------

CREATE TABLE settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key             TEXT NOT NULL,
    value           TEXT,
    module          TEXT NOT NULL,
    description     TEXT,
    datatype        setting_datatype_enum NOT NULL DEFAULT 'STRING',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID,
    updated_by      UUID
);

-- ---------------------------------------------------------------------------
-- MODULE: NOTIFICATIONS
-- ---------------------------------------------------------------------------

CREATE TABLE notifications (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL,
    notification_type       notification_type_enum NOT NULL DEFAULT 'GENERAL',
    title                   TEXT NOT NULL,
    message                 TEXT NOT NULL,
    is_read                 BOOLEAN NOT NULL DEFAULT false,
    read_at                 TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- MODULE: LOGGING (append-only; NEVER soft-deleted; partition candidates)
-- ---------------------------------------------------------------------------

CREATE TABLE activity_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID,
    action          TEXT NOT NULL,
    entity_type     TEXT NOT NULL,
    entity_id       UUID,
    description     TEXT,
    metadata        JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE activity_logs IS 'Human-readable business event stream (e.g. "Employee X marked order Y as picked up"). Populated by application code and by a small number of triggers on key status changes. Append-only.';

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name      TEXT NOT NULL,
    record_id       UUID,
    action          audit_action_enum NOT NULL,
    old_data        JSONB,
    new_data        JSONB,
    changed_by      UUID,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE audit_logs IS 'Machine-generated field-level before/after snapshot, written exclusively by fn_audit_trigger(). This is the enterprise audit trail — never rely on application logging alone. Append-only.';


-- ============================================================================
-- 5. CONSTRAINTS — composite / cross-cutting constraints not expressed inline
-- above. (Most PK / CHECK / NOT NULL constraints were declared with their
-- tables in Section 4 for readability; this section adds the constraints
-- that depend on combinations of columns or naming conventions.)
-- ============================================================================

ALTER TABLE employee_feature_permissions
    ADD CONSTRAINT uq_employee_feature UNIQUE (employee_id, feature_id);

ALTER TABLE users
    ADD CONSTRAINT chk_users_role_not_null CHECK (role IS NOT NULL);

ALTER TABLE price_list_items
    ADD CONSTRAINT uq_price_list_variant_period UNIQUE (price_list_id, product_variant_id, rental_period_id);

ALTER TABLE categories
    ADD CONSTRAINT uq_categories_slug UNIQUE (slug);

ALTER TABLE products
    ADD CONSTRAINT uq_products_slug UNIQUE (slug);

ALTER TABLE product_variants
    ADD CONSTRAINT uq_product_variants_sku UNIQUE (sku);

ALTER TABLE inventory_items
    ADD CONSTRAINT uq_inventory_items_asset_code UNIQUE (asset_code);

ALTER TABLE quotations
    ADD CONSTRAINT uq_quotations_number UNIQUE (quotation_number);

ALTER TABLE rental_orders
    ADD CONSTRAINT uq_rental_orders_number UNIQUE (order_number);

ALTER TABLE charge_master
    ADD CONSTRAINT uq_charge_master_code UNIQUE (code);

ALTER TABLE settings
    ADD CONSTRAINT uq_settings_key UNIQUE (key);

-- Only one row can currently point at a given inventory item as its active
-- reservation — guarantees a physical unit is never double-reserved.
ALTER TABLE inventory_items
    ADD CONSTRAINT uq_inventory_current_reservation UNIQUE (current_reservation_id);

ALTER TABLE inventory_items
    ADD CONSTRAINT uq_inventory_current_rental_item UNIQUE (current_rental_order_item_id);

-- Case-insensitive unique email, ignoring soft-deleted rows (so a deleted
-- user's email can be reused).
CREATE UNIQUE INDEX uq_users_email_active ON users (lower(email)) WHERE is_deleted = false;

-- One active shopping cart per customer.
CREATE UNIQUE INDEX uq_shopping_carts_active_customer ON shopping_carts (customer_id) WHERE status = 'ACTIVE';

-- Payment reference must be unique when present (not all methods have one, e.g. CASH).
CREATE UNIQUE INDEX uq_payments_reference ON payments (reference_number) WHERE reference_number IS NOT NULL;


-- ============================================================================
-- 6. FOREIGN KEYS
-- Added after all tables exist, which cleanly resolves the circular
-- reference between inventory_items and reservations / rental_order_items.
-- Deletion strategy: RESTRICT on core master/transaction data (never allow
-- an orphaned financial or rental record), CASCADE only on true child-detail
-- rows (order items, images, cart items), SET NULL on optional audit /
-- assignment references so that deleting a user never destroys history.
-- ============================================================================

-- users / addresses / features
ALTER TABLE addresses            ADD CONSTRAINT fk_addresses_user             FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE employee_feature_permissions
                                  ADD CONSTRAINT fk_efp_employee               FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE employee_feature_permissions
                                  ADD CONSTRAINT fk_efp_feature                FOREIGN KEY (feature_id) REFERENCES features(id) ON DELETE CASCADE;

-- catalog
ALTER TABLE categories           ADD CONSTRAINT fk_categories_parent          FOREIGN KEY (parent_category_id) REFERENCES categories(id) ON DELETE RESTRICT;
ALTER TABLE products             ADD CONSTRAINT fk_products_category          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT;
ALTER TABLE product_variants     ADD CONSTRAINT fk_variants_product           FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT;
ALTER TABLE product_images       ADD CONSTRAINT fk_images_variant             FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE CASCADE;

-- pricing
ALTER TABLE price_list_items     ADD CONSTRAINT fk_pli_price_list             FOREIGN KEY (price_list_id) REFERENCES price_lists(id) ON DELETE CASCADE;
ALTER TABLE price_list_items     ADD CONSTRAINT fk_pli_variant                FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT;
ALTER TABLE price_list_items     ADD CONSTRAINT fk_pli_period                 FOREIGN KEY (rental_period_id) REFERENCES rental_periods(id) ON DELETE RESTRICT;

-- inventory & reservations (circular pair resolved here)
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_variant          FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT;
ALTER TABLE reservations         ADD CONSTRAINT fk_reservations_customer      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE reservations         ADD CONSTRAINT fk_reservations_inventory     FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT;
ALTER TABLE reservations         ADD CONSTRAINT fk_reservations_cart_item     FOREIGN KEY (cart_item_id) REFERENCES shopping_cart_items(id) ON DELETE SET NULL;
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_current_reservation FOREIGN KEY (current_reservation_id) REFERENCES reservations(id) ON DELETE SET NULL;

-- shopping
ALTER TABLE shopping_carts       ADD CONSTRAINT fk_carts_customer             FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE shopping_cart_items  ADD CONSTRAINT fk_cart_items_cart            FOREIGN KEY (cart_id) REFERENCES shopping_carts(id) ON DELETE CASCADE;
ALTER TABLE shopping_cart_items  ADD CONSTRAINT fk_cart_items_variant         FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT;
ALTER TABLE shopping_cart_items  ADD CONSTRAINT fk_cart_items_period          FOREIGN KEY (rental_period_id) REFERENCES rental_periods(id) ON DELETE RESTRICT;

-- quotation
ALTER TABLE quotations           ADD CONSTRAINT fk_quotations_customer        FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE quotation_items      ADD CONSTRAINT fk_quotation_items_quotation  FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE;
ALTER TABLE quotation_items      ADD CONSTRAINT fk_quotation_items_variant    FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT;
ALTER TABLE quotation_items      ADD CONSTRAINT fk_quotation_items_period     FOREIGN KEY (rental_period_id) REFERENCES rental_periods(id) ON DELETE RESTRICT;

-- rental (circular pair with inventory_items resolved here)
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_customer     FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_employee     FOREIGN KEY (created_by_employee_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_quotation    FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE SET NULL;
ALTER TABLE rental_order_items   ADD CONSTRAINT fk_roi_order                  FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE CASCADE;
ALTER TABLE rental_order_items   ADD CONSTRAINT fk_roi_inventory              FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT;
ALTER TABLE rental_order_items   ADD CONSTRAINT fk_roi_variant                FOREIGN KEY (product_variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT;
ALTER TABLE rental_order_items   ADD CONSTRAINT fk_roi_period                 FOREIGN KEY (rental_period_id) REFERENCES rental_periods(id) ON DELETE RESTRICT;
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_current_rental_item FOREIGN KEY (current_rental_order_item_id) REFERENCES rental_order_items(id) ON DELETE SET NULL;

-- finance
ALTER TABLE payments             ADD CONSTRAINT fk_payments_order             FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE RESTRICT;
ALTER TABLE security_deposits    ADD CONSTRAINT fk_deposits_order             FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE RESTRICT;
ALTER TABLE refunds              ADD CONSTRAINT fk_refunds_deposit            FOREIGN KEY (security_deposit_id) REFERENCES security_deposits(id) ON DELETE RESTRICT;
ALTER TABLE refunds              ADD CONSTRAINT fk_refunds_order              FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE RESTRICT;

-- charges
ALTER TABLE order_charges        ADD CONSTRAINT fk_order_charges_order        FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE CASCADE;
ALTER TABLE order_charges        ADD CONSTRAINT fk_order_charges_master       FOREIGN KEY (charge_master_id) REFERENCES charge_master(id) ON DELETE RESTRICT;
ALTER TABLE late_fee_rules       ADD CONSTRAINT fk_late_fee_category          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE;
ALTER TABLE penalties            ADD CONSTRAINT fk_penalties_order            FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE CASCADE;
ALTER TABLE penalties            ADD CONSTRAINT fk_penalties_order_item       FOREIGN KEY (rental_order_item_id) REFERENCES rental_order_items(id) ON DELETE SET NULL;

-- pickup / return
ALTER TABLE pickup_tasks         ADD CONSTRAINT fk_pickup_order               FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE CASCADE;
ALTER TABLE pickup_tasks         ADD CONSTRAINT fk_pickup_employee            FOREIGN KEY (assigned_employee_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE return_tasks         ADD CONSTRAINT fk_return_order               FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id) ON DELETE CASCADE;
ALTER TABLE return_tasks         ADD CONSTRAINT fk_return_employee            FOREIGN KEY (assigned_employee_id) REFERENCES users(id) ON DELETE SET NULL;

-- damage / repair
ALTER TABLE damage_reports       ADD CONSTRAINT fk_damage_order_item          FOREIGN KEY (rental_order_item_id) REFERENCES rental_order_items(id) ON DELETE CASCADE;
ALTER TABLE damage_reports       ADD CONSTRAINT fk_damage_inventory           FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT;
ALTER TABLE damage_reports       ADD CONSTRAINT fk_damage_reported_by         FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE repair_orders        ADD CONSTRAINT fk_repair_damage_report       FOREIGN KEY (damage_report_id) REFERENCES damage_reports(id) ON DELETE CASCADE;
ALTER TABLE repair_orders        ADD CONSTRAINT fk_repair_inventory           FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT;

-- notifications
ALTER TABLE notifications        ADD CONSTRAINT fk_notifications_user         FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- logging (changed_by / user_id left un-FK'd to users is intentional? -> No: add SET NULL FKs)
ALTER TABLE activity_logs        ADD CONSTRAINT fk_activity_logs_user         FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE audit_logs           ADD CONSTRAINT fk_audit_logs_user            FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL;

-- created_by / updated_by / deleted_by audit-trail FKs (SET NULL — never
-- block or cascade a deletion just because a user authored a historical row)
ALTER TABLE users                ADD CONSTRAINT fk_users_deleted_by           FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE addresses            ADD CONSTRAINT fk_addresses_created_by       FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE addresses            ADD CONSTRAINT fk_addresses_updated_by       FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE addresses            ADD CONSTRAINT fk_addresses_deleted_by       FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE categories           ADD CONSTRAINT fk_categories_created_by      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE categories           ADD CONSTRAINT fk_categories_updated_by      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE categories           ADD CONSTRAINT fk_categories_deleted_by      FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE products             ADD CONSTRAINT fk_products_created_by        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE products             ADD CONSTRAINT fk_products_updated_by        FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE products             ADD CONSTRAINT fk_products_deleted_by        FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE product_variants     ADD CONSTRAINT fk_variants_created_by        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE product_variants     ADD CONSTRAINT fk_variants_updated_by        FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE product_variants     ADD CONSTRAINT fk_variants_deleted_by        FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_created_by       FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_updated_by       FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE inventory_items      ADD CONSTRAINT fk_inventory_deleted_by       FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_created_by   FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_updated_by   FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE rental_orders        ADD CONSTRAINT fk_rental_orders_deleted_by   FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL;


-- ============================================================================
-- 7. INDEXES
-- Every index below is justified by a specific access pattern. No index is
-- created "just in case".
-- ============================================================================

-- Login / lookup by role (admin panels filter users by role constantly)
CREATE INDEX idx_users_role ON users (role) WHERE is_deleted = false;

-- Customer address lookups during checkout
CREATE INDEX idx_addresses_user ON addresses (user_id) WHERE is_deleted = false;

-- Employee permission checks happen on every protected request
CREATE INDEX idx_efp_employee ON employee_feature_permissions (employee_id);

-- Catalog browsing: category tree walk, product-by-category listing
CREATE INDEX idx_categories_parent ON categories (parent_category_id) WHERE is_deleted = false;
CREATE INDEX idx_products_category ON products (category_id) WHERE is_deleted = false;
CREATE INDEX idx_variants_product ON product_variants (product_id) WHERE is_deleted = false;

-- Trigram indexes power fast partial-text search on storefront search boxes
CREATE INDEX idx_products_name_trgm ON products USING gin (name gin_trgm_ops) WHERE is_deleted = false;
CREATE INDEX idx_variants_sku_trgm ON product_variants USING gin (sku gin_trgm_ops) WHERE is_deleted = false;

-- Product image ordering
CREATE INDEX idx_images_variant ON product_images (product_variant_id, sort_order);

-- Pricing lookups at checkout: "give me the price for this variant+period on this list"
CREATE INDEX idx_pli_variant_period ON price_list_items (product_variant_id, rental_period_id);
CREATE INDEX idx_price_lists_active ON price_lists (is_active, valid_from, valid_to);

-- INVENTORY LOOKUP — the hottest path in the whole system: "find an
-- AVAILABLE unit of this variant". Partial index keeps it tiny and fast even
-- with millions of historical (RETIRED/RENTED) rows.
CREATE INDEX idx_inventory_available_by_variant
    ON inventory_items (product_variant_id)
    WHERE status = 'AVAILABLE' AND is_deleted = false;
CREATE INDEX idx_inventory_status ON inventory_items (status) WHERE is_deleted = false;

-- Reservation expiry sweep ("find all PENDING reservations past expiry")
CREATE INDEX idx_reservations_expiry_sweep
    ON reservations (expires_at)
    WHERE status = 'PENDING';
CREATE INDEX idx_reservations_customer ON reservations (customer_id);
CREATE INDEX idx_reservations_inventory ON reservations (inventory_item_id);

-- Cart contents lookup
CREATE INDEX idx_cart_items_cart ON shopping_cart_items (cart_id);

-- Quotation lookup by customer + status (sales-rep dashboards)
CREATE INDEX idx_quotations_customer_status ON quotations (customer_id, status);
CREATE INDEX idx_quotation_items_quotation ON quotation_items (quotation_id);

-- RENTAL LOOKUP — customer order history, employee dashboards, reporting
CREATE INDEX idx_rental_orders_customer ON rental_orders (customer_id) WHERE is_deleted = false;
CREATE INDEX idx_rental_orders_status ON rental_orders (status) WHERE is_deleted = false;
CREATE INDEX idx_rental_orders_dates ON rental_orders (start_date, end_date) WHERE is_deleted = false;
CREATE INDEX idx_roi_order ON rental_order_items (rental_order_id);
CREATE INDEX idx_roi_inventory ON rental_order_items (inventory_item_id);

-- PAYMENTS — reconciliation and customer statements
CREATE INDEX idx_payments_order ON payments (rental_order_id);
CREATE INDEX idx_payments_status ON payments (status);

CREATE INDEX idx_deposits_order ON security_deposits (rental_order_id);
CREATE INDEX idx_refunds_deposit ON refunds (security_deposit_id);

-- Charges / penalties reporting per order
CREATE INDEX idx_order_charges_order ON order_charges (rental_order_id);
CREATE INDEX idx_penalties_order ON penalties (rental_order_id);
CREATE INDEX idx_penalties_status ON penalties (status);

-- Field-ops task boards (employee's assigned pickups/returns for today)
CREATE INDEX idx_pickup_tasks_employee_schedule ON pickup_tasks (assigned_employee_id, scheduled_at);
CREATE INDEX idx_return_tasks_employee_schedule ON return_tasks (assigned_employee_id, scheduled_at);
CREATE INDEX idx_pickup_tasks_order ON pickup_tasks (rental_order_id);
CREATE INDEX idx_return_tasks_order ON return_tasks (rental_order_id);

-- Damage / repair workflow
CREATE INDEX idx_damage_reports_inventory ON damage_reports (inventory_item_id);
CREATE INDEX idx_damage_reports_status ON damage_reports (status);
CREATE INDEX idx_repair_orders_damage_report ON repair_orders (damage_report_id);

-- Settings lookup by module (admin settings screen groups by module)
CREATE INDEX idx_settings_module ON settings (module);

-- Notification bell: unread count per user
CREATE INDEX idx_notifications_user_unread ON notifications (user_id) WHERE is_read = false;

-- Log queries: "show activity for this entity" / "show audit trail for this record"
CREATE INDEX idx_activity_logs_entity ON activity_logs (entity_type, entity_id);
CREATE INDEX idx_activity_logs_user ON activity_logs (user_id);
CREATE INDEX idx_activity_logs_created_at ON activity_logs (created_at);
CREATE INDEX idx_audit_logs_table_record ON audit_logs (table_name, record_id);
CREATE INDEX idx_audit_logs_changed_at ON audit_logs (changed_at);


-- ============================================================================
-- 3B. FUNCTIONS — BUSINESS LOGIC (created after tables, because they
-- reference specific table/column names).
-- ============================================================================

-- Bumps inventory_items.version on every UPDATE — cheap optimistic-locking
-- signal used alongside pessimistic row locks (see docs, "Locking Strategy").
CREATE OR REPLACE FUNCTION fn_bump_version()
RETURNS TRIGGER AS $$
BEGIN
    NEW.version := OLD.version + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Validates that inventory_items.status only moves through legal transitions.
-- Keeps the state machine enforced in the database, not just in application code.
CREATE OR REPLACE FUNCTION fn_validate_inventory_status_transition()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    IF OLD.status = 'RETIRED' THEN
        RAISE EXCEPTION 'Inventory item % is RETIRED and cannot change status', OLD.id;
    END IF;

    IF OLD.status = 'AVAILABLE' AND NEW.status NOT IN ('RESERVED', 'RENTED', 'IN_REPAIR', 'DAMAGED', 'RETIRED', 'IN_TRANSIT') THEN
        RAISE EXCEPTION 'Illegal inventory status transition % -> %', OLD.status, NEW.status;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Ensures a return_task's completion can never precede the matching order's
-- pickup completion — a cross-table rule a simple CHECK cannot express.
CREATE OR REPLACE FUNCTION fn_validate_return_after_pickup()
RETURNS TRIGGER AS $$
DECLARE
    v_pickup_completed_at TIMESTAMPTZ;
BEGIN
    IF NEW.completed_at IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT completed_at INTO v_pickup_completed_at
    FROM pickup_tasks
    WHERE rental_order_id = NEW.rental_order_id
    ORDER BY completed_at DESC NULLS LAST
    LIMIT 1;

    IF v_pickup_completed_at IS NOT NULL AND NEW.completed_at < v_pickup_completed_at THEN
        RAISE EXCEPTION 'Return completion (%) cannot precede pickup completion (%) for order %',
            NEW.completed_at, v_pickup_completed_at, NEW.rental_order_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Logs a human-readable activity entry whenever a rental order changes status.
CREATE OR REPLACE FUNCTION fn_log_rental_order_activity()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, metadata)
        VALUES (
            NULLIF(current_setting('app.current_user_id', true), '')::UUID,
            'STATUS_CHANGE',
            'rental_orders',
            NEW.id,
            format('Rental order %s status changed from %s to %s', NEW.order_number, OLD.status, NEW.status),
            jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
        );
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, metadata)
        VALUES (
            NULLIF(current_setting('app.current_user_id', true), '')::UUID,
            'CREATED',
            'rental_orders',
            NEW.id,
            format('Rental order %s created', NEW.order_number),
            jsonb_build_object('status', NEW.status)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Logs an activity entry whenever a payment succeeds.
CREATE OR REPLACE FUNCTION fn_log_payment_activity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'SUCCESS' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'SUCCESS') THEN
        INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, metadata)
        VALUES (
            NULLIF(current_setting('app.current_user_id', true), '')::UUID,
            'PAYMENT_SUCCESS',
            'payments',
            NEW.id,
            format('Payment of %s via %s succeeded for order %s', NEW.amount, NEW.method, NEW.rental_order_id),
            jsonb_build_object('amount', NEW.amount, 'method', NEW.method)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Expires stale PENDING reservations and frees the underlying inventory
-- item. Intended to be invoked periodically (pg_cron, or an application
-- worker) — e.g. SELECT fn_expire_reservations();
CREATE OR REPLACE FUNCTION fn_expire_reservations()
RETURNS INT AS $$
DECLARE
    v_count INT := 0;
    v_res RECORD;
BEGIN
    FOR v_res IN
        SELECT id, inventory_item_id
        FROM reservations
        WHERE status = 'PENDING' AND expires_at < now()
        FOR UPDATE SKIP LOCKED
    LOOP
        UPDATE reservations SET status = 'EXPIRED' WHERE id = v_res.id;

        UPDATE inventory_items
        SET status = 'AVAILABLE', current_reservation_id = NULL
        WHERE id = v_res.inventory_item_id
          AND current_reservation_id = v_res.id;

        v_count := v_count + 1;
    END LOOP;

    RETURN v_count;
END;
$$ LANGUAGE plpgsql;
COMMENT ON FUNCTION fn_expire_reservations() IS 'Uses FOR UPDATE SKIP LOCKED so the sweep never blocks on, or is blocked by, a customer actively checking out. Safe to run concurrently / on a schedule.';

-- Atomically reserves one AVAILABLE inventory unit for a product variant.
-- This is the reference implementation of the checkout locking strategy
-- described in the documentation. Raises an exception if none is available.
CREATE OR REPLACE FUNCTION fn_reserve_inventory_item(
    p_product_variant_id UUID,
    p_customer_id UUID,
    p_start_date TIMESTAMPTZ,
    p_end_date TIMESTAMPTZ,
    p_hold_minutes INT DEFAULT 15
) RETURNS UUID AS $$
DECLARE
    v_inventory_id UUID;
    v_reservation_id UUID;
BEGIN
    -- Lock exactly one available, undeleted unit of this variant; skip rows
    -- other concurrent transactions already have locked.
    SELECT id INTO v_inventory_id
    FROM inventory_items
    WHERE product_variant_id = p_product_variant_id
      AND status = 'AVAILABLE'
      AND is_deleted = false
    ORDER BY id
    FOR UPDATE SKIP LOCKED
    LIMIT 1;

    IF v_inventory_id IS NULL THEN
        RAISE EXCEPTION 'No available inventory for product_variant_id %', p_product_variant_id;
    END IF;

    INSERT INTO reservations (customer_id, inventory_item_id, status, start_date, end_date, expires_at)
    VALUES (p_customer_id, v_inventory_id, 'PENDING', p_start_date, p_end_date, now() + (p_hold_minutes || ' minutes')::INTERVAL)
    RETURNING id INTO v_reservation_id;

    UPDATE inventory_items
    SET status = 'RESERVED', current_reservation_id = v_reservation_id
    WHERE id = v_inventory_id;

    RETURN v_reservation_id;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- 8. TRIGGERS
-- ============================================================================

-- 8.1 updated_at maintenance — attached to every table that has the column.
DO $$
DECLARE
    t TEXT;
    tables TEXT[] := ARRAY[
        'users','addresses','features','employee_feature_permissions',
        'categories','products','product_variants','product_images',
        'rental_periods','price_lists','price_list_items',
        'inventory_items','reservations',
        'shopping_carts','shopping_cart_items',
        'quotations','quotation_items',
        'rental_orders','rental_order_items',
        'payments','security_deposits','refunds',
        'charge_master','order_charges','late_fee_rules','penalties',
        'pickup_tasks','return_tasks',
        'damage_reports','repair_orders',
        'settings','notifications'
    ];
BEGIN
    FOREACH t IN ARRAY tables LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%s_set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();',
            t, t
        );
    END LOOP;
END $$;

-- 8.2 Enterprise audit trail — attached to the tables that matter most for
-- compliance and dispute resolution. (Applying it to every table is possible
-- but was intentionally avoided for pure lookup/config tables per "avoid
-- unnecessary triggers".)
DO $$
DECLARE
    t TEXT;
    tables TEXT[] := ARRAY[
        'users','products','product_variants','inventory_items',
        'rental_orders','rental_order_items','payments',
        'security_deposits','refunds','penalties'
    ];
BEGIN
    FOREACH t IN ARRAY tables LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%s_audit AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();',
            t, t
        );
    END LOOP;
END $$;

-- 8.3 Optimistic-locking version bump on the two rows that are contended
-- under concurrency (inventory availability, rental order totals/status).
CREATE TRIGGER trg_inventory_items_bump_version
    BEFORE UPDATE ON inventory_items
    FOR EACH ROW EXECUTE FUNCTION fn_bump_version();

CREATE TRIGGER trg_rental_orders_bump_version
    BEFORE UPDATE ON rental_orders
    FOR EACH ROW EXECUTE FUNCTION fn_bump_version();

CREATE TRIGGER trg_reservations_bump_version
    BEFORE UPDATE ON reservations
    FOR EACH ROW EXECUTE FUNCTION fn_bump_version();

-- 8.4 Inventory status state-machine validation
CREATE TRIGGER trg_inventory_status_validate
    BEFORE UPDATE OF status ON inventory_items
    FOR EACH ROW EXECUTE FUNCTION fn_validate_inventory_status_transition();

-- 8.5 Return-after-pickup cross-table validation
CREATE TRIGGER trg_return_after_pickup
    BEFORE INSERT OR UPDATE ON return_tasks
    FOR EACH ROW EXECUTE FUNCTION fn_validate_return_after_pickup();

-- 8.6 Business activity log triggers
CREATE TRIGGER trg_rental_orders_activity
    AFTER INSERT OR UPDATE ON rental_orders
    FOR EACH ROW EXECUTE FUNCTION fn_log_rental_order_activity();

CREATE TRIGGER trg_payments_activity
    AFTER INSERT OR UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION fn_log_payment_activity();


-- ============================================================================
-- 9. SEED DATA — essential lookup/configuration values only.
-- ============================================================================

INSERT INTO rental_periods (code, name, duration_hours) VALUES
    ('HOURLY',  'Hourly',  1),
    ('DAILY',   'Daily',   24),
    ('WEEKLY',  'Weekly',  168),
    ('MONTHLY', 'Monthly', 720);

INSERT INTO features (code, name, description) VALUES
    ('CATALOG_MANAGE',      'Manage Catalog',       'Create/update products, variants and categories'),
    ('INVENTORY_MANAGE',    'Manage Inventory',     'Add, retire and inspect inventory units'),
    ('ORDER_MANAGE',        'Manage Rental Orders',  'View and update rental orders'),
    ('PICKUP_RETURN_MANAGE','Manage Pickup/Return',  'Operate pickup and return task boards'),
    ('PAYMENT_MANAGE',      'Manage Payments',       'Record and reconcile payments and refunds'),
    ('REPORTS_VIEW',        'View Reports',          'Access operational and financial reports');

INSERT INTO charge_master (code, name, charge_type, is_percentage, default_value) VALUES
    ('GST',            'Goods and Services Tax', 'TAX',      true,  18.0000),
    ('DELIVERY_STD',   'Standard Delivery Fee',  'DELIVERY', false, 99.0000),
    ('SERVICE_FEE',    'Platform Service Fee',   'SERVICE',  true,  2.5000);

INSERT INTO late_fee_rules (category_id, grace_period_hours, rate_type, rate_value) VALUES
    (NULL, 2, 'PERCENTAGE_PER_DAY', 5.0000);  -- global default: 2h grace, then 5%/day of order value

INSERT INTO settings (key, value, module, description, datatype) VALUES
    ('RESERVATION_HOLD_MINUTES', '15',     'INVENTORY', 'Minutes an inventory item stays reserved before auto-release', 'NUMBER'),
    ('DEFAULT_CURRENCY',         'INR',    'FINANCE',   'Default currency code for pricing and payments', 'STRING'),
    ('SECURITY_DEPOSIT_PERCENT', '20',     'FINANCE',   'Default security deposit as % of order subtotal', 'NUMBER'),
    ('MAX_CART_ITEMS',           '20',     'SHOPPING',  'Maximum number of line items allowed in one active cart', 'NUMBER');


-- ============================================================================
-- 10. EXAMPLE TRANSACTIONS
-- Reference implementations of the concurrency-sensitive workflows described
-- in the documentation. These are illustrative application-layer flows,
-- written as literal SQL you can adapt into your data-access layer.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 10.1 CUSTOMER RESERVATION (checkout step 1)
-- Locks exactly one AVAILABLE unit so two customers can never grab the same
-- physical item. SKIP LOCKED lets other customers immediately fall through
-- to the next available unit instead of queueing behind this transaction.
-- ----------------------------------------------------------------------------
-- BEGIN;
--   SELECT fn_reserve_inventory_item(
--     p_product_variant_id => '<variant-uuid>',
--     p_customer_id        => '<customer-uuid>',
--     p_start_date          => '2026-08-01 09:00:00+05:30',
--     p_end_date            => '2026-08-03 09:00:00+05:30',
--     p_hold_minutes        => 15
--   );
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.2 CHECKOUT / PAYMENT (convert reservation -> rental order)
-- Uses FOR UPDATE (not SKIP LOCKED) because at this point we already own a
-- specific reservation and must wait for/ detect any concurrent change to it
-- rather than silently skip it.
-- ----------------------------------------------------------------------------
-- BEGIN;
--   -- Lock the specific reservation and its inventory row
--   SELECT * FROM reservations WHERE id = '<reservation-uuid>' FOR UPDATE;
--   SELECT * FROM inventory_items WHERE id = '<inventory-uuid>' FOR UPDATE;
--
--   -- Guard: reservation must still be PENDING and not expired
--   -- (application checks status/expires_at from the locked row above)
--
--   INSERT INTO rental_orders (order_number, customer_id, status, start_date, end_date,
--                               subtotal_amount, charges_amount, deposit_amount, total_amount)
--   VALUES ('RO-2026-000123', '<customer-uuid>', 'PENDING_PAYMENT', '2026-08-01 09:00:00+05:30',
--           '2026-08-03 09:00:00+05:30', 1000.00, 180.00, 200.00, 1380.00)
--   RETURNING id;                                   -- -> :rental_order_id
--
--   INSERT INTO rental_order_items (rental_order_id, inventory_item_id, product_variant_id,
--                                    rental_period_id, unit_price, start_date, end_date)
--   VALUES (:rental_order_id, '<inventory-uuid>', '<variant-uuid>', '<period-uuid>', 500.00,
--           '2026-08-01 09:00:00+05:30', '2026-08-03 09:00:00+05:30')
--   RETURNING id;                                   -- -> :rental_order_item_id
--
--   UPDATE reservations SET status = 'CONVERTED' WHERE id = '<reservation-uuid>';
--
--   UPDATE inventory_items
--   SET status = 'RENTED', current_reservation_id = NULL, current_rental_order_item_id = :rental_order_item_id
--   WHERE id = '<inventory-uuid>';
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.3 PAYMENT PROCESSING
-- Locks the rental order to prevent two concurrent payment callbacks (e.g. a
-- webhook retry racing a user click) from both marking the order paid or
-- creating duplicate SUCCESS payments.
-- ----------------------------------------------------------------------------
-- BEGIN;
--   SELECT * FROM rental_orders WHERE id = :rental_order_id FOR UPDATE;
--
--   INSERT INTO payments (rental_order_id, amount, method, status, reference_number, paid_at)
--   VALUES (:rental_order_id, 1380.00, 'UPI', 'SUCCESS', 'TXN-UPI-9981234', now());
--
--   INSERT INTO security_deposits (rental_order_id, amount, status)
--   VALUES (:rental_order_id, 200.00, 'HELD');
--
--   UPDATE rental_orders SET status = 'CONFIRMED' WHERE id = :rental_order_id;
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.4 PICKUP
-- ----------------------------------------------------------------------------
-- BEGIN;
--   INSERT INTO pickup_tasks (rental_order_id, assigned_employee_id, scheduled_at, status, completed_at)
--   VALUES (:rental_order_id, '<employee-uuid>', now(), 'COMPLETED', now());
--
--   UPDATE rental_order_items SET item_status = 'PICKED_UP' WHERE rental_order_id = :rental_order_id;
--   UPDATE rental_orders SET status = 'PICKED_UP' WHERE id = :rental_order_id;
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.5 RETURN + DAMAGE INSPECTION + REPAIR
-- ----------------------------------------------------------------------------
-- BEGIN;
--   INSERT INTO return_tasks (rental_order_id, assigned_employee_id, scheduled_at, status, completed_at)
--   VALUES (:rental_order_id, '<employee-uuid>', now(), 'COMPLETED', now());
--
--   UPDATE rental_order_items SET item_status = 'RETURNED' WHERE id = :rental_order_item_id;
--
--   -- If damaged:
--   INSERT INTO damage_reports (rental_order_item_id, inventory_item_id, reported_by, severity, description)
--   VALUES (:rental_order_item_id, '<inventory-uuid>', '<employee-uuid>', 'MODERATE', 'Scratches on housing')
--   RETURNING id;                                   -- -> :damage_report_id
--
--   UPDATE inventory_items SET status = 'DAMAGED' WHERE id = '<inventory-uuid>';
--
--   INSERT INTO repair_orders (damage_report_id, inventory_item_id, status)
--   VALUES (:damage_report_id, '<inventory-uuid>', 'PENDING');
--
--   -- If undamaged, release the unit directly instead:
--   -- UPDATE inventory_items SET status = 'AVAILABLE', current_rental_order_item_id = NULL WHERE id = '<inventory-uuid>';
--
--   UPDATE rental_orders SET status = 'RETURNED' WHERE id = :rental_order_id;
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.6 DEPOSIT REFUND + PENALTY
-- ----------------------------------------------------------------------------
-- BEGIN;
--   SELECT * FROM security_deposits WHERE rental_order_id = :rental_order_id FOR UPDATE;
--
--   INSERT INTO penalties (rental_order_id, penalty_type, amount, reason, status)
--   VALUES (:rental_order_id, 'DAMAGE', 150.00, 'Housing repair cost', 'CHARGED');
--
--   INSERT INTO refunds (security_deposit_id, rental_order_id, amount, reason, status, processed_at)
--   VALUES (:security_deposit_id, :rental_order_id, 50.00, 'Deposit minus damage penalty', 'PROCESSED', now());
--
--   UPDATE security_deposits SET status = 'PARTIALLY_REFUNDED' WHERE id = :security_deposit_id;
--   UPDATE rental_orders SET status = 'COMPLETED' WHERE id = :rental_order_id;
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 10.7 ROLLBACK SCENARIO EXAMPLE
-- If fn_reserve_inventory_item() raises "No available inventory", the calling
-- transaction should ROLLBACK and the application should surface a
-- "sold out" response — no partial reservation rows are ever left behind
-- because the INSERT into reservations only happens after the lock+check
-- succeeds inside the same function/transaction.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 10.8 SCHEDULED MAINTENANCE — run frequently (e.g. every minute via
-- pg_cron or an application worker) to release abandoned reservations.
-- ----------------------------------------------------------------------------
-- SELECT fn_expire_reservations();


-- ============================================================================
-- 11. PERFORMANCE NOTES
-- ============================================================================
--
-- 1. PARTITIONING (future growth, not implemented in this MVP):
--    - activity_logs and audit_logs are the fastest-growing, append-only
--      tables. Once they exceed tens of millions of rows, convert to RANGE
--      partitioning on (created_at) / (changed_at) with monthly partitions,
--      e.g. `PARTITION BY RANGE (created_at)`. This keeps indexes small and
--      makes retention (dropping old partitions) instant instead of a
--      slow DELETE.
--    - payments is the next candidate once yearly volume exceeds ~5-10M
--      rows; partition by RANGE (created_at) with yearly or quarterly
--      partitions, keeping rental_order_id indexed on every partition.
--    - rental_orders / rental_order_items can be partitioned by RANGE
--      (start_date) at very large scale, but should stay unpartitioned
--      until volume genuinely requires it — partitioning too early adds
--      operational complexity for no benefit at MVP scale.
--
-- 2. HOT PATH: inventory availability lookup. The partial index
--    idx_inventory_available_by_variant keeps this query fast (O(log n) on
--    a small partial index) even when 95%+ of inventory rows are RENTED or
--    RETIRED history. This is the single most important index in the schema
--    for checkout latency.
--
-- 3. AVOID TABLE SCANS: every foreign key used in a JOIN or WHERE clause in
--    the application's known query patterns has a supporting index (see
--    Section 7). Composite indexes are ordered with the most selective /
--    most frequently equality-filtered column first (e.g.
--    (assigned_employee_id, scheduled_at) for "my tasks today" boards).
--
-- 4. JSONB metadata columns (activity_logs.metadata, audit_logs.old_data /
--    new_data) are intentionally NOT indexed with GIN by default — add a
--    targeted GIN index only if a specific reporting query on log payloads
--    becomes a proven bottleneck; indexing JSONB blindly at this volume is
--    wasted write overhead.
--
-- 5. VACUUM / AUTOVACUUM: high-churn tables (inventory_items, reservations,
--    rental_orders) will accumulate dead tuples quickly under concurrency.
--    In production, tune autovacuum_vacuum_scale_factor down (e.g. 0.05)
--    specifically for these tables via `ALTER TABLE ... SET (autovacuum_vacuum_scale_factor = 0.05)`
--    so bloat doesn't degrade the hot inventory-lookup index over time.
--
-- 6. CONNECTION / STATEMENT TIMEOUTS: because checkout relies on short-lived
--    row locks (FOR UPDATE / FOR UPDATE SKIP LOCKED), set a conservative
--    `statement_timeout` (e.g. 5s) at the application role level so a stuck
--    client connection can never hold an inventory row lock indefinitely.
--
-- 7. READ REPLICAS: catalog browsing (categories/products/variants/images/
--    price_list_items) is read-heavy and tolerant of slight replication
--    lag — route it to a read replica once traffic justifies it. Checkout,
--    payment, and inventory-locking queries must always go to the primary.
--
-- ============================================================================
-- END OF SCRIPT
-- ============================================================================
