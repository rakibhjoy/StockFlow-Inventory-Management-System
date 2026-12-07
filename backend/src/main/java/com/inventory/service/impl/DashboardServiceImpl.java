package com.inventory.service.impl;

import com.inventory.dto.CategoryOverviewItem;
import com.inventory.dto.DashboardResponse;
import com.inventory.dto.ProductResponse;
import com.inventory.dto.StockTransactionResponse;
import com.inventory.entity.Category;
import com.inventory.entity.ProcurementStatus;
import com.inventory.entity.Product;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseOrderRepository;
import com.inventory.repository.StockTransactionRepository;
import com.inventory.service.DashboardService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final InventoryMapper mapper;

    public DashboardServiceImpl(
        ProductRepository productRepository,
        CategoryRepository categoryRepository,
        StockTransactionRepository stockTransactionRepository,
        PurchaseOrderRepository purchaseOrderRepository,
        InventoryMapper mapper
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.mapper = mapper;
    }

    @Override
    public DashboardResponse getDashboardSummary() {
        List<Product> allProducts = productRepository.findAllWithCategory();
        List<Category> allCategories = categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));

        long totalProducts = allProducts.size();
        long totalStockQuantity = allProducts.stream().mapToLong(Product::getQuantity).sum();
        long totalCategories = allCategories.size();

        List<ProductResponse> lowStockProducts = allProducts.stream()
            .filter(Product::isLowStock)
            .sorted((a, b) -> Integer.compare(a.getQuantity(), b.getQuantity()))
            .map(mapper::toProductResponse)
            .toList();

        BigDecimal totalInventoryValue = allProducts.stream()
            .map(p -> p.getPurchasePrice().multiply(BigDecimal.valueOf(p.getQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRetailValue = allProducts.stream()
            .map(p -> p.getSellingPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        long pendingOrdersCount = purchaseOrderRepository.countByStatus(ProcurementStatus.PENDING);

        List<StockTransactionResponse> recentActivities = stockTransactionRepository
            .findRecentTransactions(PageRequest.of(0, 8))
            .stream()
            .map(mapper::toStockTransactionResponse)
            .toList();

        Map<Long, List<Product>> productsByCategory = allProducts.stream()
            .collect(Collectors.groupingBy(p -> p.getCategory().getId()));

        List<CategoryOverviewItem> categoryOverview = allCategories.stream()
            .map(cat -> {
                List<Product> catProducts = productsByCategory.getOrDefault(cat.getId(), List.of());
                long stock = catProducts.stream().mapToLong(Product::getQuantity).sum();
                BigDecimal value = catProducts.stream()
                    .map(p -> p.getPurchasePrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                return new CategoryOverviewItem(cat.getId(), cat.getName(), catProducts.size(), stock, value);
            })
            .toList();

        return new DashboardResponse(
            totalProducts,
            totalStockQuantity,
            totalCategories,
            lowStockProducts.size(),
            totalInventoryValue,
            totalRetailValue,
            pendingOrdersCount,
            lowStockProducts,
            recentActivities,
            categoryOverview
        );
    }
}

