BEGIN;

INSERT INTO inventory.products
    (name, description, sku, price, available_stock)
VALUES
    (
        'Wireless Mouse',
        'Ergonomic wireless mouse with adjustable DPI',
        'MOUSE001', 1299.00, 120
    ),
    (
        '27-inch Monitor',
        'QHD IPS display with adjustable stand',
        'MONITOR001', 18999.00, 35
    ),
    (
        'USB-C Hub',
        'Multiport adapter with HDMI and USB connectivity',
        'HUB001', 2499.00, 80
    ),
    (
        'Portable SSD 1TB',
        'High-speed portable solid-state storage',
        'SSD001', 6999.00, 45
    ),
    (
        'Laptop Stand',
        'Adjustable aluminium laptop stand',
        'STAND001', 1499.00, 90
    ),
    (
        'Full HD Webcam',
        '1080p webcam with built-in microphone',
        'WEBCAM001', 3999.00, 60
    ),
    (
        'Bluetooth Speaker',
        'Portable wireless speaker',
        'SPEAKER001', 2999.00, 75
    ),
    (
        '20000mAh Power Bank',
        'Portable charger with USB-C connectivity',
        'POWER001', 2199.00, 100
    )
ON CONFLICT (sku) DO NOTHING;

COMMIT;
