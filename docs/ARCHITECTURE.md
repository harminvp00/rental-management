# Production-Ready Enterprise Architecture Specification
## Rental Management System

---

### Executive Summary & Architectural Vision

This document details the production-ready architecture for the **Rental Management System**. Designed for long-term enterprise ERP deployments, this architecture accommodates multi-tenant scale, thousands of concurrent users, and millions of database records without necessitating structural refactoring.

The system enforces **Clean Architecture**, **SOLID principles**, **Feature-Based Modularity**, **Strict Separation of Concerns**, **High Cohesion**, and **Low Coupling**. Both the frontend (`client/`) and backend (`server/`) operate as autonomous applications with zero direct dependency between codebase boundaries.

---

## 1. Complete Project Folder Structure

```text
Rental-Management-System/
├── client/
│   ├── src/
│   │   ├── app/
│   │   ├── config/
│   │   ├── router/
│   │   ├── store/
│   │   ├── layouts/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── common/
│   │   │   ├── feedback/
│   │   │   ├── forms/
│   │   │   ├── tables/
│   │   │   ├── dialogs/
│   │   │   ├── modals/
│   │   │   └── navigation/
│   │   ├── hooks/
│   │   ├── services/
│   │   │   └── api/
│   │   ├── constants/
│   │   ├── utils/
│   │   ├── helpers/
│   │   ├── types/
│   │   ├── styles/
│   │   ├── contexts/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── customers/
│   │   │   ├── addresses/
│   │   │   ├── products/
│   │   │   ├── productVariants/
│   │   │   ├── inventory/
│   │   │   ├── reservations/
│   │   │   ├── rentals/
│   │   │   ├── payments/
│   │   │   ├── deposits/
│   │   │   ├── refunds/
│   │   │   ├── returns/
│   │   │   ├── damageReports/
│   │   │   ├── repairOrders/
│   │   │   ├── maintenance/
│   │   │   ├── stock/
│   │   │   ├── warehouses/
│   │   │   ├── reports/
│   │   │   ├── notifications/
│   │   │   ├── settings/
│   │   │   └── profile/
│   │   ├── pages/
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── app/
│   │   ├── config/
│   │   ├── database/
│   │   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   └── seed/
│   │   ├── common/
│   │   │   ├── constants/
│   │   │   ├── errors/
│   │   │   ├── middleware/
│   │   │   ├── logger/
│   │   │   ├── validators/
│   │   │   └── utils/
│   │   ├── shared/
│   │   ├── core/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── customers/
│   │   │   ├── addresses/
│   │   │   ├── products/
│   │   │   ├── productVariants/
│   │   │   ├── warehouses/
│   │   │   ├── inventory/
│   │   │   ├── reservations/
│   │   │   ├── rentals/
│   │   │   ├── payments/
│   │   │   ├── deposits/
│   │   │   ├── refunds/
│   │   │   ├── returns/
│   │   │   ├── pickups/
│   │   │   ├── damageReports/
│   │   │   ├── repairOrders/
│   │   │   ├── stock/
│   │   │   ├── dashboard/
│   │   │   ├── reports/
│   │   │   ├── notifications/
│   │   │   ├── settings/
│   │   │   └── uploads/
│   │   ├── tests/
│   │   └── index.js
│   ├── package.json
│   └── .env.example
├── docs/
│   └── ARCHITECTURE.md
├── README.md
├── .env.example
└── .gitignore
```

---

## 2. Directory & Folder Responsibilities

### 2.1 Frontend (`client/src/`)

