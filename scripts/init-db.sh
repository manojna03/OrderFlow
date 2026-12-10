#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

echo "=================================="
echo "OrderFlow Database Initialization"
echo "=================================="

echo "Waiting for PostgreSQL..."

for attempt in $(seq 1 30); do
    if docker exec orderflow-postgres \
        pg_isready -U orderflow -d orderflow \
        >/dev/null 2>&1; then
        break
    fi

    if [ "$attempt" -eq 30 ]; then
        echo "PostgreSQL is unavailable."
        echo "Run docker compose up -d first."
        exit 1
    fi

    sleep 2
done

MIGRATIONS=(
    "init.sql"
    "orders.sql"
    "users.sql"
    "workers.sql"
    "outbox.sql"
    "inventory_recovery.sql"
    "order_recovery.sql"
    "order_retry.sql"
)

for migration in "${MIGRATIONS[@]}"; do
    echo ""
    echo "Applying: $migration"

    docker exec -i orderflow-postgres \
        psql -U orderflow -d orderflow \
        -v ON_ERROR_STOP=1 \
        < "infrastructure/database/$migration"
done

echo ""
echo "Database initialization completed."
