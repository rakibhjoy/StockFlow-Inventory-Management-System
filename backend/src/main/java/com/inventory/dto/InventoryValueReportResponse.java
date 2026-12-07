package com.inventory.dto;

import java.math.BigDecimal;
import java.util.List;

public record InventoryValueReportResponse(
    long totalProducts,
    long totalUnits,
    BigDecimal totalPurchaseValue,
    BigDecimal totalSellingValue,
    BigDecimal potentialProfit,
    List<CategoryOverviewItem> categoryBreakdown
) {}

