
CREATE SCHEMA IF NOT EXISTS orders;

CREATE TABLE IF NOT EXISTS orders.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL,

    idempotency_key VARCHAR(255) NOT NULL,

    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN (
            'PENDING',
            'RESERVED',
            'CONFIRMING',
            'CANCELLING',
            'CONFIRMED',
            'CANCELLED',
            'FAILED'
        )),

    total_amount NUMERIC(24, 2) NOT NULL
        CHECK (total_amount >= 0),

    failure_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT orders_customer_idempotency_key
        UNIQUE (customer_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS orders.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders.orders(id)
        ON DELETE CASCADE,

    product_id UUID NOT NULL,

    product_name VARCHAR(255) NOT NULL,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    unit_price NUMERIC(12, 2) NOT NULL
        CHECK (unit_price >= 0),

    subtotal NUMERIC(24, 2)
        GENERATED ALWAYS AS
        (quantity * unit_price) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_orders_customer
ON orders.orders(customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status
ON orders.orders(status);

CREATE INDEX IF NOT EXISTS idx_order_items_product
ON orders.order_items(product_id);
