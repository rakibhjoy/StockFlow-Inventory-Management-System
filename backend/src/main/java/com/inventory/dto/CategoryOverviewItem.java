package com.inventory.dto;

import java.math.BigDecimal;

public record CategoryOverviewItem(
    Long categoryId,
    String categoryName,
    long productCount,
    long totalStock,
    BigDecimal inventoryValue
) {}

