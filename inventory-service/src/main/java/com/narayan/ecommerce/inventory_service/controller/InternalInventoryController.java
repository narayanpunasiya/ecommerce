package com.narayan.ecommerce.inventory_service.controller;

import com.narayan.ecommerce.inventory_service.dto.ReservationResponse;
import com.narayan.ecommerce.inventory_service.dto.ReserveRequest;
import com.narayan.ecommerce.inventory_service.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

// Not exposed through the API gateway: called only by other services
@RestController
@RequestMapping("/internal/inventory")
@RequiredArgsConstructor
public class InternalInventoryController {

    private final InventoryService service;

    @PostMapping("/reserve")
    public ReservationResponse reserve(@Valid @RequestBody ReserveRequest request) {
        return service.reserve(request);
    }

    @PostMapping("/release/{orderId}")
    public ReservationResponse release(@PathVariable String orderId) {
        return service.release(orderId);
    }
}