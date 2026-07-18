# Comprehensive Master Development Blueprint & Technical Implementation Guide
## Enterprise Rental Management System

---

## Executive Summary & Architecture Strategy

This document is the **definitive, production-grade technical implementation specification** for the **Enterprise Rental Management System**. It outlines every architectural layer, database mapping, security policy, developer task assignment, and API contract across all 14 core business features.

Development is executed by a 3-person team in **synchronous 2-by-2 feature iterations**:
- 👨‍💻 **Krish (Frontend Lead)**: Builds all client-side UI pages, components, React Hook Form + Zod forms, Redux slices, custom hooks, and API integration for **both features** in every phase.
- ⚙️ **Ashish (Backend Engineer 1)**: Builds the end-to-end backend module (Routes, Controller, Service, Repository, DTOs, Mappers, Validations) for **Feature A** in every phase.
- ⚙️ **Harmin (Backend Engineer 2)**: Builds the end-to-end backend module (Routes, Controller, Service, Repository, DTOs, Mappers, Validations) for **Feature B** in every phase.

---

# PHASE 1: CORE FOUNDATION & PRODUCT CATALOG

## FEATURE 1: Authentication, User Profiles & Address Management
- **Backend Lead**: Ashish (Feature 1A)
- **Frontend Lead**: Krish (Feature 1A & 1B)
- **Database Tables**: `users`, `addresses`, `features`, `employee_feature_permissions`, `audit_logs`
- **Prisma Models**: `User`, `Address`, `Feature`, `EmployeeFeaturePermission`, `AuditLog`

### 1.1 Detailed Business & Operational Context
This feature establishes identity management and address book capabilities for all system actors (`ADMIN`, `EMPLOYEE`, `CUSTOMER`). Customers can register online, manage multiple shipping/billing addresses, and update profile details. Employees log in to access backend administrative features governed by fine-grained permissions.

### 1.2 Granular Task Allocation per Developer
#### ⚙️ Ashish (Backend Task Allocation)
1. **Module Scaffolding**: Create `server/src/modules/auth/`, `server/src/modules/users/`, and `server/src/modules/addresses/`.
2. **Security & Hashing**: Integrate `bcryptjs` with 12 salt rounds for password hashing.
3. **Token Management**: Implement JWT authentication service issuing:
   - Access Token: 15-minute expiration, sent via HTTP `Authorization: Bearer <token>` header.
   - Refresh Token: 7-day expiration, sent via HTTP-Only, `SameSite=Strict` secure cookie.
4. **Middleware**:
   - `authenticateToken`: Validates JWT signature and attaches `req.user`.
   - `requireRole(...roles)`: Verifies role permissions (`ADMIN`, `EMPLOYEE`, `CUSTOMER`).
   - `requireFeaturePermission(featureCode)`: Queries `employee_feature_permissions` for granular employee access control.
5. **Repositories & Services**: Implement Prisma queries in `users.repository.js` and `addresses.repository.js`.
6. **Unit Tests**: Write unit tests for login, registration, token refresh, and address CRUD logic.

#### 👨‍💻 Krish (Frontend Task Allocation)
1. **Module Scaffolding**: Create `client/src/features/auth/`, `client/src/features/profile/`, and `client/src/features/addresses/`.
2. **State Management**: Implement `authSlice.js` in Redux Toolkit to manage `currentUser`, `isAuthenticated`, `accessToken`, and address list state.
3. **Axios Interceptor**: Configure `client/src/services/api/axiosClient.js` to automatically attach Bearer tokens to requests and seamlessly refresh tokens on 401 response status.
4. **UI Components & Pages**:
   - `SplashPage.jsx`: App intro splash view.
   - `LoginPage.jsx`: User login form with email/password validation.
   - `RegisterPage.jsx`: Customer self-registration form.
   - `ProfilePage.jsx`: Profile editing, password change, and photo display.
   - `AddressListPage.jsx` & `AddressModal.jsx`: Address creation/editing modal with default address toggle.

### 1.3 Security & Authorization Protocols
- **Brute Force Protection**: Max 5 failed login attempts per IP per 15 minutes.
- **Input Sanitization**: Zod schemas validate format of email, phone number, postal code, and password strength (min 8 chars, 1 uppercase, 1 digit, 1 special char).
- **Audit Logging**: PostgreSQL trigger `trg_users_audit` automatically logs changes to `audit_logs`.

### 1.4 API Endpoint Contracts

