package com.inventory.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductResponse(
    Long id,
    String name,
    String sku,
    String description,
    Long categoryId,
    String categoryName,
    BigDecimal purchasePrice,
    BigDecimal sellingPrice,
    Integer quantity,
    Integer reorderLevel,
    boolean lowStock,
    BigDecimal stockValue,
    BigDecimal retailValue,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}

