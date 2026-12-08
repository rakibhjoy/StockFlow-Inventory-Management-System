# StockFlow — Complete Project Requirements, Architecture, Folder Guide & Workflow

> **Purpose of this document:** This is a complete, self-contained technical reference for the **StockFlow Inventory Management System**. You can read it to learn how every folder and layer works (Database, Spring Boot Backend, and Vanilla JS Frontend), or paste it directly into any AI assistant so it immediately understands the full architecture, data model, API contracts, and business workflows.

## Dashboard Screenshot

![StockFlow Inventory Dashboard](docs/screenshots/dashboard-home.png)

---

## 1. Project Overview & Tech Stack

| Layer | Technology | Role |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (Fetch API) | Separated multi-page admin dashboard (`http://localhost:5500`) |
| **Backend** | Java 17, Spring Boot 3.3.5 (Web, JPA, Validation, Security) | Stateless REST API server (`http://localhost:8080/api`) |
| **ORM** | Spring Data JPA / Hibernate | Maps Java entities to MySQL tables & handles transactions |
| **Database** | MySQL 8.0 (`inventory_db`) | Persistent relational storage with foreign keys & constraints |
| **Currency** | BDT (`৳`) | Monetary values stored with `BigDecimal` (`DECIMAL(12,2)` / `DECIMAL(14,2)`) |
| **Build & Test** | Maven Wrapper (`mvnw` / `mvnw.cmd`), JUnit 5, H2 (test profile) | Zero-setup build and automated integration testing |

---

## 2. Functional Requirements

1. **Dashboard:** Total Products, Total Stock Quantity, Total Categories, Low Stock Products, Inventory Cost/Retail Value, Category Overview bars, Low Stock Alerts, and Recent Stock Activities.
2. **Product Management:** Full CRUD (Add, Edit, Delete, View), unique SKU, Category relation, Purchase Price, Selling Price, Quantity, Reorder Level (low-stock threshold), search & filters.
3. **Category Management:** Full CRUD, displays product count & total stock per category, view all products inside any category, prevents deleting categories that still contain products.
4. **Stock Management:** Stock In (Purchase) and Stock Out (Sales), automatic product quantity updates inside `@Transactional` methods, strict **negative stock prevention**, live stock availability, and filterable transaction history.
5. **Procurement Management:** Supplier directory (CRUD), multi-item Purchase Orders, status tracking (`PENDING`, `RECEIVED`, `CANCELLED`), and **automatic inventory replenishment + `STOCK_IN` logging** when a PO is marked `RECEIVED`.
6. **Reports:** Total Inventory Value (Cost, Retail, Estimated Profit), Product Stock Report, Low-Stock Report, Purchase History, Stock Movement History, plus **CSV Export** and **Print**.

---

## 3. Complete Folder Structure & What Every Folder Does

```text
inventory_springboot/
├── database/                         # Raw SQL schema & test seed data
│   ├── schema.sql                    # Creates inventory_db and all 6 MySQL tables
│   └── sample-data.sql               # Inserts sample categories, products, suppliers, POs & transactions
│
├── backend/                          # Java Spring Boot REST API (Layered Architecture)
│   ├── pom.xml                       # Maven dependencies & Spring Boot 3.3.5 parent config
│   ├── mvnw / mvnw.cmd               # Maven Wrapper scripts (run Maven without global install)
│   ├── .mvn/wrapper/                 # Maven Wrapper version & download URL config
│   └── src/
│       ├── main/
│       │   ├── java/com/inventory/
│       │   │   ├── InventoryApplication.java    # Main entry point (@SpringBootApplication)
│       │   │   ├── config/                      # Application-level configuration (CORS)
│       │   │   ├── security/                    # Spring Security filter chain (stateless REST)
│       │   │   ├── entity/                      # JPA @Entity classes & enums (DB table models)
│       │   │   ├── repository/                  # Spring Data JPA interfaces (SQL/JPQL queries)
│       │   │   ├── dto/                         # Request & Response Java records + validation
│       │   │   ├── mapper/                      # Converts Entities <-> Response DTOs
│       │   │   ├── exception/                   # Custom exceptions & GlobalExceptionHandler
│       │   │   ├── service/                     # Business logic interfaces
│       │   │   ├── service/impl/                # @Service & @Transactional implementations
│       │   │   └── controller/                  # @RestController HTTP endpoints (/api/**)
│       │   └── resources/
│       │       ├── application.properties       # MySQL connection, JPA, port & CORS settings
│       │       └── static/                      # Empty by design (frontend is separated)
│       └── test/
│           ├── java/com/inventory/
│           │   └── InventorySystemIntegrationTest.java  # Automated service/DB tests
│           └── resources/
│               └── application-test.properties  # H2 in-memory MySQL-mode config for tests
│
├── frontend/                         # Completely separated static web app
│   ├── index.html                    # Dashboard page
│   ├── products.html                 # Products CRUD & search page
│   ├── categories.html               # Categories grid & category-products modal
│   ├── stock.html                    # Stock In/Out form, availability & history
│   ├── procurement.html              # Suppliers directory & Purchase Orders workflow
│   ├── reports.html                  # Valuation KPIs, 4 report tabs, CSV & Print
│   ├── assets/
│   │   └── logo.svg                  # Brand icon
│   ├── css/
│   │   └── styles.css                # Complete responsive design system (desktop/tablet/mobile)
│   └── js/
│       ├── api.js                    # Centralized Fetch API wrapper for all /api/* calls
│       ├── utils.js                  # BDT (৳) formatting, dates, toasts, modals, CSV export
│       ├── layout.js                 # Shared sidebar renderer, mobile menu & API status check
│       ├── dashboard.js              # Controller logic for index.html
│       ├── products.js               # Controller logic for products.html
│       ├── categories.js             # Controller logic for categories.html
│       ├── stock.js                  # Controller logic for stock.html
│       ├── procurement.js            # Controller logic for procurement.html
│       └── reports.js                # Controller logic for reports.html
│
├── README.md                         # Quick setup & API reference
└── PROJECT_GUIDE.md                  # This full learning & AI-context guide
```

