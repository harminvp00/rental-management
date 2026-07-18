# Detailed Development Implementation Plan — Rental Management System

---

## 1. Goal Description & Team Organization

This document establishes the production-ready implementation roadmap for the **Rental Management System**. The solution addresses key operational challenges including centralized monitoring, automatic late return fee calculation, real-time deposit tracking, and field pickup/return management.

### Team Roles & Responsibilities

The implementation is executed by a 3-member team working in synchronized **2-feature paired iterations**:

- 👨‍💻 **Krish (Frontend Lead)**: Responsible for building all client-side UI components, pages, forms (React Hook Form + Zod), Redux Toolkit slices, custom hooks, and API integration for both features in each iteration.
- ⚙️ **Ashish (Backend Engineer 1)**: Responsible for building the backend stack (Routes, Controller, Service, Repository, DTOs, Mappers, Validations) for **Feature A** in each iteration.
- ⚙️ **Harmin (Backend Engineer 2)**: Responsible for building the backend stack (Routes, Controller, Service, Repository, DTOs, Mappers, Validations) for **Feature B** in each iteration.

---

## 2. Phased Development Roadmap (2-by-2 Feature Iterations)

To ensure high quality, stability, and testability, development is structured into **7 sequential phases**. Each phase focuses on **2 priority features**, completing backend, frontend, unit testing, and integration testing before advancing.

```mermaid
graph TD
    P1[Phase 1: Core Security & Catalog] --> P2[Phase 2: Pricing & Inventory Assets]
    P2 --> P3[Phase 3: Shopping & In-Store Quotation]
    P3 --> P4[Phase 4: Rental Orders & Payments]
    P4 --> P5[Phase 5: Field Operations: Pickup & Return]
    P5 --> P6[Phase 6: Inspection, Damages & Repair]
    P6 --> P7[Phase 7: Dashboard Analytics & System Config]
```

---

## PHASE 1: Core Authentication & Product Catalog

### Feature 1: Authentication & User/Profile Management
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: User registration, login, JWT token management, password hashing, and user address management.

#### 1. Implementation Details
- **Backend (Ashish)**: Implement JWT authentication (`auth` module) using HTTP-Only cookies for refresh tokens and Bearer tokens for access tokens. Password hashing using `bcryptjs`. Implement `users` and `addresses` module endpoints.
- **Frontend (Krish)**: Build Splash Screen, Login Page, Sign-Up Page, Profile Page, Address Management Component, Redux `authSlice`, and Axios Auth Interceptors.

#### 2. Security Implementation
- Password hash strength min 12 salt rounds.
- Protection against Brute Force attacks (Rate limiting middleware via `express-rate-limit`: max 5 attempts per 15 minutes on `/auth/login`).
- Input sanitization against XSS & SQL Injection via Zod payload validation.
- User Role discrimination (`ADMIN`, `EMPLOYEE`, `CUSTOMER`).

#### 3. API Specifications

##### `POST /auth/login`
- **Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```
- **Response Payload**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "c1f7b8a0-...",
      "fullName": "John Doe",
      "email": "user@example.com",
      "role": "CUSTOMER"
    },
    "accessToken": "eyJhbGciOi..."
  },
  "meta": { "timestamp": "2026-07-18T12:00:00.000Z" }
}
```

##### `POST /auth/register`
- **Request Body**:
```json
{
  "fullName": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123!",
  "phone": "+1234567890"
}
```

#### 4. Feature Linkages
- `users` table acts as foreign key target for almost all business modules (`created_by`, `updated_by`, `customer_id`, `assigned_employee_id`).

---

### Feature 2: Product Catalog & Variants
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Categories, Products, Product Variants (Brand, Manufacturer, Color, Size), and Product Images.

#### 1. Implementation Details
- **Backend (Harmin)**: CRUD for `categories`, `products`, `product_variants`, and `product_images`. Slug generation helper for SEO URLs. GIN trigram index support for fast text searching.
- **Frontend (Krish)**: Product Browsing Grid, Category Navigation Bar, Variant Selector, Image Gallery Component, Catalog Search & Filter Controls.