#### 1. `POST /auth/register` (Public)
- **Request Payload**:
```json
{
  "fullName": "Jane Doe",
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!",
  "phone": "+19876543210"
}
```
- **Success Response (201 Created)**:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "c1f7b8a0-1111-2222-3333-444455556666",
      "fullName": "Jane Doe",
      "email": "jane.doe@example.com",
      "role": "CUSTOMER",
      "isActive": true,
      "createdAt": "2026-07-18T13:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "meta": { "timestamp": "2026-07-18T13:00:00.000Z" }
}
```
- **Error Response (409 Conflict)**:
```json
{
  "success": false,
  "message": "Email address is already registered",
  "data": null,
  "errors": [{ "field": "email", "message": "Email is already in use" }]
}
```

#### 2. `POST /auth/login` (Public)
- **Request Payload**:
```json
{
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!"
}
```
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "c1f7b8a0-1111-2222-3333-444455556666",
      "fullName": "Jane Doe",
      "email": "jane.doe@example.com",
      "role": "CUSTOMER"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 3. `GET /addresses` (Authenticated Customer)
- **Headers**: `Authorization: Bearer <accessToken>`
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "addr-1000-2000-3000",
      "addressType": "SHIPPING",
      "line1": "100 Innovation Way",
      "line2": "Suite 400",
      "city": "Tech City",
      "state": "CA",
      "country": "USA",
      "postalCode": "94016",
      "isDefault": true
    }
  ]
}
```

---

## FEATURE 2: Product Catalog, Categories & Variants
- **Backend Lead**: Harmin (Feature 1B)
- **Frontend Lead**: Krish (Feature 1A & 1B)
- **Database Tables**: `categories`, `products`, `product_variants`, `product_images`
- **Prisma Models**: `Category`, `Product`, `ProductVariant`, `ProductImage`

### 2.1 Detailed Business & Operational Context
The catalog allows rental businesses to organize products into hierarchical categories. Each product has multiple rentable variants (defining SKU, Brand, Manufacturer, Color, Size) and associated image galleries.

### 2.2 Granular Task Allocation per Developer
#### ⚙️ Harmin (Backend Task Allocation)
1. **Module Scaffolding**: Create `server/src/modules/products/`, `server/src/modules/productVariants/`, and category controllers.
2. **Text Search & Indexing**: Write optimized Prisma raw queries/filters taking advantage of GIN trigram indexes (`idx_products_name_trgm`, `idx_variants_sku_trgm`).
3. **SEO Slugs**: Implement auto-slug generator utility producing clean, unique URL slugs.
4. **Image Handling**: Configure `multer` upload middleware for local file storage in `server/src/modules/uploads/`.
5. **DTO & Mappers**: Implement `products.mapper.js` to ensure raw Prisma data objects are mapped to clean public API DTOs.

#### 👨‍💻 Krish (Frontend Task Allocation)
1. **Module Scaffolding**: Create `client/src/features/products/` and `client/src/features/productVariants/`.
2. **Catalog State**: Implement `productSlice.js` for filtering, sorting, category navigation, and pagination.
3. **UI Components & Pages**:
   - `ProductCatalogPage.jsx`: Public rental catalog grid with search and category filters.
   - `ProductDetailPage.jsx`: Detailed product view with variant selector buttons (Color, Size, SKU) and image gallery carousel.
   - `AdminProductManagementPage.jsx`: CRUD table for managing categories, products, and variants.
   - `VariantModal.jsx`: Modal for adding/editing product variants and uploading image files.

### 2.3 API Endpoint Contracts