- `app/`: Top-level application bootstrap, global providers (Redux, Toast, Router), core theme configurations.
- `config/`: Application configuration variables, environment feature flags, Axios base setup.
- `router/`: React Router v6 route declarations, lazy-loaded route wrappers, protected route guards.
- `store/`: Root Redux Toolkit store setup (`configureStore`), root reducers, middleware configuration.
- `layouts/`: Application layout frames (e.g., `DashboardLayout`, `AuthLayout`, `PublicLayout`).
- `assets/`: Static static files (images, icons, web fonts).
- `components/ui/`: Atomic, presentational, unstyled/pure styled UI building blocks (`Button`, `Input`, `Badge`, `Spinner`, `Pagination`, `Tooltip`).
- `components/common/`: Reusable multi-component composites used across features.
- `components/feedback/`: Alert banners, toast proxies, full-page loaders, skeleton primitives.
- `components/forms/`: Reusable form abstractions, field wrappers, dynamic form builders.
- `components/tables/`: Reusable tabular data grids, sorting controls, filter bars.
- `components/dialogs/`: General alert/confirm dynamic dialog wrappers.
- `components/modals/`: Base modal containers and overlay mechanisms.
- `components/navigation/`: Navbar, Sidebar, Breadcrumbs, Tab navigation.
- `hooks/`: Global React hooks (e.g., `useDebounce`, `useMediaQuery`, `useLocalStorage`).
- `services/api/`: Axios singleton configuration, interceptor attachment (JWT injection, dynamic refresh, global response mapping).
- `constants/`: Global application-wide constants (`roles.js`, `routes.js`, `regex.js`, `status.js`).
- `utils/` & `helpers/`: Pure utility functions for formatting dates, currency, numbers, and string operations.
- `types/` & `contexts/`: JSDoc type specs and React context primitives.
- `features/`: Business domains. Each domain feature encapsulates all UI, logic, state, and schema definitions specific to that domain.
- `pages/`: Dynamic entry points for routes, delegating immediately to feature views.

#### Standard Internal Structure for Every Feature (`client/src/features/[feature]/`)
- `components/`: Feature-specific UI components (e.g., `CustomerCard.jsx`).
- `pages/`: Feature page views rendered by routes (e.g., `CustomerListPage.jsx`).
- `hooks/`: Custom stateful business logic hooks (e.g., `useCustomerList.js`).
- `services/`: Feature service calls executing HTTP operations.
- `api/`: Feature-specific API route endpoints definition.
- `store/`: Redux Toolkit slice (`customerSlice.js`) and async thunks.
- `schemas/`: Zod validation schemas for forms and payloads.
- `constants/`: Feature-specific constants (e.g., table headers, tab definitions).
- `utils/`: Feature-specific data transformation helpers.
- `types/`: Feature-specific JSDoc definitions.
- `selectors/`: Reselect / RTK memoized state selectors.
- `index.js`: Feature public API barrel file exporting public interfaces.

### 2.2 Backend (`server/src/`)

- `app/`: Express application factory (`app.js`), global middleware attachments (Helmet, CORS, CookieParser, Compression, Pino HTTP).
- `config/`: Isolated environment-driven configurations (`app.js`, `database.js`, `jwt.js`, `mail.js`, `upload.js`, `cors.js`, `logger.js`, `environment.js`).
- `database/`: Database infrastructure, Prisma Client initialization, schema files, migrations, and seed scripts.
- `common/`: Core shared utilities across all modules.
  - `constants/`: Global HTTP status codes, business enums, error keys.
  - `errors/`: Custom error classes hierarchy (`AppError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ConflictError`).
  - `middleware/`: Express middleware pipelines (authentication, rate limiting, permissions, error handling, request ID tracing).
  - `logger/`: Pino logger wrapper and HTTP logging transport configuration.
  - `validators/`: Base Zod validation helpers and request validation wrapper middleware.
  - `utils/`: System-wide pure functions (`response.js`, `date.js`, `currency.js`, `slug.js`, `pagination.js`).
- `shared/` & `core/`: Transversal infrastructure interfaces and domain core contracts.
- `modules/`: Feature-based backend modules.
- `tests/`: Automated unit and integration test suites.

#### Standard Internal Structure for Every Module (`server/src/modules/[module]/`)
- `[module].routes.js`: Express router declaring endpoints, attach validation & auth middleware.
- `[module].controller.js`: Request parsing, invoking service, delegating standardized JSON response.
- `[module].service.js`: Domain logic, calculations, business validations, transactions across repositories.
- `[module].repository.js`: Database queries executed strictly via Prisma ORM.
- `[module].validation.js`: Zod request schema definitions (Params, Query, Body).
- `[module].mapper.js`: Transformation between Prisma entities and API DTOs.
- `[module].dto.js`: Data Transfer Object structural definitions.
- `[module].constants.js`: Business codes, module-specific constants.
- `[module].utils.js`: Module specific mathematical or state transformation functions.
- `[module].permissions.js`: Fine-grained permission codes for RBAC checks.
- `index.js`: Module barrel export registering routes and public module contracts.

---

## 3. Strict Layering & Dependency Flow Rules

### 3.1 Frontend Layering Hierarchy

```text
React UI Components (JSX)
       ↓
Custom Feature Hooks
       ↓
Feature Services (Axios Wrappers)
       ↓
API Central Client (Axios Singleton)
       ↓
HTTP / REST Network Boundary
```

