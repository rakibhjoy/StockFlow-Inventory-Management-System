package com.inventory.service.impl;

import com.inventory.dto.StockTransactionRequest;
import com.inventory.dto.StockTransactionResponse;
import com.inventory.entity.Product;
import com.inventory.entity.StockTransaction;
import com.inventory.entity.StockTransactionType;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.InsufficientStockException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.StockTransactionRepository;
import com.inventory.service.StockService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class StockServiceImpl implements StockService {

    private final ProductRepository productRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final InventoryMapper mapper;

    public StockServiceImpl(
        ProductRepository productRepository,
        StockTransactionRepository stockTransactionRepository,
        InventoryMapper mapper
    ) {
        this.productRepository = productRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public StockTransactionResponse stockIn(StockTransactionRequest request) {
        validatePositiveQuantity(request.quantity());

        Product product = productRepository.findByIdWithCategory(request.productId())
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.productId()));

        int previousQty = product.getQuantity();
        int newQty = previousQty + request.quantity();
        product.setQuantity(newQty);
        productRepository.save(product);

        BigDecimal unitPrice = request.unitPrice() != null ? request.unitPrice() : product.getPurchasePrice();

        StockTransaction tx = new StockTransaction();
        tx.setProduct(product);
        tx.setType(StockTransactionType.STOCK_IN);
        tx.setQuantity(request.quantity());
        tx.setPreviousQuantity(previousQty);
        tx.setNewQuantity(newQty);
        tx.setUnitPrice(unitPrice);
        tx.setReferenceNumber(trimToNull(request.referenceNumber()));
        tx.setNotes(trimToNull(request.notes()));
        tx.setTransactionDate(LocalDateTime.now());

        StockTransaction saved = stockTransactionRepository.save(tx);
        return mapper.toStockTransactionResponse(saved);
    }

    @Override
    @Transactional
    public StockTransactionResponse stockOut(StockTransactionRequest request) {
        validatePositiveQuantity(request.quantity());

        Product product = productRepository.findByIdWithCategory(request.productId())
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.productId()));

        int previousQty = product.getQuantity();
        if (request.quantity() > previousQty) {
            throw new InsufficientStockException(
                "Insufficient stock for '" + product.getName() + "'. Available: " + previousQty + ", Requested: " + request.quantity()
            );
        }

        int newQty = previousQty - request.quantity();
        product.setQuantity(newQty);
        productRepository.save(product);

        BigDecimal unitPrice = request.unitPrice() != null ? request.unitPrice() : product.getSellingPrice();

        StockTransaction tx = new StockTransaction();
        tx.setProduct(product);
        tx.setType(StockTransactionType.STOCK_OUT);
        tx.setQuantity(request.quantity());
        tx.setPreviousQuantity(previousQty);
        tx.setNewQuantity(newQty);
        tx.setUnitPrice(unitPrice);
        tx.setReferenceNumber(trimToNull(request.referenceNumber()));
        tx.setNotes(trimToNull(request.notes()));
        tx.setTransactionDate(LocalDateTime.now());

        StockTransaction saved = stockTransactionRepository.save(tx);
        return mapper.toStockTransactionResponse(saved);
    }

    @Override
    public List<StockTransactionResponse> getTransactions(Long productId, StockTransactionType type) {
        return stockTransactionRepository.findFiltered(productId, type).stream()
            .map(mapper::toStockTransactionResponse)
            .toList();
    }

    @Override
    public List<StockTransactionResponse> getRecentTransactions(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        return stockTransactionRepository.findRecentTransactions(PageRequest.of(0, safeLimit)).stream()
            .map(mapper::toStockTransactionResponse)
            .toList();
    }

    private void validatePositiveQuantity(Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new BadRequestException("Stock quantity must be greater than zero.");
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

