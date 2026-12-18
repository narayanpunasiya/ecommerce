package com.narayan.ecommerce.inventory_service.service;

import com.narayan.ecommerce.inventory_service.dto.*;
import com.narayan.ecommerce.inventory_service.exception.InsufficientStockException;
import com.narayan.ecommerce.inventory_service.exception.NotFoundException;
import com.narayan.ecommerce.inventory_service.model.InventoryItem;
import com.narayan.ecommerce.inventory_service.model.Reservation;
import com.narayan.ecommerce.inventory_service.model.ReservationStatus;
import com.narayan.ecommerce.inventory_service.repository.InventoryRepository;
import com.narayan.ecommerce.inventory_service.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ReservationRepository reservationRepository;

    // ---------- admin stock management ----------

    @Transactional(readOnly = true)
    public StockResponse getStock(String productId) {
        InventoryItem item = inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new NotFoundException("No stock record for product: " + productId));
        return new StockResponse(item.getProductId(), item.getAvailableQuantity());
    }

    @Transactional
    public StockResponse setStock(String productId, int quantity) {
        InventoryItem item = inventoryRepository.findByProductId(productId)
                .orElseGet(() -> InventoryItem.builder().productId(productId).build());
        item.setAvailableQuantity(quantity);
        InventoryItem saved = inventoryRepository.save(item);
        return new StockResponse(saved.getProductId(), saved.getAvailableQuantity());
    }

    // ---------- internal: used by order flow ----------

    @Transactional
    public ReservationResponse reserve(ReserveRequest request) {
        // Idempotent: the same order reserving twice (e.g. a repeated message) changes nothing
        if (reservationRepository.existsByOrderId(request.orderId())) {
            return new ReservationResponse(request.orderId(), "RESERVED");
        }

        // Merge duplicate products and process in a fixed order (by productId)
        // so two orders touching the same products can't deadlock each other
        Map<String, Integer> merged = new TreeMap<>();
        request.items().forEach(i -> merged.merge(i.productId(), i.quantity(), Integer::sum));

        for (Map.Entry<String, Integer> entry : merged.entrySet()) {
            int updated = inventoryRepository.decrementIfAvailable(entry.getKey(), entry.getValue());
            if (updated == 0) {
                // Exception rolls back the whole transaction: all-or-nothing
                throw new InsufficientStockException(entry.getKey());
            }
            reservationRepository.save(Reservation.builder()
                    .orderId(request.orderId())
                    .productId(entry.getKey())
                    .quantity(entry.getValue())
                    .status(ReservationStatus.RESERVED)
                    .build());
        }
        return new ReservationResponse(request.orderId(), "RESERVED");
    }

    @Transactional
    public ReservationResponse release(String orderId) {
        List<Reservation> reservations = reservationRepository.findByOrderId(orderId);
        if (reservations.isEmpty()) {
            throw new NotFoundException("No reservation for order: " + orderId);
        }
        for (Reservation r : reservations) {
            int flipped = reservationRepository.transition(
                    r.getId(), ReservationStatus.RESERVED, ReservationStatus.RELEASED);
            if (flipped == 1) {
                inventoryRepository.increment(r.getProductId(), r.getQuantity());
            }
        }
        return new ReservationResponse(orderId, "RELEASED");
    }
}