---

## 4. Deep Dive: How Each Layer Works

### A. Database Layer (`database/`)
MySQL stores 6 normalized tables with foreign keys and check constraints:
1. **`categories`** — Product groups (`id`, `name` UNIQUE, `description`, timestamps).
2. **`products`** — Catalog items (`id`, `name`, `sku` UNIQUE, `category_id` FK -> `categories`, `purchase_price`, `selling_price`, `quantity >= 0`, `reorder_level >= 0`).
3. **`stock_transactions`** — Immutable audit log (`id`, `product_id` FK -> `products`, `type` = `STOCK_IN`/`STOCK_OUT`, `quantity`, `previous_quantity`, `new_quantity`, `unit_price`, `reference_number`, `notes`, `transaction_date`).
4. **`suppliers`** — Vendor records (`id`, `name`, `contact_person`, `email`, `phone`, `address`).
5. **`purchase_orders`** — Procurement headers (`id`, `order_number` UNIQUE, `supplier_id` FK -> `suppliers`, `status` = `PENDING`/`RECEIVED`/`CANCELLED`, `total_amount`, `order_date`, `received_date`, `notes`).
6. **`purchase_order_items`** — Line items (`id`, `purchase_order_id` FK -> `purchase_orders` ON DELETE CASCADE, `product_id` FK -> `products`, `quantity`, `unit_price`, `line_total`).

### B. Backend Layered Architecture (`backend/src/main/java/com/inventory/`)

Every HTTP request flows through these layers in strict order:

```text
Browser (Fetch API)
   │
   ▼
[1] security/ + config/     -> SecurityConfig & CorsConfig allow cross-origin REST calls
   │
   ▼
[2] controller/             -> Receives HTTP request, validates @Valid DTO, calls Service
   │
   ▼
[3] service/ + service/impl -> Executes business rules inside @Transactional boundaries
   │
   ├──▶ [4] repository/     -> Spring Data JPA executes SQL/JPQL against MySQL
   │         │
   │         ▼
   │    [5] entity/         -> Hibernate maps rows <-> Java Entity objects
   │
   ├──▶ [6] mapper/         -> Converts Entity objects into clean Response DTOs (never exposes raw Entities)
   │
   └──▶ [7] exception/      -> If any rule fails, throws custom exception -> GlobalExceptionHandler returns JSON error
```

