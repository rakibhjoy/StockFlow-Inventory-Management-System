-- ==========================================================
-- Inventory Management System - Sample Data for Testing
-- Run schema.sql first before executing this script.
-- ==========================================================

USE inventory_db;

-- Clear existing data in safe foreign-key order
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE purchase_order_items;
TRUNCATE TABLE purchase_orders;
TRUNCATE TABLE stock_transactions;
TRUNCATE TABLE products;
TRUNCATE TABLE suppliers;
TRUNCATE TABLE categories;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Sample Categories
INSERT INTO categories (id, name, description, created_at, updated_at) VALUES
(1, 'Electronics', 'Laptops, monitors, peripherals, and smart devices', NOW(), NOW()),
(2, 'Office Furniture', 'Ergonomic chairs, standing desks, and cabinets', NOW(), NOW()),
(3, 'Stationery & Supplies', 'Paper, notebooks, pens, and everyday office essentials', NOW(), NOW()),
(4, 'Networking & Cables', 'Routers, switches, Ethernet cables, and adapters', NOW(), NOW()),
(5, 'Packaging & Shipping', 'Shipping boxes, bubble wrap, and thermal labels', NOW(), NOW());

-- 2. Sample Products (including low-stock items for dashboard alerts)
INSERT INTO products (id, name, sku, description, category_id, purchase_price, selling_price, quantity, reorder_level, created_at, updated_at) VALUES
(1, 'ProBook 15 Laptop', 'ELEC-LP-101', '15.6-inch business laptop, 16GB RAM, 512GB SSD', 1, 680.00, 949.99, 18, 8, NOW(), NOW()),
(2, 'UltraWide 27" IPS Monitor', 'ELEC-MN-102', 'QHD 27-inch frameless IPS display with USB-C', 1, 215.00, 329.00, 6, 10, NOW(), NOW()),
(3, 'Wireless Mechanical Keyboard', 'ELEC-KB-103', 'Compact 75% tactile wireless mechanical keyboard', 1, 48.50, 89.99, 42, 15, NOW(), NOW()),
(4, 'Precision Wireless Mouse', 'ELEC-MS-104', 'Ergonomic multi-device Bluetooth mouse', 1, 22.00, 44.99, 7, 12, NOW(), NOW()),
(5, 'Ergonomic Mesh Office Chair', 'FURN-CH-201', 'Lumbar support breathable mesh swivel chair', 2, 145.00, 249.00, 14, 5, NOW(), NOW()),
(6, 'Electric Standing Desk 140cm', 'FURN-DK-202', 'Dual-motor height adjustable oak desk', 2, 260.00, 429.00, 4, 6, NOW(), NOW()),
(7, 'Premium A4 Copy Paper (Box)', 'STAT-PP-301', '5 reams (2,500 sheets) 80gsm bright white paper', 3, 24.00, 38.50, 65, 20, NOW(), NOW()),
(8, 'Gel Rollerball Pens (Pack of 24)', 'STAT-PN-302', '0.5mm smooth black ink gel pens', 3, 9.50, 18.00, 8, 15, NOW(), NOW()),
(9, 'Wi-Fi 6 Dual-Band Router', 'NETW-RT-401', 'AX3000 gigabit wireless router', 4, 72.00, 124.99, 25, 10, NOW(), NOW()),
(10, 'Cat6 Patch Cable 5m (10-Pack)', 'NETW-CB-402', 'Shielded gigabit Ethernet patch cables', 4, 18.00, 34.00, 3, 10, NOW(), NOW()),
(11, 'Corrugated Shipping Boxes (50-Pack)', 'PACK-BX-501', 'Medium 30x20x15cm heavy-duty mailing boxes', 5, 32.00, 54.00, 38, 15, NOW(), NOW()),
(12, 'Thermal Shipping Labels (Roll of 1000)', 'PACK-LB-502', '4x6 inch direct thermal self-adhesive labels', 5, 11.25, 21.50, 52, 20, NOW(), NOW());

