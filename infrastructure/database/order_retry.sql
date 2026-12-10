
BEGIN;

ALTER TABLE orders.orders
ADD COLUMN IF NOT EXISTS recovery_attempts INTEGER
NOT NULL DEFAULT 0
CHECK (recovery_attempts >= 0);

ALTER TABLE orders.orders
ADD COLUMN IF NOT EXISTS next_recovery_at TIMESTAMPTZ
NOT NULL DEFAULT NOW();

ALTER TABLE orders.orders
ADD COLUMN IF NOT EXISTS last_recovery_error TEXT;

ALTER TABLE orders.orders
ADD COLUMN IF NOT EXISTS recovery_exhausted BOOLEAN
NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_orders_recovery_due
ON orders.orders (
    next_recovery_at,
    updated_at,
    id
)
WHERE status IN (
    'PENDING',
    'CONFIRMING',
    'CANCELLING'
)
AND recovery_exhausted = FALSE;

COMMIT;
