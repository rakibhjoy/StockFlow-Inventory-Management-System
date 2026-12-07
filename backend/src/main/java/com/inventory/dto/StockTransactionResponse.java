package com.inventory.dto;

import com.inventory.entity.StockTransactionType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record StockTransactionResponse(
    Long id,
    Long productId,
    String productName,
    String productSku,
    String categoryName,
    StockTransactionType type,
    Integer quantity,
    Integer previousQuantity,
    Integer newQuantity,
    BigDecimal unitPrice,
    String referenceNumber,
    String notes,
    LocalDateTime transactionDate
) {}

