package com.inventory.repository;

import com.inventory.entity.ProcurementStatus;
import com.inventory.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query("SELECT DISTINCT po FROM PurchaseOrder po JOIN FETCH po.supplier LEFT JOIN FETCH po.items i LEFT JOIN FETCH i.product ORDER BY po.orderDate DESC, po.id DESC")
    List<PurchaseOrder> findAllWithDetails();

    @Query("SELECT DISTINCT po FROM PurchaseOrder po JOIN FETCH po.supplier LEFT JOIN FETCH po.items i LEFT JOIN FETCH i.product WHERE po.status = :status ORDER BY po.orderDate DESC, po.id DESC")
    List<PurchaseOrder> findByStatusWithDetails(@Param("status") ProcurementStatus status);

    @Query("SELECT DISTINCT po FROM PurchaseOrder po JOIN FETCH po.supplier LEFT JOIN FETCH po.items i LEFT JOIN FETCH i.product WHERE po.id = :id")
    Optional<PurchaseOrder> findByIdWithDetails(@Param("id") Long id);

    boolean existsByOrderNumberIgnoreCase(String orderNumber);

    boolean existsBySupplierId(Long supplierId);

    long countByStatus(ProcurementStatus status);
}
