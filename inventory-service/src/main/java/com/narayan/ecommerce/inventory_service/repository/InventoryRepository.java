package com.narayan.ecommerce.inventory_service.repository;

import com.narayan.ecommerce.inventory_service.model.InventoryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {

    Optional<InventoryItem> findByProductId(String productId);

    // Atomic: succeeds (returns 1) only if enough stock is available at this very instant
    @Modifying
    @Query("update InventoryItem i set i.availableQuantity = i.availableQuantity - :qty " +
           "where i.productId = :productId and i.availableQuantity >= :qty")
    int decrementIfAvailable(@Param("productId") String productId, @Param("qty") int qty);

    @Modifying
    @Query("update InventoryItem i set i.availableQuantity = i.availableQuantity + :qty " +
           "where i.productId = :productId")
    int increment(@Param("productId") String productId, @Param("qty") int qty);
}