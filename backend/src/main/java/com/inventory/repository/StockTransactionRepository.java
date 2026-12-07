package com.inventory.repository;

import com.inventory.entity.StockTransaction;
import com.inventory.entity.StockTransactionType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockTransactionRepository extends JpaRepository<StockTransaction, Long> {

    @Query("SELECT t FROM StockTransaction t JOIN FETCH t.product p JOIN FETCH p.category ORDER BY t.transactionDate DESC, t.id DESC")
    List<StockTransaction> findAllWithProduct();

    @Query("SELECT t FROM StockTransaction t JOIN FETCH t.product p JOIN FETCH p.category ORDER BY t.transactionDate DESC, t.id DESC")
    List<StockTransaction> findRecentTransactions(Pageable pageable);

    @Query("""
        SELECT t FROM StockTransaction t JOIN FETCH t.product p JOIN FETCH p.category
        WHERE (:productId IS NULL OR p.id = :productId)
          AND (:type IS NULL OR t.type = :type)
        ORDER BY t.transactionDate DESC, t.id DESC
        """)
    List<StockTransaction> findFiltered(
        @Param("productId") Long productId,
        @Param("type") StockTransactionType type
    );

    boolean existsByProductId(Long productId);
}

