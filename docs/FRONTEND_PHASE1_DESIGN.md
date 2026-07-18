# Enterprise UI/UX Architecture & Component Specification — Phase 1 Frontend (Krish)
## Rental Management System

---

## 1. UX Strategy & Design Rationale

Phase 1 establishes the consumer and enterprise interaction foundation for the **Rental Management System**. Based on human-computer interaction (HCI) principles and inspired by modern design leaders like *Stripe Dashboard*, *Linear*, and *Vercel*, the interface optimizes for low cognitive load, rapid task execution, and visual clarity across complex rental workflows.

### Workflow Optimization & Action Prioritization
- **Primary Actions** (High Frequency): Browsing catalog, selecting variant options, checking out rentals, signing in, saving shipping addresses.
- **Secondary Actions** (Medium Frequency): Searching by SKU/title, filtering by brand/duration/color, switching default delivery addresses.
- **Rare Actions** (Low Frequency): Changing account password, administrative product creation.

---

## 2. Information Architecture & Navigation

```mermaid
graph TD
    Splash[Splash Page /] --> Catalog[Product Catalog /products]
    Splash --> Login[Sign In /login]
    Splash --> Register[Sign Up /register]
    
    Catalog --> Detail[Product Details /products/:id]
    Catalog --> Profile[User Profile /profile]
    Catalog --> Addresses[Address Book /addresses]
    Catalog --> AdminCat[Catalog Admin /admin/products]

    Login --> Catalog
    Register --> Catalog
```

- **Top Navigation Bar (`Navbar.jsx`)**: Sticky header containing brand identity, core navigation links, debounced instant search bar, wishlist counter, cart drawer trigger, and profile dropdown menu.
- **Profile Dropdown Menu**: Accessible from any view, granting direct access to My Profile, Address Book, Admin Catalog Control, and Logout.

---

## 3. Design System & Design Tokens

### 3.1 Color System & Tokens
Designed around a sleek, high-contrast dark mode palette (`#0b0f19` surface) tailored for multi-hour operational use without visual fatigue.

| Category | Token Name | Hex Value | Enterprise Usage Context |
| :--- | :--- | :--- | :--- |
| **Surface Base** | `--bg-dark` | `#0b0f19` | Main application viewport background |
| **Surface Elev** | `--bg-card` | `rgba(30, 41, 59, 0.6)` | Glassmorphism card & modal containers |
| **Primary Accent** | `--indigo-600` | `#4f46e5` | Primary CTA buttons, active tabs, default badges |
| **Secondary Accent** | `--violet-600` | `#7c3aed` | Secondary gradient highlights, hover states |
| **Success Alert** | `--emerald-400`| `#34d399` | In-stock indicators, default address badges |
| **Danger Alert** | `--rose-500` | `#f43f5e` | Out-of-stock badges, error notifications, delete actions |
| **Text Primary** | `--text-white` | `#f9fafb` | Primary headings, button labels, high-visibility text |
| **Text Secondary** | `--text-muted` | `#94a3b8` | Subtitles, captions, metadata labels |

### 3.2 Typography Hierarchy
- **Primary Font**: `Plus Jakarta Sans` (Body text, data tables, form inputs) — Selected for exceptional legibility at small font sizes (11px–13px).
- **Heading Font**: `Outfit` (H1–H4 headers, key metrics, hero banners) — Modern geometric sans-serif delivering a premium, enterprise aesthetic.

---

## 4. Reusable Component Specifications

### 4.1 `Button.jsx`
- **Variants**: `primary`, `secondary`, `outline`, `ghost`, `danger`.
- **States**: `default`, `hover`, `active`, `disabled`, `isLoading`.
- **Accessibility**: Includes `focus:ring-2 focus:ring-indigo-500/50`, `disabled:opacity-50`, and spinner replacement during async operations.

### 4.2 `Input.jsx`
- **Purpose**: Glassmorphism text input wrapper supporting leading icons, uppercase sub-labels, and animated error states.
- **Error Behavior**: Animated `text-rose-400` message below field with glowing red border.

### 4.3 `Navbar.jsx`
- **Features**: Responsive desktop & mobile views, active link indicator, live search state propagation, auth state synchronization via Redux Toolkit.

---

## 5. Screen Breakdown & High-Fidelity Wireframes

### 5.1 Sign Up & Login Flow (Matching Mockup Wireframe `Screenshot 2026-07-18 112718.png`)
```text
+-------------------------------------------------------+
|                       [ Logo ]                        |
|                     Sign In Page                      |
|                                                       |
|   Email Address   [ _____________________ ]           |
|   Password        [ _____________________ ]           |
|                                                       |
|   [x] Remember me                Forgot Password?     |
|                                                       |
|                 [   Sign In   ]                       |
|                                                       |
|           Do not have an account? Register Here       |
+-------------------------------------------------------+
```

### 5.2 Product Catalog View (Matching Mockup Wireframe `Screenshot 2026-07-18 112754.png`)
```text
+-----------------------------------------------------------------------------------+
| [Logo]  Products  Terms & Conditions  About Us  Contact Us  [Search..]  (♡) (🛒0) (👤) |
+-----------------------------------------------------------------------------------+
| FILTERS       |  PRODUCT CATALOG GRID                                             |
|               |  +-------------------+ +-------------------+ +-------------------+ |
| Brand         |  | [ Image ]         | | [ Image ]         | | [ Image ]         | |
| [Select  v]   |  | (🔵🟠)            | | [Out of Stock]  | | (🔴🟢)            | |
|               |  | Luxury Sofa Set   | | Ergonomic Desk    | | 4K Smart LED TV   | |
| Color Swatch  |  | ₹1499 / per Month | | ₹49 / per hour    | | ₹799 / per day    | |
| (🔵🟠🟢🔴)    |  +-------------------+ +-------------------+ +-------------------+ |
|               |                                                                   |
| Duration      |  Pagination:  [ < ]  [ 1 ]  [ 2 ]  [ > ]                         |
| [All  v]      |                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 6. API Client Integration & State Management

- **Redux Toolkit Slice**: `client/src/features/auth/store/authSlice.js` tracks `user`, `accessToken`, `isAuthenticated`, and async loading states.
- **Axios Interceptor**: `client/src/services/api/axiosClient.js` injects `Authorization: Bearer <token>` into every request and handles automatic 401 token refreshing.
- **Form Validation**: Powered by `react-hook-form` and `zod` schema resolvers.
