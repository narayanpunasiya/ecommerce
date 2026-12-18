package com.narayan.ecommerce.inventory_service.repository;

import com.narayan.ecommerce.inventory_service.model.Reservation;
import com.narayan.ecommerce.inventory_service.model.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByOrderId(String orderId);

    List<Reservation> findByOrderId(String orderId);

    // Returns 1 only for the single caller that actually flips the status,
    // so a double release can never restock twice
    @Modifying
    @Query("update Reservation r set r.status = :to where r.id = :id and r.status = :from")
    int transition(@Param("id") Long id,
                   @Param("from") ReservationStatus from,
                   @Param("to") ReservationStatus to);
}