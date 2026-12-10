
CREATE SCHEMA IF NOT EXISTS inventory;

CREATE TABLE IF NOT EXISTS inventory.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(255) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE NOT NULL,

    price NUMERIC(12, 2) NOT NULL
        CHECK (price >= 0),

    available_stock INTEGER NOT NULL DEFAULT 0
        CHECK (available_stock >= 0),

    reserved_stock INTEGER NOT NULL DEFAULT 0
        CHECK (reserved_stock >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL,

    product_id UUID NOT NULL
        REFERENCES inventory.products(id),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'CONFIRMED',
                'CANCELLED'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_products_name
ON inventory.products(name);

CREATE INDEX IF NOT EXISTS idx_reservations_product
ON inventory.reservations(product_id);

CREATE INDEX IF NOT EXISTS idx_reservations_status
ON inventory.reservations(status);