#### 2. Security Implementation
- Read access public (`CUSTOMER` & unauthenticated). Write access strictly restricted to `ADMIN` and `EMPLOYEE` with `CATALOG_MANAGE` feature permission.

#### 3. API Specifications

##### `GET /products`
- **Query Params**: `page=1&limit=20&search=drill&categoryId=uuid`
- **Response Payload**:
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-uuid",
      "name": "Heavy Duty Power Drill",
      "slug": "heavy-duty-power-drill",
      "categoryName": "Power Tools",
      "variantsCount": 3
    }
  ],
  "meta": { "pagination": { "page": 1, "limit": 20, "totalRecords": 1 } }
}
```

##### `POST /products` (Admin/Employee Only)
- **Request Body**:
```json
{
  "categoryId": "cat-uuid",
  "name": "DeWalt Power Drill",
  "description": "20V MAX Cordless Drill Combo Kit"
}
```

---

## PHASE 2: Pricing & Inventory Assets

### Feature 3: Rental Periods & Price Lists
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Master rental duration units (`HOURLY`, `DAILY`, `WEEKLY`, `MONTHLY`) and dynamic price lists (`price_lists`, `price_list_items`).

#### 1. Implementation Details
- **Backend (Ashish)**: Endpoints to manage price lists, default system price list lookup, date-effective pricing overrides, and rental period resolution logic.
- **Frontend (Krish)**: Admin Price List Management Table, Rental Period Selector component on Product Details page, Price Calculation preview modal.

#### 2. Security Implementation
- `ADMIN` exclusive write access. Public read access to active price list items for current date window.

#### 3. API Specifications

##### `GET /products/:variantId/price`
- **Query Params**: `periodId=uuid`
- **Response Payload**:
```json
{
  "success": true,
  "data": {
    "productVariantId": "variant-uuid",
    "rentalPeriodCode": "DAILY",
    "price": 45.00
  }
}
```

---

### Feature 4: Inventory & Physical Asset Tracking
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Asset barcode tracking (`inventory_items`), condition grading (`NEW`, `GOOD`, `FAIR`, `DAMAGED`), and state-machine transitions (`AVAILABLE`, `RESERVED`, `RENTED`, `IN_REPAIR`).

#### 1. Implementation Details
- **Backend (Harmin)**: Inventory repository with optimistic locking checks (`version`), asset barcode generation/lookup, state transition database validation trigger integration.
- **Frontend (Krish)**: Barcode/Asset Lookup screen, Inventory Status Board, Asset Creation Modal, Physical Condition Badge indicator components.

#### 2. Security Implementation
- Strict status transition validator trigger (`fn_validate_inventory_status_transition`) prevents invalid manual status forced changes.

#### 3. API Specifications

##### `GET /inventory`
- **Query Params**: `status=AVAILABLE&variantId=uuid`
- **Response Payload**:
```json
{
  "success": true,
  "data": [
    {
      "id": "inv-uuid",
      "assetCode": "AST-DRL-00192",
      "status": "AVAILABLE",
      "condition": "GOOD",
      "location": "Aisle 4, Shelf B"
    }
  ]
}
```

---

## PHASE 3: Shopping, Holds & In-Store Quotation

### Feature 5: Shopping Cart & Temporary Hold Reservations
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Customer shopping cart management and 15-minute temporary hold reservations (`reservations`) with optimistic locking (`FOR UPDATE SKIP LOCKED`).

#### 1. Implementation Details
- **Backend (Ashish)**: `fn_reserve_inventory_item` integration, cart item management, automated background expiry sweep (`fn_expire_reservations`).
- **Frontend (Krish)**: Shopping Cart Drawer, Hold Countdown Timer component, Cart Checkout Confirmation screen.

#### 2. API Specifications

##### `POST /reservations`
- **Request Body**:
```json
{
  "productVariantId": "variant-uuid",
  "startDate": "2026-08-01T09:00:00Z",
  "endDate": "2026-08-03T09:00:00Z"
}
```

---

### Feature 6: In-Store Quotations & Templates
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Admin offline customer quotation builder (`quotations`, `quotation_items`), quotation conversion to confirmed rentals.

#### 1. Implementation Details
- **Backend (Harmin)**: Quotation calculation engine (subtotal, taxes, total), quotation PDF/Invoice data generator payload.
- **Frontend (Krish)**: Admin In-Store Quotation Builder, Customer Search Lookup modal, Quotation Print Preview component.

---

## PHASE 4: Rental Orders & Payments

### Feature 7: Rental Orders Lifecycle
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Confirmed rental orders (`rental_orders`, `rental_order_items`), order status workflow (`PENDING_PAYMENT` -> `CONFIRMED` -> `PICKED_UP` -> `ACTIVE` -> `RETURNED` -> `COMPLETED`).

#### 1. Implementation Details
- **Backend (Ashish)**: Transactional order creation, rental order item locking, activity log trigger tracking (`fn_log_rental_order_activity`).
- **Frontend (Krish)**: Customer Rental History page, Admin Order Detail view, Order Invoice PDF Download view.

---

### Feature 8: Security Deposits & Payments
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Immutable payment records (`payments`), security deposit holds (`security_deposits`), and refund processing (`refunds`).

#### 1. Implementation Details
- **Backend (Harmin)**: Percentage/Fixed deposit calculator, payment gateway simulation, tokenized transaction reference handling.
- **Frontend (Krish)**: Payment Modal Component (UPI, Card, Cash selection), Security Deposit Breakdown view.

---

## PHASE 5: Field Operations (Pickup & Return)

### Feature 9: Pickup Management & Daily Schedule
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Daily pickup tasks (`pickup_tasks`), store collect / delivery scheduling, employee task assignment.

#### 1. Implementation Details
- **Backend (Ashish)**: Pickup schedule route query endpoints, employee assignment updating, barcode scan confirmation endpoint.
- **Frontend (Krish)**: Field Employee Pickup Dashboard, Barcode Scanner integration, Digital Customer Signature Component.

---

### Feature 10: Return Management & Late Fee Automated Calculations
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Daily return tasks (`return_tasks`), automated late return penalty calculation (`late_fee_rules`, `penalties`), cross-table return after pickup validation trigger (`fn_validate_return_after_pickup`).

#### 1. Implementation Details
- **Backend (Harmin)**: Automatic late fee deduction calculation logic against security deposit amount, grace period verification.
- **Frontend (Krish)**: Store Return Inspection Desk screen, Late Return Penalty Notice banner, Deposit Settlement Breakdown component.

---

## PHASE 6: Quality, Damage & Maintenance

### Feature 11: Damage Inspection & Penalty Deductions
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Physical damage logging (`damage_reports`), damage severity rating (`MINOR`, `MODERATE`, `SEVERE`, `TOTAL_LOSS`), penalty creation.

---

### Feature 12: Repair Orders & Stock Restoration
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Workstation repair tickets (`repair_orders`), repair cost accounting, inventory item status restoration upon completion.

---

## PHASE 7: Analytics & System Settings

### Feature 13: Rental Operations Dashboard
- **Primary Owner (Backend)**: Ashish
- **Primary Owner (Frontend)**: Krish
- **Focus**: Executive KPI analytics endpoint (Active Rentals, Overdue Counts, Revenue, Security Deposits Held, Late Fee Totals).

---

### Feature 14: System Settings & Notifications
- **Primary Owner (Backend)**: Harmin
- **Primary Owner (Frontend)**: Krish
- **Focus**: Organization settings (`settings`), user notification center (`notifications`).

---

## 3. Verification & Testing Plan

### Automated Testing
```bash
# Backend Unit & Integration Tests
cd server && npm run test

# Prisma Migration & Database Integrity Check
cd server && npm run prisma:migrate
```

### Manual Verification Matrix
1. **Concurrency Checkout Test**: Simulate two parallel checkouts for a single remaining inventory item. Verify `FOR UPDATE SKIP LOCKED` guarantees only one user receives confirmation while the second receives an out-of-stock response.
2. **Late Return Calculation Test**: Trigger a product return past grace period; verify late fee penalty is automatically computed and deducted from the held security deposit.
