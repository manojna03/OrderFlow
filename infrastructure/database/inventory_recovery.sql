
CREATE TABLE IF NOT EXISTS inventory.reservation_rejections (
    order_id UUID NOT NULL,

    product_id UUID NOT NULL
        REFERENCES inventory.products(id),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    reason TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    PRIMARY KEY (order_id, product_id)
);