#### 1. `GET /products` (Public)
- **Query Params**: `page=1&limit=12&search=drill&categoryId=uuid&sort=name_asc`
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-5555-6666",
      "name": "DeWalt Cordless Drill",
      "slug": "dewalt-cordless-drill",
      "categoryName": "Power Tools",
      "primaryImageUrl": "/uploads/drill-primary.png",
      "variants": [
        {
          "id": "var-7777-8888",
          "sku": "SKU-DW-20V-MAX",
          "brand": "DeWalt",
          "color": "Yellow",
          "size": "Standard"
        }
      ]
    }
  ],
  "meta": {
    "pagination": { "page": 1, "limit": 12, "totalRecords": 1, "totalPages": 1 }
  }
}
```

#### 2. `POST /products` (Admin / Employee with `CATALOG_MANAGE` Permission)
- **Headers**: `Authorization: Bearer <accessToken>`
- **Request Payload**:
```json
{
  "categoryId": "cat-1234-5678",
  "name": "Bosch Heavy Duty Drill",
  "description": "800W Professional Rotary Drill",
  "variants": [
    {
      "sku": "SKU-BOSCH-800W",
      "brand": "Bosch",
      "manufacturer": "Bosch Heavy Tech",
      "color": "Blue",
      "size": "Heavy"
    }
  ]
}
```

---

# PHASE 2: PRICING & INVENTORY ASSETS

## FEATURE 3: Master Rental Periods & Dynamic Price Lists
- **Backend Lead**: Ashish (Feature 2A)
- **Frontend Lead**: Krish (Feature 2A & 2B)
- **Database Tables**: `rental_periods`, `price_lists`, `price_list_items`
- **Prisma Models**: `RentalPeriod`, `PriceList`, `PriceListItem`

### 3.1 Business Context & Logic
Provides master rental period definitions (`HOURLY`, `DAILY`, `WEEKLY`, `MONTHLY`) and time-bound price lists. Supports setting base rental rates for specific product variants across different rental durations.

### 3.2 Task Breakdown
- **Ashish (Backend)**: Build `rental_periods` and `price_lists` repositories, period price resolution services, and date-range validation (`validTo >= validFrom`).
- **Krish (Frontend)**: Build Admin Price List Editor, Rental Duration Picker on Product Detail Page, and live rental price calculator widget.

### 3.3 API Endpoint Contract
#### `GET /products/:variantId/price` (Public)
- **Query Params**: `periodId=uuid`
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "productVariantId": "var-7777-8888",
    "rentalPeriodCode": "DAILY",
    "durationHours": 24,
    "price": 45.00
  }
}
```

---

## FEATURE 4: Inventory & Physical Asset Barcode Tracking
- **Backend Lead**: Harmin (Feature 2B)
- **Frontend Lead**: Krish (Feature 2A & 2B)
- **Database Tables**: `inventory_items`
- **Prisma Model**: `InventoryItem`

### 4.1 Business Context & Concurrency Logic
Every physical rentable asset has a unique barcode asset code, condition status (`NEW`, `GOOD`, `FAIR`, `DAMAGED`, `UNUSABLE`), operational status (`AVAILABLE`, `RESERVED`, `RENTED`, `IN_REPAIR`, `RETIRED`), and an optimistic-locking counter (`version`).

### 4.2 Task Breakdown
- **Harmin (Backend)**: Build `inventory` repository utilizing partial index `idx_inventory_available_by_variant`, enforce DB state machine trigger `fn_validate_inventory_status_transition`, and implement barcode generator.
- **Krish (Frontend)**: Build Barcode Asset Scanner, Physical Asset Inventory Grid, Asset Addition Form, and Condition Badge UI.

---

# PHASE 3: HOLDS & IN-STORE QUOTATION

## FEATURE 5: Shopping Carts & 15-Minute Temporary Hold Reservations
- **Backend Lead**: Ashish (Feature 3A)
- **Frontend Lead**: Krish (Feature 3A & 3B)
- **Database Tables**: `shopping_carts`, `shopping_cart_items`, `reservations`
- **Prisma Models**: `ShoppingCart`, `ShoppingCartItem`, `Reservation`

### 5.1 Business Logic & Concurrency Control
When a customer adds an item to cart or begins checkout, the system invokes database function `fn_reserve_inventory_item` using `SELECT FOR UPDATE SKIP LOCKED`. This places a 15-minute temporary hold reservation (`reservations`) on a specific inventory item, preventing double-booking under concurrent user traffic. Stale holds are auto-released by `fn_expire_reservations`.

### 5.2 Task Breakdown
- **Ashish (Backend)**: Build `shopping_carts` and `reservations` modules, integrate `fn_reserve_inventory_item` stored function, and set up background cron worker to release expired holds.
- **Krish (Frontend)**: Build Shopping Cart Drawer, 15-Minute Reservation Hold Countdown Timer, and Checkout Step 1 screen.

---

## FEATURE 6: In-Store Offline Quotations & Templates
- **Backend Lead**: Harmin (Feature 3B)
- **Frontend Lead**: Krish (Feature 3A & 3B)
- **Database Tables**: `quotations`, `quotation_items`
- **Prisma Models**: `Quotation`, `QuotationItem`

### 6.1 Business Context
Enables store managers/employees to handle walk-in customers by building custom rental quotes, selecting products, setting custom pricing, and converting accepted quotes directly into confirmed rental orders.

### 6.2 Task Breakdown
- **Harmin (Backend)**: Build `quotations` module, automatic subtotal/tax calculation engine, and quote-to-order conversion logic.
- **Krish (Frontend)**: Build Admin In-Store Quotation Builder, Customer Search Lookup Modal, and Printable PDF Quote View.

---

# PHASE 4: RENTAL ORDERS & PAYMENTS

