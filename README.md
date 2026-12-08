# StockFlow — Inventory Management System

A clean, modern, full-stack **Inventory Management System** built with a separated **HTML5 / CSS3 / Vanilla JavaScript** frontend and a **Java Spring Boot** REST API backend powered by **MySQL** and **Spring Data JPA / Hibernate**.

## Dashboard Preview

![StockFlow Inventory Dashboard](docs/screenshots/dashboard-home.png)

---

## Features

1. **Dashboard (`frontend/index.html`)**
   - Real-time KPI cards: Total Products, Total Stock Quantity, Total Categories, Low Stock Products, and Inventory Cost/Retail Value
   - Category-wise Inventory Overview with visual stock distribution bars
   - Low Stock Alerts table with one-click Restock shortcut
   - Recent Stock Activities feed
2. **Product Management (`frontend/products.html`)**
   - Full CRUD (Add, Edit, Delete, View) with SKU uniqueness validation
   - Purchase price, selling price (`BigDecimal`), stock quantity, and low-stock reorder threshold
   - Real-time search (by name, SKU, or category), category filter, and low-stock filter
3. **Category Management (`frontend/categories.html`)**
   - Add, edit, and delete categories (prevents deleting categories with assigned products)
   - Displays total products and total stock units per category
   - Modal viewer to inspect all products belonging to a category
4. **Stock Management (`frontend/stock.html`)**
   - Transactional **Stock In (Purchase)** and **Stock Out (Sales)** operations
   - Automatic product quantity updates with strict **negative stock prevention**
   - Live stock availability table and filterable transaction audit history
5. **Procurement Management (`frontend/procurement.html`)**
   - Supplier directory management (add, view, delete suppliers)
   - Create multi-item Purchase Orders with auto-generated PO numbers and live total calculation
   - Track status: `PENDING`, `RECEIVED`, `CANCELLED`
   - Marking a PO as `RECEIVED` transactionally increments product stock quantities and records `STOCK_IN` transactions
6. **Reports & Analytics (`frontend/reports.html`)**
   - Total Inventory Value (Cost Value, Retail Value, Estimated Gross Profit)
   - Product Stock Report, Low-Stock Report, Purchase History, and Stock Movement History
   - Built-in **CSV Export** and **Print** support

---

## Project Structure

```text
inventory_springboot/
├── backend/
│   ├── .mvn/wrapper/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/inventory/
│   │   │   │   ├── InventoryApplication.java
│   │   │   │   ├── config/          # CORS configuration
│   │   │   │   ├── controller/      # REST API controllers
│   │   │   │   ├── dto/             # Request & Response DTOs with Bean Validation
│   │   │   │   ├── entity/          # JPA entities & enums
│   │   │   │   ├── exception/       # Custom exceptions & GlobalExceptionHandler
│   │   │   │   ├── mapper/          # Entity-to-DTO mapper
│   │   │   │   ├── repository/      # Spring Data JPA repositories
│   │   │   │   ├── security/        # Stateless REST API SecurityConfig
│   │   │   │   └── service/         # Service interfaces & @Transactional impls
│   │   │   └── resources/
│   │   │       ├── application.properties
│   │   │       └── static/
│   │   └── test/                    # Spring Boot integration tests (H2 test profile)
│   ├── mvnw / mvnw.cmd              # Included Maven Wrapper
│   └── pom.xml
├── database/
│   ├── schema.sql                   # MySQL database & table definitions
│   └── sample-data.sql              # Realistic sample dataset for testing
├── frontend/
│   ├── index.html                   # Dashboard
│   ├── products.html                # Product Management
│   ├── categories.html              # Category Management
│   ├── stock.html                   # Stock In / Out & History
│   ├── procurement.html             # Suppliers & Purchase Orders
│   ├── reports.html                 # Inventory Valuation & Reports
│   ├── assets/logo.svg
│   ├── css/styles.css               # Responsive modern admin UI
│   └── js/                          # Fetch API client, utilities & page scripts
└── README.md
```

---

## Prerequisites