#### What Each Backend Package Does:
- **`config/CorsConfig.java`**: Allows the separated frontend (`http://localhost:5500` or any configured origin) to call `http://localhost:8080/api/**` without browser CORS blocks.
- **`security/SecurityConfig.java`**: Configures Spring Security in stateless mode (`SessionCreationPolicy.STATELESS`), enables CORS, disables CSRF for REST APIs, and permits `/api/**` (ready to add JWT/Basic auth later).
- **`entity/`**: Java classes annotated with `@Entity` and `@Table`. Uses `FetchType.LAZY` for relationships, `@PrePersist`/`@PreUpdate` for timestamps, and `BigDecimal` for money.
- **`repository/`**: Interfaces extending `JpaRepository<Entity, Long>`. Includes optimized `JOIN FETCH` JPQL queries to avoid N+1 query problems and aggregate queries (`SUM`, `COUNT`) for dashboard/reports.
- **`dto/`**: Java 17 `record` classes separating external API contracts from internal DB entities. Request DTOs carry Jakarta Validation annotations (`@NotBlank`, `@NotNull`, `@Min`, `@DecimalMin`, `@Email`).
- **`mapper/InventoryMapper.java`**: Centralizes Entity-to-DTO conversions and calculates derived fields like `stockValue = purchasePrice * quantity` and `retailValue = sellingPrice * quantity`.
- **`service/` & `service/impl/`**: Contains all business logic:
  - `CategoryServiceImpl`: Enforces unique category names and blocks deleting categories with products.
  - `ProductServiceImpl`: Enforces unique uppercase SKUs, logs an opening `STOCK_IN` transaction when a new product is created with `quantity > 0`, and blocks deleting products with stock/PO history.
  - `StockServiceImpl`: Runs `@Transactional` Stock In/Out, checks `request.quantity() > product.getQuantity()` to throw `InsufficientStockException` (preventing negative stock), updates product quantity, and writes a `StockTransaction` record.
  - `SupplierServiceImpl`: Manages suppliers and blocks deleting suppliers linked to purchase orders.
  - `ProcurementServiceImpl`: Generates unique `PO-YYYYMMDD-XXXX` numbers if omitted, calculates line totals and order total using `BigDecimal`, and enforces valid status transitions (`PENDING -> RECEIVED` or `PENDING -> CANCELLED`).
  - `DashboardServiceImpl` & `ReportServiceImpl`: Aggregate real-time KPIs, low-stock alerts, category breakdowns, and financial valuations.
- **`exception/`**:
  - `ResourceNotFoundException` -> HTTP `404 Not Found`
  - `DuplicateResourceException` -> HTTP `409 Conflict`
  - `BadRequestException` & `InsufficientStockException` -> HTTP `400 Bad Request`
  - `MethodArgumentNotValidException` -> HTTP `400 Bad Request` with per-field `validationErrors` map
  - `GlobalExceptionHandler` (`@RestControllerAdvice`) wraps all errors into a consistent `ApiErrorResponse` JSON format.
- **`controller/`**: Thin REST controllers mapping URLs to services and returning proper HTTP status codes (`200 OK`, `201 Created`, `204 No Content`).

### C. Frontend Architecture (`frontend/`)

The frontend has **zero frameworks and zero build steps** — just clean HTML5, CSS3, and modular Vanilla JavaScript:

- **`css/styles.css`**: Uses CSS variables (`:root`) for theme colors, fixed sidebar layout, sticky topbar, responsive grids, data tables, modals, segmented toggles, badges, toast notifications, and `@media print` rules.
- **`js/api.js`**: Single source of truth for `API_BASE_URL` (`http://localhost:8080/api`). Every API call goes through `apiRequest()`, which handles JSON parsing, `204 No Content`, network errors, and backend `ApiErrorResponse` extraction.
- **`js/utils.js`**: Reusable helpers:
  - `Utils.formatCurrency()` -> Formats monetary values in **BDT (`৳1,250.00`)**
  - `Utils.escapeHtml()` -> Prevents XSS when rendering user data into tables
  - `Utils.toast()` -> Floating success/error/warning notifications
  - `Utils.confirm()` -> Promise-based confirmation modal dialog
  - `Utils.exportCsv()` -> Client-side CSV file generation & download
- **`js/layout.js`**: Automatically injects the fixed sidebar into `<div id="sidebarMount">`, highlights the active page using `document.body.dataset.page`, handles mobile drawer toggling, and pings `/api/categories` to display the live `API Connected` / `API Offline` indicator.
- **Page Controllers (`dashboard.js`, `products.js`, `categories.js`, `stock.js`, `procurement.js`, `reports.js`)**: Each HTML page loads `api.js` -> `utils.js` -> `layout.js` -> its own page script. No mock data is used anywhere; every view renders live data from MySQL via Spring Boot.

---

## 5. Step-by-Step End-to-End Workflows

### Workflow 1: Loading the Dashboard (`index.html`)
1. Browser opens `index.html` -> `dashboard.js` runs on `DOMContentLoaded`.
2. Calls `API.getDashboard()` -> `GET http://localhost:8080/api/dashboard`.
3. `DashboardController` -> `DashboardServiceImpl.getDashboardSummary()`.
4. Service loads products, categories, recent 8 stock transactions, and pending PO count; computes total stock, low-stock list, cost value, retail value, and category breakdown.
5. Returns `DashboardResponse` JSON -> `dashboard.js` populates the 5 KPI cards, category progress bars, low-stock alerts table, and recent activity feed.

