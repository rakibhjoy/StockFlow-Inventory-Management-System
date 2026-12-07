package com.inventory.controller;

import com.inventory.dto.ProcurementStatusUpdateRequest;
import com.inventory.dto.PurchaseOrderRequest;
import com.inventory.dto.PurchaseOrderResponse;
import com.inventory.entity.ProcurementStatus;
import com.inventory.service.ProcurementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/procurements")
public class ProcurementController {

    private final ProcurementService procurementService;

    public ProcurementController(ProcurementService procurementService) {
        this.procurementService = procurementService;
    }

    @GetMapping
    public ResponseEntity<List<PurchaseOrderResponse>> getAllPurchaseOrders(
        @RequestParam(required = false) ProcurementStatus status
    ) {
        return ResponseEntity.ok(procurementService.getAllPurchaseOrders(status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseOrderResponse> getPurchaseOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(procurementService.getPurchaseOrderById(id));
    }

    @PostMapping
    public ResponseEntity<PurchaseOrderResponse> createPurchaseOrder(
        @Valid @RequestBody PurchaseOrderRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(procurementService.createPurchaseOrder(request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PurchaseOrderResponse> updateStatus(
        @PathVariable Long id,
        @Valid @RequestBody ProcurementStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(procurementService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePurchaseOrder(@PathVariable Long id) {
        procurementService.deletePurchaseOrder(id);
        return ResponseEntity.noContent().build();
    }
}