-- 3. Sample Suppliers
INSERT INTO suppliers (id, name, contact_person, email, phone, address, created_at, updated_at) VALUES
(1, 'Apex Tech Distributors', 'Marcus Chen', 'orders@apextech.example.com', '+1-555-0142', '480 Innovation Way, San Jose, CA', NOW(), NOW()),
(2, 'Nordic Workspace Supply', 'Elena Lindqvist', 'sales@nordicworkspace.example.com', '+1-555-0188', '210 Harbor Blvd, Seattle, WA', NOW(), NOW()),
(3, 'Metro Office & Packaging Co.', 'David Patel', 'procurement@metrooffice.example.com', '+1-555-0195', '95 Commerce Park, Austin, TX', NOW(), NOW());

-- 4. Sample Purchase Orders
INSERT INTO purchase_orders (id, order_number, supplier_id, status, total_amount, order_date, received_date, notes, created_at, updated_at) VALUES
(1, 'PO-20261201-1001', 1, 'RECEIVED', 4510.00, DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), 'Quarterly electronics replenishment', NOW(), NOW()),
(2, 'PO-20261204-1002', 2, 'PENDING', 2080.00, DATE_SUB(NOW(), INTERVAL 2 DAY), NULL, 'Restocking low-inventory standing desks', NOW(), NOW()),
(3, 'PO-20261205-1003', 3, 'PENDING', 688.00, DATE_SUB(NOW(), INTERVAL 1 DAY), NULL, 'Stationery and packaging restock', NOW(), NOW()),
(4, 'PO-20261128-1000', 1, 'CANCELLED', 1075.00, DATE_SUB(NOW(), INTERVAL 9 DAY), NULL, 'Cancelled due to supplier backorder', NOW(), NOW());

-- 5. Sample Purchase Order Items
INSERT INTO purchase_order_items (id, purchase_order_id, product_id, quantity, unit_price, line_total) VALUES
(1, 1, 1, 5, 680.00, 3400.00),
(2, 1, 3, 20, 48.50, 970.00),
(3, 1, 4, 6, 23.33, 140.00),
(4, 2, 6, 8, 260.00, 2080.00),
(5, 3, 8, 30, 9.50, 285.00),
(6, 3, 10, 15, 18.00, 270.00),
(7, 3, 12, 12, 11.08, 133.00),
(8, 4, 2, 5, 215.00, 1075.00);

-- 6. Sample Stock Transactions (Recent Activities)
INSERT INTO stock_transactions (product_id, type, quantity, previous_quantity, new_quantity, unit_price, reference_number, notes, transaction_date) VALUES
(1, 'STOCK_IN', 5, 13, 18, 680.00, 'PO-20261201-1001', 'Received via Purchase Order PO-20261201-1001 (Apex Tech Distributors)', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(3, 'STOCK_IN', 20, 22, 42, 48.50, 'PO-20261201-1001', 'Received via Purchase Order PO-20261201-1001 (Apex Tech Distributors)', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(2, 'STOCK_OUT', 4, 10, 6, 329.00, 'INV-2026-0841', 'Corporate client workstation order', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 'STOCK_OUT', 8, 15, 7, 44.99, 'INV-2026-0845', 'Retail online orders batch', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(7, 'STOCK_IN', 25, 40, 65, 24.00, 'RESTOCK-A4', 'Direct warehouse paper delivery', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(6, 'STOCK_OUT', 3, 7, 4, 429.00, 'INV-2026-0852', 'Studio office setup order', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(10, 'STOCK_OUT', 7, 10, 3, 34.00, 'INV-2026-0859', 'IT infrastructure cabling job', DATE_SUB(NOW(), INTERVAL 12 HOUR)),
(11, 'STOCK_OUT', 12, 50, 38, 54.00, 'INV-2026-0863', 'Fulfillment center dispatch', DATE_SUB(NOW(), INTERVAL 4 HOUR));