## FEATURE 7: Confirmed Rental Orders Lifecycle
- **Backend Lead**: Ashish (Feature 4A)
- **Frontend Lead**: Krish (Feature 4A & 4B)
- **Database Tables**: `rental_orders`, `rental_order_items`, `activity_logs`
- **Prisma Models**: `RentalOrder`, `RentalOrderItem`, `ActivityLog`

### 7.1 Order Lifecycle State Machine
`PENDING_PAYMENT` ➔ `CONFIRMED` ➔ `PICKED_UP` ➔ `ACTIVE` ➔ `RETURNED` ➔ `COMPLETED` (or `CANCELLED`).

### 7.2 API Endpoint Contract Example
#### `POST /rentals` (Customer / Employee)
- **Request Payload**:
```json
{
  "customerId": "c1f7b8a0-1111-2222-3333-444455556666",
  "startDate": "2026-08-01T09:00:00Z",
  "endDate": "2026-08-05T09:00:00Z",
  "items": [
    {
      "inventoryItemId": "inv-1111-2222",
      "productVariantId": "var-7777-8888",
      "rentalPeriodId": "period-daily",
      "unitPrice": 45.00
    }
  ]
}
```

---

## FEATURE 8: Security Deposits & Immutable Payment Ledger
- **Backend Lead**: Harmin (Feature 4B)
- **Frontend Lead**: Krish (Feature 4A & 4B)
- **Database Tables**: `payments`, `security_deposits`, `refunds`
- **Prisma Models**: `Payment`, `SecurityDeposit`, `Refund`

### 8.1 Business & Security Rules
All payment records are immutable financial audit entries (no soft deletion). Security deposits are held in `HELD` status upon checkout and refunded back to the customer upon verified timely return.

---

# PHASE 5: FIELD OPERATIONS (PICKUP & RETURN)

## FEATURE 9: Pickup Management & Schedule
- **Backend Lead**: Ashish (Feature 5A)
- **Frontend Lead**: Krish (Feature 5A & 5B)
- **Database Tables**: `pickup_tasks`
- **Prisma Model**: `PickupTask`

### 9.1 Operations
Manages daily scheduled customer store collections or delivery routes. Assigns employee handlers and tracks completion timestamps.

---

## FEATURE 10: Store Returns & Automated Late Fee Deduction
- **Backend Lead**: Harmin (Feature 5B)
- **Frontend Lead**: Krish (Feature 5A & 5B)
- **Database Tables**: `return_tasks`, `late_fee_rules`, `penalties`
- **Prisma Models**: `ReturnTask`, `LateFeeRule`, `Penalty`

### 10.1 Automated Overdue Late Fee Calculation
If return completion timestamp > scheduled return time + grace period hours, the backend service automatically calculates overdue penalty charges based on `late_fee_rules` and records a `penalties` entry to be deducted from `security_deposits`. Enforces DB trigger `fn_validate_return_after_pickup`.

---

# PHASE 6: INSPECTION, DAMAGES & REPAIR

## FEATURE 11: Damage Inspection & Penalty Deductions
- **Backend Lead**: Ashish (Feature 6A)
- **Frontend Lead**: Krish (Feature 6A & 6B)
- **Database Tables**: `damage_reports`
- **Prisma Model**: `DamageReport`

---

## FEATURE 12: Repair Orders & Stock Restoration
- **Backend Lead**: Harmin (Feature 6B)
- **Frontend Lead**: Krish (Feature 6A & 6B)
- **Database Tables**: `repair_orders`
- **Prisma Model**: `RepairOrder`

---

# PHASE 7: ANALYTICS & SYSTEM CONFIGURATION

## FEATURE 13: Rental Operations Executive Dashboard
- **Backend Lead**: Ashish (Feature 7A)
- **Frontend Lead**: Krish (Feature 7A & 7B)

### 13.1 Real-Time Analytics Endpoints
Provides real-time aggregated metrics for Active Rentals, Overdue Returns, Total Revenue, Held Deposits, and Maintenance Queue counts.

---

## FEATURE 14: System Settings & Notification Center
- **Backend Lead**: Harmin (Feature 7B)
- **Frontend Lead**: Krish (Feature 7A & 7B)
- **Database Tables**: `settings`, `notifications`
- **Prisma Models**: `Setting`, `Notification`

---

### End-to-End Definition of Done

Each phase is considered complete ONLY when:
1. All Zod validation schemas pass unit tests.
2. All Express controller routes return standardized JSON responses.
3. Concurrency locks (`FOR UPDATE SKIP LOCKED`) are verified under multi-client simulation.
4. React frontend components render smoothly with zero unhandled promise rejections or console errors.