- **Java 17** or higher (`java -version`)
- **MySQL 8.0** or higher
- *(Optional)* Maven 3.9+ — or simply use the included Maven Wrapper (`mvnw.cmd` / `./mvnw`)

---

## Installation & Running Instructions

### 1. Set Up the MySQL Database

Open MySQL Workbench or the MySQL CLI and execute the schema and sample data scripts:

```sql
SOURCE d:/inventory_springboot/database/schema.sql;
SOURCE d:/inventory_springboot/database/sample-data.sql;
```

Or from a terminal:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample-data.sql
```

### 2. Configure Database Credentials

Update `backend/src/main/resources/application.properties` with your MySQL username and password:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/inventory_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

### 3. Run the Spring Boot Backend

From the `backend/` directory:

**Windows (PowerShell / CMD):**
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

**macOS / Linux:**
```bash
cd backend
./mvnw spring-boot:run
```

The REST API will start on **`http://localhost:8080`**.

### 4. Run the Separated Frontend

Serve the `frontend/` directory using any lightweight static server (or open `frontend/index.html` directly in your browser):

**Option A — Python HTTP server:**
```bash
cd frontend
python -m http.server 5500
```
Then open **`http://localhost:5500/index.html`**.

**Option B — VS Code Live Server:**
Right-click `frontend/index.html` and choose **Open with Live Server**.

> The frontend connects to `http://localhost:8080/api` by default (configurable in `frontend/js/api.js`).

---

## REST API Endpoints

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard` | Summary metrics, low-stock alerts, recent activities, and category overview |

### Categories
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/categories` | List all categories with product count and total stock |
| `GET` | `/api/categories/{id}` | Get category by ID |
| `GET` | `/api/categories/{id}/products` | List products in a category |
| `POST` | `/api/categories` | Create a new category |
| `PUT` | `/api/categories/{id}` | Update a category |
| `DELETE` | `/api/categories/{id}` | Delete an empty category |

### Products
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/products` | List/search products (`?keyword=&categoryId=&lowStock=true`) |
| `GET` | `/api/products/{id}` | Get product by ID |
| `GET` | `/api/products/low-stock` | List low-stock products |
| `POST` | `/api/products` | Create a new product |
| `PUT` | `/api/products/{id}` | Update a product |
| `DELETE` | `/api/products/{id}` | Delete a product (if no stock/PO history) |

### Stock Management
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/stock/in` | Record Stock In (increases product quantity) |
| `POST` | `/api/stock/out` | Record Stock Out (decreases quantity; blocks negative stock) |
| `GET` | `/api/stock/transactions` | List stock history (`?productId=&type=STOCK_IN\|STOCK_OUT`) |
| `GET` | `/api/stock/recent` | Get recent stock activities (`?limit=10`) |

### Suppliers & Procurement
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/suppliers` | List all suppliers |
| `POST` | `/api/suppliers` | Create a supplier |
| `PUT` | `/api/suppliers/{id}` | Update a supplier |
| `DELETE` | `/api/suppliers/{id}` | Delete a supplier |
| `GET` | `/api/procurements` | List purchase orders (`?status=PENDING\|RECEIVED\|CANCELLED`) |
| `GET` | `/api/procurements/{id}` | Get purchase order details |
| `POST` | `/api/procurements` | Create a new purchase order (`PENDING`) |
| `PATCH` | `/api/procurements/{id}/status` | Update status (`RECEIVED` automatically updates inventory) |
| `DELETE` | `/api/procurements/{id}` | Delete a pending or cancelled purchase order |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reports/inventory-value` | Total cost value, retail value, profit, and category breakdown |
| `GET` | `/api/reports/product-stock` | Full product stock & valuation report |
| `GET` | `/api/reports/low-stock` | Low-stock products report |
| `GET` | `/api/reports/purchase-history` | Purchase order history report |
| `GET` | `/api/reports/stock-movement` | Complete stock movement history |

---

## Running Backend Tests

Integration tests run against an in-memory H2 database (MySQL compatibility mode) and verify stock calculations, negative stock prevention, and automatic procurement inventory updates:

```powershell
cd backend
.\mvnw.cmd test
```

