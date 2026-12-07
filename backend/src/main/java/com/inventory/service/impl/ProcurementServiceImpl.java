package com.inventory.service.impl;

import com.inventory.dto.PurchaseOrderItemRequest;
import com.inventory.dto.PurchaseOrderRequest;
import com.inventory.dto.PurchaseOrderResponse;
import com.inventory.entity.*;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseOrderRepository;
import com.inventory.repository.StockTransactionRepository;
import com.inventory.repository.SupplierRepository;
import com.inventory.service.ProcurementService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Transactional(readOnly = true)
public class ProcurementServiceImpl implements ProcurementService {

    private static final DateTimeFormatter PO_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final InventoryMapper mapper;

    public ProcurementServiceImpl(
        PurchaseOrderRepository purchaseOrderRepository,
        SupplierRepository supplierRepository,
        ProductRepository productRepository,
        StockTransactionRepository stockTransactionRepository,
        InventoryMapper mapper
    ) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.mapper = mapper;
    }

    @Override
    public List<PurchaseOrderResponse> getAllPurchaseOrders(ProcurementStatus status) {
        List<PurchaseOrder> orders = (status == null)
            ? purchaseOrderRepository.findAllWithDetails()
            : purchaseOrderRepository.findByStatusWithDetails(status);

        return orders.stream()
            .map(mapper::toPurchaseOrderResponse)
            .toList();
    }

    @Override
    public PurchaseOrderResponse getPurchaseOrderById(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
            .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        return mapper.toPurchaseOrderResponse(po);
    }

    @Override
    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(PurchaseOrderRequest request) {
        Supplier supplier = supplierRepository.findById(request.supplierId())
            .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + request.supplierId()));

        String orderNumber = (request.orderNumber() != null && !request.orderNumber().trim().isEmpty())
            ? request.orderNumber().trim().toUpperCase()
            : generateOrderNumber();

        if (purchaseOrderRepository.existsByOrderNumberIgnoreCase(orderNumber)) {
            throw new DuplicateResourceException("Purchase order number '" + orderNumber + "' already exists.");
        }

        PurchaseOrder po = new PurchaseOrder();
        po.setOrderNumber(orderNumber);
        po.setSupplier(supplier);
        po.setStatus(ProcurementStatus.PENDING);
        po.setOrderDate(LocalDateTime.now());
        po.setNotes(request.notes() != null ? request.notes().trim() : null);

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (PurchaseOrderItemRequest itemReq : request.items()) {
            Product product = productRepository.findByIdWithCategory(itemReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + itemReq.productId()));

            BigDecimal lineTotal = itemReq.unitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
            totalAmount = totalAmount.add(lineTotal);

            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setProduct(product);
            item.setQuantity(itemReq.quantity());
            item.setUnitPrice(itemReq.unitPrice());
            item.setLineTotal(lineTotal);
            po.addItem(item);
        }

        po.setTotalAmount(totalAmount);
        PurchaseOrder saved = purchaseOrderRepository.save(po);
        return mapper.toPurchaseOrderResponse(saved);
    }

    @Override
    @Transactional
    public PurchaseOrderResponse updateStatus(Long id, ProcurementStatus newStatus) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
            .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));

        if (po.getStatus() == newStatus) {
            return mapper.toPurchaseOrderResponse(po);
        }

        if (po.getStatus() != ProcurementStatus.PENDING) {
            throw new BadRequestException(
                "Cannot change status of purchase order '" + po.getOrderNumber()
                    + "' because it is already " + po.getStatus() + "."
            );
        }

        po.setStatus(newStatus);

        if (newStatus == ProcurementStatus.RECEIVED) {
            LocalDateTime now = LocalDateTime.now();
            po.setReceivedDate(now);

            for (PurchaseOrderItem item : po.getItems()) {
                Product product = item.getProduct();
                int previousQty = product.getQuantity();
                int newQty = previousQty + item.getQuantity();
                product.setQuantity(newQty);
                productRepository.save(product);

                StockTransaction tx = new StockTransaction();
                tx.setProduct(product);
                tx.setType(StockTransactionType.STOCK_IN);
                tx.setQuantity(item.getQuantity());
                tx.setPreviousQuantity(previousQty);
                tx.setNewQuantity(newQty);
                tx.setUnitPrice(item.getUnitPrice());
                tx.setReferenceNumber(po.getOrderNumber());
                tx.setNotes("Received via Purchase Order " + po.getOrderNumber() + " (" + po.getSupplier().getName() + ")");
                tx.setTransactionDate(now);
                stockTransactionRepository.save(tx);
            }
        }

        PurchaseOrder saved = purchaseOrderRepository.save(po);
        return mapper.toPurchaseOrderResponse(saved);
    }

    @Override
    @Transactional
    public void deletePurchaseOrder(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));

        if (po.getStatus() == ProcurementStatus.RECEIVED) {
            throw new BadRequestException("Cannot delete a received purchase order because inventory has already been updated.");
        }

        purchaseOrderRepository.delete(po);
    }

    private String generateOrderNumber() {
        String datePart = LocalDateTime.now().format(PO_DATE_FMT);
        String candidate;
        do {
            int rand = ThreadLocalRandom.current().nextInt(1000, 9999);
            candidate = "PO-" + datePart + "-" + rand;
        } while (purchaseOrderRepository.existsByOrderNumberIgnoreCase(candidate));
        return candidate;
    }
}

