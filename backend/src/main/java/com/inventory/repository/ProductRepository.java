package com.inventory.repository;

import com.inventory.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("SELECT p FROM Product p JOIN FETCH p.category ORDER BY p.createdAt DESC")
    List<Product> findAllWithCategory();

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.category.id = :categoryId ORDER BY p.name ASC")
    List<Product> findByCategoryIdWithCategory(@Param("categoryId") Long categoryId);

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.quantity <= p.reorderLevel ORDER BY p.quantity ASC, p.name ASC")
    List<Product> findLowStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.quantity <= p.reorderLevel")
    long countLowStockProducts();

    @Query("SELECT COALESCE(SUM(p.quantity), 0) FROM Product p")
    long sumTotalQuantity();

    @Query("SELECT COALESCE(SUM(p.purchasePrice * p.quantity), 0) FROM Product p")
    BigDecimal sumTotalPurchaseValue();

    @Query("SELECT COALESCE(SUM(p.sellingPrice * p.quantity), 0) FROM Product p")
    BigDecimal sumTotalSellingValue();

    long countByCategoryId(Long categoryId);

    @Query("SELECT COALESCE(SUM(p.quantity), 0) FROM Product p WHERE p.category.id = :categoryId")
    long sumQuantityByCategoryId(@Param("categoryId") Long categoryId);

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
        SELECT p FROM Product p JOIN FETCH p.category
        WHERE (:keyword IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(p.category.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:categoryId IS NULL OR p.category.id = :categoryId)
          AND (:lowStockOnly = false OR p.quantity <= p.reorderLevel)
        ORDER BY p.createdAt DESC
        """)
    List<Product> searchProducts(
        @Param("keyword") String keyword,
        @Param("categoryId") Long categoryId,
        @Param("lowStockOnly") boolean lowStockOnly
    );
}

