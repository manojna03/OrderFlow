# OrderFlow

A distributed, event-driven order and inventory management system built using microservices, PostgreSQL, Redis, RabbitMQ, Node.js, TypeScript and React.

OrderFlow demonstrates distributed transaction coordination, concurrency control, asynchronous event processing, fault recovery, caching, role-based access control and system observability.

## Key Features

### Distributed Backend

- Independently running Inventory, Order and User services.
- Centralized API Gateway with request routing and request IDs.
- Service-owned PostgreSQL schemas.
- REST APIs with strict Zod request validation.
- JWT authentication and role-based authorization.
- Redis-backed distributed rate limiting.

### Inventory and Order Management

- Product creation and stock management.
- Transactional inventory reservations.
- PostgreSQL row-level locking to prevent overselling.
- Idempotent order creation.
- Order confirmation and cancellation.
- PostgreSQL advisory locks for order-level concurrency control.
- Durable recording of rejected inventory reservations.

### Event-Driven Architecture

- RabbitMQ topic-based event distribution.
- Transactional outbox pattern.
- Publisher confirmations.
- Asynchronous notification and audit workers.
- Idempotent event processing.
- Dead-letter queues for failed messages.
- Automatic consumer reconnection.

### Distributed Failure Recovery

- Background reconciliation worker.
- Recovery of interrupted order operations.
- Exponential retry backoff.
- Bounded recovery attempts.
- Recovery exhaustion tracking.
- Compensation through inventory release.
- Coordination between recovery and foreground operations.

### Frontend

- React and TypeScript.
- Tailwind CSS.
- React Router.
- TanStack Query.
- Customer product browsing and order management.
- Administrator inventory, order and customer management.
- System monitoring dashboard.
- Recharts data visualizations.

## System Architecture

```mermaid
flowchart TD
    UI[React Frontend] --> GW[API Gateway]

    GW --> IS[Inventory Service]
    GW --> OS[Order Service]
    GW --> US[User Service]

    GW --> Redis[(Redis)]
    IS --> Redis

    OS --> IS
    IS --> US
    OS --> US

    IS --> PG[(PostgreSQL)]
    OS --> PG
    US --> PG

    PG --> OW[Outbox Worker]
    OW --> MQ[RabbitMQ]

    MQ --> NW[Notification Worker]
    MQ --> AW[Audit Worker]

    NW --> PG
    AW --> PG

    RW[Reconciliation Worker] --> PG
    RW --> IS
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Frontend | React, Vite, Tailwind CSS |
| Database | PostgreSQL |
| Caching | Redis |
| Messaging | RabbitMQ |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Benchmarking | Autocannon |
| Infrastructure | Docker Compose |
| Continuous Integration | GitHub Actions |
| Visualization | Recharts |

## Services

| Component | Port | Responsibility |
|---|---:|---|
| API Gateway | 3000 | Routing and rate limiting |
| Inventory Service | 3001 | Products and stock reservations |
| Order Service | 3002 | Order lifecycle and coordination |
| User Service | 3003 | Authentication and users |
| Frontend | 5173 | Customer and admin interfaces |
| PostgreSQL | 5432 | Persistent storage |
| Redis | 6379 | Cache and rate limiting |
| RabbitMQ | 5672 | Asynchronous messaging |
| RabbitMQ Management | 15672 | Broker administration |

## Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> RESERVED
    PENDING --> FAILED
    RESERVED --> CONFIRMING
    RESERVED --> CANCELLING
    CONFIRMING --> CONFIRMED
    CANCELLING --> CANCELLED
```

Intermediate states allow interrupted operations to be recovered by the reconciliation worker.

## Order Creation Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant G as Gateway
    participant O as Order Service
    participant I as Inventory Service
    participant D as PostgreSQL
    participant W as Outbox Worker
    participant R as RabbitMQ

    C->>G: Create order with idempotency key
    G->>O: Forward authenticated request
    O->>I: Retrieve product
    O->>D: Persist pending order
    O->>I: Reserve inventory
    I->>D: Lock product and update stock
    I-->>O: Reservation result
    O->>D: Update order and insert outbox event
    O-->>G: Reserved order
    G-->>C: Order response
    W->>D: Read pending outbox event
    W->>R: Publish event
    R-->>W: Publisher confirmation
    W->>D: Mark event published
```

## Repository Structure

```text
OrderFlow/
├── api-gateway/
├── services/
│   ├── inventory-service/
│   ├── order-service/
│   └── user-service/
├── workers/
│   ├── notification-worker/
│   ├── audit-worker/
│   ├── outbox-worker/
│   └── reconciliation-worker/
├── shared/
│   ├── auth/
│   ├── cache/
│   ├── database/
│   └── messaging/
├── infrastructure/
│   └── database/
├── frontend/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── benchmarks/
├── .github/workflows/
└── docker-compose.yml
```

## API Endpoints

Requests are routed through the API Gateway.

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register customer |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Current user profile |
| GET | /products | List products |
| GET | /products/:id | Product details |
| POST | /products | Create product (admin) |
| PATCH | /products/:id/stock | Add stock (admin) |
| POST | /orders | Create order |
| GET | /orders | List accessible orders |
| GET | /orders/:id | Order details |
| POST | /orders/:id/confirm | Confirm order |
| POST | /orders/:id/cancel | Cancel order |
| GET | /users | List users (admin) |
| GET | /health | Gateway liveness |

Internal inventory reservation endpoints are not exposed through the gateway.

## Testing

The local automated test suite contains 137 tests.

| Test Category | Passed |
|---|---:|
| Unit tests | 95 |
| Integration tests | 38 |
| End-to-end tests | 4 |
| Total | 137 |

Tests cover validation, authentication, authorization, inventory concurrency, idempotency, advisory locking and order lifecycle operations.

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm run typecheck
npm run build
```

