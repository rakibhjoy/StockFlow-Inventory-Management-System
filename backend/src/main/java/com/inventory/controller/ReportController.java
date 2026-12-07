package com.inventory.controller;

import com.inventory.dto.*;
import com.inventory.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/inventory-value")
    public ResponseEntity<InventoryValueReportResponse> getInventoryValueReport() {
        return ResponseEntity.ok(reportService.getInventoryValueReport());
    }

    @GetMapping("/product-stock")
    public ResponseEntity<List<ProductResponse>> getProductStockReport() {
        return ResponseEntity.ok(reportService.getProductStockReport());
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<ProductResponse>> getLowStockReport() {
        return ResponseEntity.ok(reportService.getLowStockReport());
    }

    @GetMapping("/purchase-history")
    public ResponseEntity<List<PurchaseOrderResponse>> getPurchaseHistoryReport() {
        return ResponseEntity.ok(reportService.getPurchaseHistoryReport());
    }

    @GetMapping("/stock-movement")
    public ResponseEntity<List<StockTransactionResponse>> getStockMovementReport() {
        return ResponseEntity.ok(reportService.getStockMovementReport());
    }
}

