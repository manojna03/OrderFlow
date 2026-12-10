BEGIN;

ALTER TABLE orders.orders
DROP CONSTRAINT IF EXISTS orders_idempotency_key_key;

ALTER TABLE orders.orders
ADD CONSTRAINT orders_customer_idempotency_key
UNIQUE (customer_id, idempotency_key);

COMMIT;