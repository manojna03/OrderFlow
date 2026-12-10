CREATE INDEX IF NOT EXISTS idx_orders_recovery
ON orders.orders (updated_at, id)
WHERE status IN (
    'PENDING',
    'CONFIRMING',
    'CANCELLING'
);