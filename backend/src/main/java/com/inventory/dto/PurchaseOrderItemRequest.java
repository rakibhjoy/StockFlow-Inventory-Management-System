package com.inventory.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record PurchaseOrderItemRequest(
    @NotNull(message = "Product is required")
    Long productId,

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    Integer quantity,

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.00", inclusive = true, message = "Unit price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid unit price format")
    BigDecimal unitPrice
) {}