#### Invariant Rules (Frontend):
1. **No direct HTTP calls in UI components**: React components MUST NEVER call `axios` or `fetch` directly. All API interactions must pass through custom hooks or feature services.
2. **No business logic in JSX**: Render functions must remain purely declarative. Business logic, state computations, and side effects live inside custom hooks (`hooks/`) or Redux thunks (`store/`).
3. **No cross-feature internal pollution**: A feature must consume another feature ONLY through its public barrel (`index.js`). Directly reaching into another feature's internal directories (e.g., `import X from '../inventory/components/internal/Item.jsx'`) is strictly forbidden.

### 3.2 Backend Layering Hierarchy

```text
HTTP Request (Express Route)
       ↓
Zod Request Validation Middleware
       ↓
Controller Layer
       ↓
Service Layer (Business Logic & Transactions)
       ↓
Repository Layer (Prisma ORM Access)
       ↓
Database Layer (PostgreSQL)
```

#### Invariant Rules (Backend):
1. **Controllers never touch Prisma**: Controllers interact ONLY with the Service layer. Executing Prisma queries directly within a controller is prohibited.
2. **Repositories contain zero business logic**: Repositories are data access abstractions. Business conditions, status transitions, and validations must reside in the Service layer.
3. **Services are HTTP agnostic**: Service methods must never accept `req` or `res` objects, set HTTP headers, or return HTTP status codes. They operate purely on domain parameters and return domain data or throw custom domain errors.
4. **Prisma Models are never exposed directly**: Raw Prisma entity models must be filtered through `[module].mapper.js` into response DTOs prior to returning API responses.

---

## 4. Architectural Subsystem Specifications

### 4.1 Configuration Architecture (`server/src/config/`)

All environment variables are parsed and validated at application initialization via Zod in `environment.js`. System modules access configuration exclusively through dedicated configuration objects:

- `environment.js`: Schema validation for process.env.
- `app.js`: Port, environment name, API prefix settings.
- `database.js`: Prisma client options and connection pool tuning settings.
- `jwt.js`: Secrets, expiration intervals, issuer, and audience definitions.
- `mail.js`: Nodemailer transport options, SMTP credentials, sender defaults.
- `upload.js`: Multer storage limits, allowed MIME types, upload directories.
- `cors.js`: Origin whitelist, credential settings, exposed header parameters.
- `logger.js`: Pino log level, redaction paths for PII/secrets.

### 4.2 Logging Architecture (`common/logger/`)

The application uses **Pino Logger** for structured, asynchronous JSON logging. Every incoming HTTP request is automatically assigned a unique correlation ID (`x-request-id`).

```json
{
  "level": 30,
  "time": 1784284800000,
  "pid": 1234,
  "hostname": "srv-prod-01",
  "reqId": "req-98f2b1c4-1234",
  "method": "POST",
  "url": "/rentals",
  "status": 201,
  "responseTime": 42,
  "msg": "Rental order created successfully"
}
```

- **HTTP Logging**: Automated via `pino-http` middleware.
- **Log Masking**: PII fields (`password`, `token`, `cardNumber`) are automatically redacted at the logger level.
- **Correlation ID Propagation**: `reqId` is attached to logger contexts across Controller, Service, and Repository calls.

### 4.3 Validation Architecture (`common/validators/` & `[module].validation.js`)

All input validation relies on **Zod**. Input payloads are validated before reaching controller logic via a generic validation middleware `validateRequest(schema)`.

```javascript
// Example validation schema structure
export const createRentalSchema = z.object({
  body: z.object({
    customerId: z.string().uuid(),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    items: z.array(z.object({
      productVariantId: z.string().uuid(),
      quantity: z.number().int().positive()
    })).nonempty()
  })
});
```

### 4.4 Error Handling & Standardized Response Architecture

#### Custom Error Class Hierarchy (`common/errors/`)
- `AppError`: Base custom operational error class extending `Error`.
- `ValidationError`: Extends `AppError` (HTTP 400). Holds field-level Zod validation messages.
- `UnauthorizedError`: Extends `AppError` (HTTP 401).
- `ForbiddenError`: Extends `AppError` (HTTP 403).
- `NotFoundError`: Extends `AppError` (HTTP 404).
- `ConflictError`: Extends `AppError` (HTTP 409). Used for unique key or state concurrency conflicts.

#### Standardized API Response Envelope (`common/utils/response.js`)
Every API response adheres to a uniform structure:

