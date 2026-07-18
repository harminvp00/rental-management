# RentPe Enterprise UI/UX Design System & Layout Architecture

---

## 1. Design System Tokens & Color Palette

The **RentPe Platform** follows a high-contrast, high-density monochrome enterprise design system.

### 1.1 Neutral Slate Color Tokens
- **Base Background**: `bg-primary-50` (`#FAFAFA`)
- **Surface / Cards**: `bg-white` (`#FFFFFF`) with border `border-primary-200` (`#E5E5E5`)
- **Primary Accent & Text**: `text-primary-900` (`#171717`) / `bg-primary-900` (`#171717`)
- **Hover & Active Accents**: `hover:bg-primary-800` (`#262626`), `active:bg-primary-950` (`#0A0A0A`)
- **Muted Subtitles**: `text-primary-500` (`#737373`), `text-primary-400` (`#A3A3A3`)

### 1.2 Semantic Rounded Pill Status Badges (`px-2.5 py-0.5 rounded-full text-xs font-medium`)
- **Success Badge**: `bg-green-100 text-green-800` (e.g., *Picked Up*, *In-Stock*, *Invoiced*)
- **Warning Badge**: `bg-yellow-100 text-yellow-800` (e.g., *Quotation*, *Pending Return*)
- **Danger Badge**: `bg-red-100 text-red-800` (e.g., *Late Overdue*, *Out of Stock*)
- **Info Badge**: `bg-blue-100 text-blue-800` (e.g., *Reserved*, *Shipping*)
- **Neutral Badge**: `bg-primary-100 text-primary-800` (e.g., *Cancelled*, *General*)

---

## 2. 3-Tier Enterprise Layout Architecture

```text
+-----------------------------------------------------------------------------------+
| A. LEFT SIDEBAR (w-64)   | B. TOP CONTROL HEADER (h-16 bg-white border-b)          |
| [Logo] RentPe ERP        | [☰] Enterprise Hub / Dashboard       [Search]  (🔔) (👤)   |
|                          +--------------------------------------------------------+
| MAIN OPERATIONS          | C. CONTENT WORKSPACE AREA (flex-1 p-6 bg-primary-50)   |
| • Dashboard (Active)     |                                                        |
| • Rental Orders          | 1. KPI STAT CARDS GRID (6 Columns)                     |
| • Pickups & Delivery     | +---------+ +---------+ +---------+ +---------+        |
| • Store Returns          | | Active  | | Due Today| | Overdue | | Revenue |        |
|                          | |   42    | |    8    | |    3    | | ₹1,945  |        |
| CATALOG & INVENTORY      | +---------+ +---------+ +---------+ +---------+        |
| • Products & SKUs        |                                                        |
| • Asset Barcodes         | 2. ACTION TABS & DATA TABLE                            |
| • Pricelists & Rates     | [ 2 Today ] [ 3 Pickup ] [ 3 Return ] [ 1 Overdue ]     |
|                          | Order Ref | Customer       | Status    | Pickup | Total|
|                          | SO0001    | Wood Corner    | Reserved  | Jul 6  | ₹1520|
| USER CARD (Bottom)       | SO0010    | John Miller    | Late Over | Jul 6  | ₹1520|
+--------------------------+--------------------------------------------------------+
```

---

## 3. Core UI View Patterns

1. **Summary KPI Dashboard Grid**: Stat cards with numeric counters (`text-xl font-bold text-primary-900`), trend metrics, and Lucide icons.
2. **Data Table / List Views**: High-density tabular layout with debounced search, rounded pill status badges, date ranges, and action buttons.
3. **Master Detail / Form Views**: Split form panels with breadcrumb status steppers and line item tables.