Integration and end-to-end tests require running services, initialized infrastructure and configured test administrator credentials.

Run integration tests against a dedicated test environment because they create database records.

## Performance Benchmarks

### Local Cached Product Read Benchmark

| Metric | Observed Result |
|---|---:|
| Completed requests | 1,365,035 |
| Reported failures | 0 |
| Maximum tested connections | 100 |
| Throughput at 100 connections | 38,409.6 requests/sec |
| Average latency at 100 connections | 2.19 ms |
| P99 latency at 100 connections | 6 ms |

### Redis Cache Comparison

| Metric | Baseline | Redis |
|---|---:|---:|
| Average latency | 2.73 ms | 2.01 ms |
| Throughput | 7,266 req/sec | 9,707 req/sec |
| P99 latency | 11.24 ms | 3.77 ms |

Observed improvements:

- 26.37% lower average latency.
- 33.59% higher throughput.
- 66.46% lower P99 latency.

These results are from local benchmarks on a cached product-read endpoint, not production traffic or distributed order-write throughput.

Results depend on hardware, cache state and workload.

## Local Development

### Prerequisites

- Node.js 26
- npm
- Docker and Docker Compose
- Git

### Install Dependencies

```bash
npm ci
cd frontend
npm ci
cd ..
```

### Configure Environment

```bash
cp .env.example .env
```

Configure database credentials, RabbitMQ credentials, JWT secret, internal service token and service URLs in the environment file.

Never commit actual environment credentials.

### Start Infrastructure

```bash
docker compose up -d
docker compose ps
```

### Initialize Database

```bash
npm run db:init
npm run db:seed
```

The initialization command applies the required schemas and recovery migrations in dependency order.

The optional seed command inserts demo products without overwriting existing stock.

Historical status and idempotency migrations are already incorporated into orders.sql.


### Start Application Services

Run each command in a separate terminal from the repository root.

```bash
npm run dev:inventory
npm run dev:order
npm run dev:user
npm run dev:gateway
```

### Initialize Messaging

```bash
npm run rabbitmq:init
```

### Start Background Workers

```bash
npm run dev:notification
npm run dev:audit
npm run dev:outbox
npm run dev:reconciliation
```

### Start Frontend

```bash
cd frontend
echo 'VITE_API_URL=http://127.0.0.1:3000' > .env
npm run dev
```

Open http://localhost:5173.

### Optional Demo Products

After initializing the database:

```bash
docker exec -i orderflow-postgres \
psql -U orderflow -d orderflow \
-v ON_ERROR_STOP=1 \
< infrastructure/database/demo_seed.sql
```

The seed script does not overwrite existing products.

## Administrator Setup

1. Start the application services and frontend.
2. Register a local account through the registration page.
3. Promote the registered account to ADMIN.

Run the following command from the project root:

```bash
docker exec -i orderflow-postgres psql -U orderflow -d orderflow -c "UPDATE users.users SET role = 'ADMIN', updated_at = NOW() WHERE email = 'admin@example.com';"
```

Replace the example email with your registered account email.

Log out and log in again to access the administrator dashboard.

For integration and end-to-end testing, configure the following variables in the root .env file:

- TEST_ADMIN_EMAIL
- TEST_ADMIN_PASSWORD
- TEST_GATEWAY_URL

Use dedicated local test credentials and never commit actual secrets.

## System Monitoring

The administrator dashboard displays:

- Application service health and response times.
- PostgreSQL, Redis and RabbitMQ connectivity.
- Cache hits, misses, errors and invalidations.
- Inventory and user statistics.
- Order status distribution.
- Transactional outbox status.
- Distributed recovery statistics.
- Stored notification and audit processing records.

Cache metrics are process-local. Stored event processing counts do not represent live worker health.

## Continuous Integration

GitHub Actions is configured to run:

- Backend dependency installation.
- TypeScript type checking.
- Backend unit tests.
- Backend production build.
- Frontend dependency installation.
- Frontend production build.

Integration tests currently run locally against initialized services.

## Engineering Concepts Demonstrated

- Microservices architecture
- Event-driven systems
- Transactional outbox pattern
- Saga-style compensation
- Eventual consistency
- Idempotency
- Database transactions
- Row-level and advisory locking
- Distributed rate limiting
- Cache-aside strategy
- Fault recovery
- Retry backoff
- Dead-letter queues
- Role-based access control
- Automated testing
- Performance benchmarking
- Continuous integration

## Current Scope and Limitations

OrderFlow is a local-development portfolio project.

- PostgreSQL schemas share a single database instance.
- Infrastructure runs on single-node local containers.
- Application services are started separately from Docker Compose.
- Cache metrics are not aggregated across service replicas.
- Recovery exhaustion may require manual reconciliation.
- The application does not process real payments.
- Cloud deployment and production high availability are future work.

## Future Improvements

- Containerize all application services.
- Isolate test and demonstration environments.
- Add infrastructure-backed integration testing to CI.
- Implement centralized metrics and distributed tracing.
- Add frontend route-based code splitting.
- Introduce cloud deployment and high availability.

