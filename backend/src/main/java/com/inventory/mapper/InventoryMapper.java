package com.inventory.mapper;

import com.inventory.dto.*;
import com.inventory.entity.*;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class InventoryMapper {

    public CategoryResponse toCategoryResponse(Category category, long productCount, long totalStock) {
        return new CategoryResponse(
            category.getId(),
            category.getName(),
            category.getDescription(),
            productCount,
            totalStock,
            category.getCreatedAt(),
            category.getUpdatedAt()
        );
    }

    public ProductResponse toProductResponse(Product product) {
        BigDecimal qty = BigDecimal.valueOf(product.getQuantity());
        BigDecimal stockValue = product.getPurchasePrice().multiply(qty);
        BigDecimal retailValue = product.getSellingPrice().multiply(qty);

        return new ProductResponse(
            product.getId(),
            product.getName(),
            product.getSku(),
            product.getDescription(),
            product.getCategory().getId(),
            product.getCategory().getName(),
            product.getPurchasePrice(),
            product.getSellingPrice(),
            product.getQuantity(),
            product.getReorderLevel(),
            product.isLowStock(),
            stockValue,
            retailValue,
            product.getCreatedAt(),
            product.getUpdatedAt()
        );
    }

    public StockTransactionResponse toStockTransactionResponse(StockTransaction tx) {
        Product p = tx.getProduct();
        return new StockTransactionResponse(
            tx.getId(),
            p.getId(),
            p.getName(),
            p.getSku(),
            p.getCategory() != null ? p.getCategory().getName() : null,
            tx.getType(),
            tx.getQuantity(),
            tx.getPreviousQuantity(),
            tx.getNewQuantity(),
            tx.getUnitPrice(),
            tx.getReferenceNumber(),
            tx.getNotes(),
            tx.getTransactionDate()
        );
    }

    public SupplierResponse toSupplierResponse(Supplier supplier) {
        return new SupplierResponse(
            supplier.getId(),
            supplier.getName(),
            supplier.getContactPerson(),
            supplier.getEmail(),
            supplier.getPhone(),
            supplier.getAddress(),
            supplier.getCreatedAt()
        );
    }

    public PurchaseOrderItemResponse toPurchaseOrderItemResponse(PurchaseOrderItem item) {
        return new PurchaseOrderItemResponse(
            item.getId(),
            item.getProduct().getId(),
            item.getProduct().getName(),
            item.getProduct().getSku(),
            item.getQuantity(),
            item.getUnitPrice(),
            item.getLineTotal()
        );
    }

    public PurchaseOrderResponse toPurchaseOrderResponse(PurchaseOrder po) {
        List<PurchaseOrderItemResponse> itemResponses = po.getItems().stream()
            .map(this::toPurchaseOrderItemResponse)
            .toList();

        int totalUnits = po.getItems().stream()
            .mapToInt(PurchaseOrderItem::getQuantity)
            .sum();

        Supplier supplier = po.getSupplier();
        return new PurchaseOrderResponse(
            po.getId(),
            po.getOrderNumber(),
            supplier.getId(),
            supplier.getName(),
            supplier.getEmail(),
            supplier.getPhone(),
            po.getStatus(),
            po.getTotalAmount(),
            itemResponses.size(),
            totalUnits,
            po.getOrderDate(),
            po.getReceivedDate(),
            po.getNotes(),
            itemResponses
        );
    }
}

