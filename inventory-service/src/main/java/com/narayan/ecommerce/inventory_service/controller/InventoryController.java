package com.narayan.ecommerce.inventory_service.controller;

import com.narayan.ecommerce.inventory_service.dto.StockRequest;
import com.narayan.ecommerce.inventory_service.dto.StockResponse;
import com.narayan.ecommerce.inventory_service.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService service;

    @GetMapping("/{productId}")
    public StockResponse get(@PathVariable String productId) {
        return service.getStock(productId);
    }

    @PutMapping("/{productId}")
    public StockResponse set(@PathVariable String productId, @Valid @RequestBody StockRequest request) {
        return service.setStock(productId, request.quantity());
    }
}