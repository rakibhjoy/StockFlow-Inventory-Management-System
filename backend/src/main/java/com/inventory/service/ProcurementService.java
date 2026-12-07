package com.inventory.service;

import com.inventory.dto.PurchaseOrderRequest;
import com.inventory.dto.PurchaseOrderResponse;
import com.inventory.entity.ProcurementStatus;

import java.util.List;

public interface ProcurementService {
    List<PurchaseOrderResponse> getAllPurchaseOrders(ProcurementStatus status);
    PurchaseOrderResponse getPurchaseOrderById(Long id);
    PurchaseOrderResponse createPurchaseOrder(PurchaseOrderRequest request);
    PurchaseOrderResponse updateStatus(Long id, ProcurementStatus newStatus);
    void deletePurchaseOrder(Long id);
}

