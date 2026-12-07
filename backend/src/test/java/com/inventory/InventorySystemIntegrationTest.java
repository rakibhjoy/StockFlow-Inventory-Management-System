package com.inventory;

import com.inventory.dto.*;
import com.inventory.entity.ProcurementStatus;
import com.inventory.entity.StockTransactionType;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.InsufficientStockException;
import com.inventory.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class InventorySystemIntegrationTest {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private ProductService productService;

    @Autowired
    private StockService stockService;

    @Autowired
    private SupplierService supplierService;

    @Autowired
    private ProcurementService procurementService;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private ReportService reportService;

    @Test
    void stockInOutAndNegativeStockPrevention() {
        CategoryResponse cat = categoryService.createCategory(
            new CategoryRequest("Electronics", "Devices and gadgets")
        );

        ProductResponse product = productService.createProduct(new ProductRequest(
            "Wireless Mouse",
            "ELEC-WM-01",
            "Ergonomic wireless mouse",
            cat.id(),
            new BigDecimal("15.50"),
            new BigDecimal("29.99"),
            20,
            5
        ));

        assertEquals(20, product.quantity());
        assertEquals(new BigDecimal("310.00"), product.stockValue());

        StockTransactionResponse inTx = stockService.stockIn(new StockTransactionRequest(
            product.id(), 10, new BigDecimal("15.50"), "RESTK-01", "Restock"
        ));
        assertEquals(30, inTx.newQuantity());
        assertEquals(StockTransactionType.STOCK_IN, inTx.type());

        StockTransactionResponse outTx = stockService.stockOut(new StockTransactionRequest(
            product.id(), 26, new BigDecimal("29.99"), "SALE-01", "Bulk sale"
        ));
        assertEquals(4, outTx.newQuantity());
        assertEquals(StockTransactionType.STOCK_OUT, outTx.type());

        ProductResponse refreshed = productService.getProductById(product.id());
        assertTrue(refreshed.lowStock());

        // Attempting to stock out more than available must fail
        assertThrows(InsufficientStockException.class, () ->
            stockService.stockOut(new StockTransactionRequest(
                product.id(), 5, new BigDecimal("29.99"), "SALE-02", "Too many"
            ))
        );
    }

    @Test
    void procurementReceiptUpdatesInventoryAutomatically() {
        CategoryResponse cat = categoryService.createCategory(
            new CategoryRequest("Office Supplies", "Stationery and office items")
        );

        ProductResponse product = productService.createProduct(new ProductRequest(
            "A4 Paper Box",
            "OFF-A4-01",
            "5000 sheets box",
            cat.id(),
            new BigDecimal("22.00"),
            new BigDecimal("35.00"),
            5,
            10
        ));

        SupplierResponse supplier = supplierService.createSupplier(new SupplierRequest(
            "Global Office Co.", "Jane Doe", "orders@globaloffice.com", "555-0101", "123 Market St"
        ));

        PurchaseOrderResponse po = procurementService.createPurchaseOrder(new PurchaseOrderRequest(
            supplier.id(),
            "PO-TEST-100",
            "Monthly replenishment",
            List.of(new PurchaseOrderItemRequest(product.id(), 25, new BigDecimal("21.50")))
        ));

        assertEquals(ProcurementStatus.PENDING, po.status());
        assertEquals(new BigDecimal("537.50"), po.totalAmount());
        assertEquals(5, productService.getProductById(product.id()).quantity());

        PurchaseOrderResponse received = procurementService.updateStatus(po.id(), ProcurementStatus.RECEIVED);
        assertEquals(ProcurementStatus.RECEIVED, received.status());
        assertNotNull(received.receivedDate());

        // Inventory should now be 5 + 25 = 30
        ProductResponse updatedProduct = productService.getProductById(product.id());
        assertEquals(30, updatedProduct.quantity());
        assertFalse(updatedProduct.lowStock());

        // Cannot transition a RECEIVED order again
        assertThrows(BadRequestException.class, () ->
            procurementService.updateStatus(po.id(), ProcurementStatus.CANCELLED)
        );

        // Verify dashboard & report calculations
        DashboardResponse dashboard = dashboardService.getDashboardSummary();
        assertTrue(dashboard.totalProducts() >= 1);
        assertTrue(dashboard.totalStockQuantity() >= 30);

        InventoryValueReportResponse valueReport = reportService.getInventoryValueReport();
        assertTrue(valueReport.totalPurchaseValue().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(valueReport.potentialProfit().compareTo(BigDecimal.ZERO) > 0);
    }
}

