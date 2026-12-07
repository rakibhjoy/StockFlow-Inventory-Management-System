package com.inventory.service;

import com.inventory.dto.*;

import java.util.List;

public interface ReportService {
    InventoryValueReportResponse getInventoryValueReport();
    List<ProductResponse> getProductStockReport();
    List<ProductResponse> getLowStockReport();
    List<PurchaseOrderResponse> getPurchaseHistoryReport();
    List<StockTransactionResponse> getStockMovementReport();
}

