package com.inventory.service.impl;

import com.inventory.dto.ProductRequest;
import com.inventory.dto.ProductResponse;
import com.inventory.entity.Category;
import com.inventory.entity.Product;
import com.inventory.entity.StockTransaction;
import com.inventory.entity.StockTransactionType;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseOrderItemRepository;
import com.inventory.repository.StockTransactionRepository;
import com.inventory.service.ProductService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final PurchaseOrderItemRepository purchaseOrderItemRepository;
    private final InventoryMapper mapper;

    public ProductServiceImpl(
        ProductRepository productRepository,
        CategoryRepository categoryRepository,
        StockTransactionRepository stockTransactionRepository,
        PurchaseOrderItemRepository purchaseOrderItemRepository,
        InventoryMapper mapper
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.purchaseOrderItemRepository = purchaseOrderItemRepository;
        this.mapper = mapper;
    }

    @Override
    public List<ProductResponse> getAllProducts(String keyword, Long categoryId, boolean lowStockOnly) {
        String normalizedKeyword = (keyword != null && !keyword.trim().isEmpty()) ? keyword.trim() : null;
        return productRepository.searchProducts(normalizedKeyword, categoryId, lowStockOnly).stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Override
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        return mapper.toProductResponse(product);
    }

    @Override
    public List<ProductResponse> getLowStockProducts() {
        return productRepository.findLowStockProducts().stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Override
    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        String normalizedSku = request.sku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCase(normalizedSku)) {
            throw new DuplicateResourceException("Product with SKU '" + normalizedSku + "' already exists.");
        }

        Category category = categoryRepository.findById(request.categoryId())
            .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.categoryId()));

        Product product = new Product();
        product.setName(request.name().trim());
        product.setSku(normalizedSku);
        product.setDescription(request.description() != null ? request.description().trim() : null);
        product.setCategory(category);
        product.setPurchasePrice(request.purchasePrice());
        product.setSellingPrice(request.sellingPrice());
        product.setQuantity(request.quantity());
        product.setReorderLevel(request.reorderLevel() != null ? request.reorderLevel() : 10);

        Product saved = productRepository.save(product);

        // Log initial opening stock if quantity > 0
        if (saved.getQuantity() > 0) {
            StockTransaction openingTx = new StockTransaction();
            openingTx.setProduct(saved);
            openingTx.setType(StockTransactionType.STOCK_IN);
            openingTx.setQuantity(saved.getQuantity());
            openingTx.setPreviousQuantity(0);
            openingTx.setNewQuantity(saved.getQuantity());
            openingTx.setUnitPrice(saved.getPurchasePrice());
            openingTx.setReferenceNumber("INIT-" + saved.getSku());
            openingTx.setNotes("Initial opening stock");
            openingTx.setTransactionDate(LocalDateTime.now());
            stockTransactionRepository.save(openingTx);
        }

        return mapper.toProductResponse(saved);
    }

    @Override
    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findByIdWithCategory(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        String normalizedSku = request.sku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCaseAndIdNot(normalizedSku, id)) {
            throw new DuplicateResourceException("Product with SKU '" + normalizedSku + "' already exists.");
        }

        Category category = categoryRepository.findById(request.categoryId())
            .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.categoryId()));

        product.setName(request.name().trim());
        product.setSku(normalizedSku);
        product.setDescription(request.description() != null ? request.description().trim() : null);
        product.setCategory(category);
        product.setPurchasePrice(request.purchasePrice());
        product.setSellingPrice(request.sellingPrice());
        product.setQuantity(request.quantity());
        product.setReorderLevel(request.reorderLevel() != null ? request.reorderLevel() : 10);

        Product saved = productRepository.save(product);
        return mapper.toProductResponse(saved);
    }

    @Override
    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        if (stockTransactionRepository.existsByProductId(id) || purchaseOrderItemRepository.existsByProductId(id)) {
            throw new BadRequestException(
                "Cannot delete product '" + product.getName() + "' because it has stock or procurement history."
            );
        }

        productRepository.delete(product);
    }
}