### Workflow 2: Stock Out (Sale) with Negative Stock Prevention (`stock.html`)
1. User selects **Stock Out (Sale)**, picks a product, enters quantity `50`, and submits.
2. `stock.js` sends `POST /api/stock/out` with `{ productId, quantity, unitPrice, referenceNumber, notes }`.
3. `StockController` validates `@Valid StockTransactionRequest` (quantity >= 1).
4. `StockServiceImpl.stockOut()` starts a database transaction (`@Transactional`):
   - Fetches `Product`.
   - Checks: `if (request.quantity() > product.getQuantity())` -> throws `InsufficientStockException`.
   - `GlobalExceptionHandler` catches it and returns `400 Bad Request` with `"Insufficient stock for '...'. Available: X, Requested: 50"`.
   - `api.js` throws that message -> `stock.js` displays an error toast and stock remains untouched.
   - If sufficient stock exists: subtracts quantity, saves `Product`, inserts `StockTransaction` (`STOCK_OUT`), commits transaction, and returns `201 Created`.

### Workflow 3: Procurement Order -> Automatic Inventory Update (`procurement.html`)
1. User clicks **+ Create Purchase Order**, selects a supplier, adds multiple product line items, and submits.
2. `POST /api/procurements` creates a `PurchaseOrder` with status `PENDING` (inventory is **not** changed yet).
3. Later, when goods arrive at the warehouse, user clicks **Receive** and confirms the dialog.
4. `procurement.js` sends `PATCH /api/procurements/{id}/status` with `{ "status": "RECEIVED" }`.
5. `ProcurementServiceImpl.updateStatus()` executes inside `@Transactional`:
   - Verifies current status is `PENDING` (prevents double-receiving).
   - Sets status = `RECEIVED` and `receivedDate = now`.
   - Loops through every `PurchaseOrderItem`:
     - Adds `item.getQuantity()` to `product.quantity` and saves `Product`.
     - Creates a `StockTransaction` (`STOCK_IN`) referencing the PO number and supplier name.
   - Commits all changes atomically (if any step fails, the entire transaction rolls back).

### Workflow 4: Reports & CSV Export (`reports.html`)
1. `reports.js` loads valuation KPIs via `GET /api/reports/inventory-value` and switches between 4 report endpoints (`/product-stock`, `/low-stock`, `/purchase-history`, `/stock-movement`).
2. Clicking **Export CSV** converts the active report's cached JSON array into a downloadable `.csv` file via `Utils.exportCsv()`.

---

## 6. REST API Quick Reference

| Module | Endpoints |
|---|---|
| **Dashboard** | `GET /api/dashboard` |
| **Categories** | `GET /api/categories`, `GET /api/categories/{id}`, `GET /api/categories/{id}/products`, `POST /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}` |
| **Products** | `GET /api/products?keyword=&categoryId=&lowStock=`, `GET /api/products/{id}`, `GET /api/products/low-stock`, `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}` |
| **Stock** | `POST /api/stock/in`, `POST /api/stock/out`, `GET /api/stock/transactions?productId=&type=`, `GET /api/stock/recent?limit=` |
| **Suppliers** | `GET /api/suppliers`, `GET /api/suppliers/{id}`, `POST /api/suppliers`, `PUT /api/suppliers/{id}`, `DELETE /api/suppliers/{id}` |
| **Procurement** | `GET /api/procurements?status=`, `GET /api/procurements/{id}`, `POST /api/procurements`, `PATCH /api/procurements/{id}/status`, `DELETE /api/procurements/{id}` |
| **Reports** | `GET /api/reports/inventory-value`, `GET /api/reports/product-stock`, `GET /api/reports/low-stock`, `GET /api/reports/purchase-history`, `GET /api/reports/stock-movement` |

---

## 7. How to Run Locally

1. **MySQL:** Import `database/schema.sql` then `database/sample-data.sql` into MySQL 8.0 (`inventory_db`).
2. **Backend:**
   ```powershell
   cd backend
   $env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.18.8-hotspot"
   .\mvnw.cmd spring-boot:run
   ```
3. **Frontend:** Serve `frontend/` on port `5500` (e.g., VS Code Live Server, Python, or Node) and open `http://localhost:5500/index.html`.
4. **Tests:** Run `.\mvnw.cmd test` inside `backend/` (uses H2 in-memory DB via `application-test.properties`).

