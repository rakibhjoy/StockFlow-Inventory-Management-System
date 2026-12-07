package com.inventory.service.impl;

import com.inventory.dto.*;
import com.inventory.entity.Category;
import com.inventory.entity.Product;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseOrderRepository;
import com.inventory.repository.StockTransactionRepository;
import com.inventory.service.ReportService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReportServiceImpl implements ReportService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final InventoryMapper mapper;

    public ReportServiceImpl(
        ProductRepository productRepository,
        CategoryRepository categoryRepository,
        PurchaseOrderRepository purchaseOrderRepository,
        StockTransactionRepository stockTransactionRepository,
        InventoryMapper mapper
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.mapper = mapper;
    }

    @Override
    public InventoryValueReportResponse getInventoryValueReport() {
        List<Product> products = productRepository.findAllWithCategory();
        List<Category> categories = categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));

        long totalUnits = products.stream().mapToLong(Product::getQuantity).sum();
        BigDecimal totalPurchaseValue = products.stream()
            .map(p -> p.getPurchasePrice().multiply(BigDecimal.valueOf(p.getQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalSellingValue = products.stream()
            .map(p -> p.getSellingPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal potentialProfit = totalSellingValue.subtract(totalPurchaseValue);

        Map<Long, List<Product>> byCategory = products.stream()
            .collect(Collectors.groupingBy(p -> p.getCategory().getId()));

        List<CategoryOverviewItem> breakdown = categories.stream()
            .map(cat -> {
                List<Product> catProducts = byCategory.getOrDefault(cat.getId(), List.of());
                long stock = catProducts.stream().mapToLong(Product::getQuantity).sum();
                BigDecimal val = catProducts.stream()
                    .map(p -> p.getPurchasePrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                return new CategoryOverviewItem(cat.getId(), cat.getName(), catProducts.size(), stock, val);
            })
            .toList();

        return new InventoryValueReportResponse(
            products.size(),
            totalUnits,
            totalPurchaseValue,
            totalSellingValue,
            potentialProfit,
            breakdown
        );
    }

    @Override
    public List<ProductResponse> getProductStockReport() {
        return productRepository.findAllWithCategory().stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Override
    public List<ProductResponse> getLowStockReport() {
        return productRepository.findLowStockProducts().stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Override
    public List<PurchaseOrderResponse> getPurchaseHistoryReport() {
        return purchaseOrderRepository.findAllWithDetails().stream()
            .map(mapper::toPurchaseOrderResponse)
            .toList();
    }

    @Override
    public List<StockTransactionResponse> getStockMovementReport() {
        return stockTransactionRepository.findAllWithProduct().stream()
            .map(mapper::toStockTransactionResponse)
            .toList();
    }
}

