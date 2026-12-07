package com.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PurchaseOrderRequest(
    @NotNull(message = "Supplier is required")
    Long supplierId,

    @Size(max = 50, message = "Order number must not exceed 50 characters")
    String orderNumber,

    @Size(max = 500, message = "Notes must not exceed 500 characters")
    String notes,

    @NotEmpty(message = "At least one order item is required")
    @Valid
    List<PurchaseOrderItemRequest> items
) {}

