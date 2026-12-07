package com.inventory.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
    long totalProducts,
    long totalStockQuantity,
    long totalCategories,
    long lowStockCount,
    BigDecimal totalInventoryValue,
    BigDecimal totalRetailValue,
    long pendingOrdersCount,
    List<ProductResponse> lowStockProducts,
    List<StockTransactionResponse> recentActivities,
    List<CategoryOverviewItem> categoryOverview
) {}