```json
{
  "success": true,
  "message": "Rental order retrieved successfully",
  "data": {
    "id": "c1f7b8a0-...",
    "orderNumber": "RO-2026-0089",
    "status": "CONFIRMED"
  },
  "meta": {
    "timestamp": "2026-07-18T12:00:00.000Z",
    "requestId": "req-98f2b1c4-1234",
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalRecords": 150,
      "totalPages": 8
    }
  },
  "errors": null
}
```

In the event of an error:
```json
{
  "success": false,
  "message": "Validation failed",
  "data": null,
  "meta": {
    "timestamp": "2026-07-18T12:00:00.000Z",
    "requestId": "req-98f2b1c4-1234"
  },
  "errors": [
    {
      "field": "endDate",
      "message": "End date must be after start date"
    }
  ]
}
```

### 4.5 API Layer & Business-Oriented Route Architecture

Endpoints represent explicit business operations without versioning prefixes (`/api/v1` is excluded per requirements):

| Method | Endpoint | Module Target | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | `auth` | User authentication & JWT issuance |
| `POST` | `/auth/register` | `auth` | Account registration |
| `POST` | `/auth/logout` | `auth` | Session termination & cookie clear |
| `POST` | `/auth/refresh` | `auth` | Token rotation |
| `GET` | `/customers` | `customers` | Paginated customer search |
| `POST` | `/customers` | `customers` | Customer registration |
| `GET` | `/products` | `products` | Product catalog retrieval |
| `POST` | `/products` | `products` | Product entry creation |
| `GET` | `/inventory` | `inventory` | Physical asset tracking |
| `PATCH` | `/inventory/:id` | `inventory` | Asset status / condition update |
| `POST` | `/reservations` | `reservations` | Asset hold reservation |
| `POST` | `/rentals` | `rentals` | Rental order checkout transaction |
| `POST` | `/returns` | `returns` | Processing item return & inspection |
| `POST` | `/payments` | `payments` | Processing order payment |
| `POST` | `/refunds` | `refunds` | Processing security deposit refund |
| `GET` | `/dashboard` | `dashboard` | Executive KPI analytics metrics |

---

## 5. Coding Standards & Import Regulations

### 5.1 Import Rules & Module Aliases
- **Absolute Aliases Required**: Deep relative path traversal (e.g. `../../../../components/Button`) is strictly forbidden.
- **Frontend Aliases** (configured in `vite.config.js`):
  - `@/` -> `client/src/`
  - `@features/` -> `client/src/features/`
  - `@components/` -> `client/src/components/`
  - `@services/` -> `client/src/services/`
  - `@store/` -> `client/src/store/`
  - `@utils/` -> `client/src/utils/`
- **Backend ES Modules**: All backend JavaScript files use native ES Module syntax (`import`/`export`). Explicit `.js` file extensions are required for all relative/aliased local imports per ES Module specifications.

### 5.2 Circular Dependency Prevention Strategy
Circular dependencies degrade performance and lead to initialization failures. To guarantee zero circular dependencies:
1. **Unidirectional Modular Flow**: Shared utilities (`common/`) cannot import from domain modules (`modules/`). Higher-level modules can depend on shared resources, but never vice versa.
2. **Barrel Exports (`index.js`) Guidelines**: Feature/Module `index.js` files must ONLY export public interfaces. Internal files within a feature must import from sibling files directly, never from their own feature's barrel file.
3. **Cross-Module Communication**: If `rentals` service needs `inventory` domain verification, it interacts with `inventory.service.js` (or a dedicated domain coordinator in `shared/`), never with `inventory.controller.js` or `inventory.routes.js`.

---

## 6. Scalability & Enterprise Best Practices

1. **Database Locking & Concurrency Control**:
   - High-concurrency inventory operations (e.g. reservation checkout) enforce pessimistic database locks (`SELECT ... FOR UPDATE`) in `inventory.repository.js` alongside PostgreSQL transactions.
   - Optimistic concurrency control is maintained via the `version` column on `inventory_items` and `rental_orders`.
2. **Pagination & Query Optimization**:
   - All listing queries require compulsory pagination limit parameters (`default: 20, max: 100`).
   - Deep pagination uses cursor-based indexing for high-volume logs (`audit_logs`, `activity_logs`).
3. **Asset & Asset State Isolation**:
   - Financial logs (`payments`, `security_deposits`) are immutable append-only structures with no soft deletion permitted.
   - PII security data (card numbers, secret keys) are never logged or stored in database fields.
