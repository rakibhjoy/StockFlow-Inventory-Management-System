package com.inventory.dto;

import com.inventory.entity.ProcurementStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PurchaseOrderResponse(
    Long id,
    String orderNumber,
    Long supplierId,
    String supplierName,
    String supplierEmail,
    String supplierPhone,
    ProcurementStatus status,
    BigDecimal totalAmount,
    int totalItems,
    int totalUnits,
    LocalDateTime orderDate,
    LocalDateTime receivedDate,
    String notes,
    List<PurchaseOrderItemResponse> items
) {}

