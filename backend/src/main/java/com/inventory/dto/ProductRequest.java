package com.inventory.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(
    @NotBlank(message = "Product name is required")
    @Size(max = 150, message = "Product name must not exceed 150 characters")
    String name,

    @NotBlank(message = "SKU is required")
    @Size(max = 60, message = "SKU must not exceed 60 characters")
    String sku,

    @Size(max = 500, message = "Description must not exceed 500 characters")
    String description,

    @NotNull(message = "Category is required")
    Long categoryId,

    @NotNull(message = "Purchase price is required")
    @DecimalMin(value = "0.00", inclusive = true, message = "Purchase price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid purchase price format")
    BigDecimal purchasePrice,

    @NotNull(message = "Selling price is required")
    @DecimalMin(value = "0.00", inclusive = true, message = "Selling price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid selling price format")
    BigDecimal sellingPrice,

    @NotNull(message = "Quantity is required")
    @Min(value = 0, message = "Quantity cannot be negative")
    Integer quantity,

    @Min(value = 0, message = "Reorder level cannot be negative")
    Integer reorderLevel
) {}

