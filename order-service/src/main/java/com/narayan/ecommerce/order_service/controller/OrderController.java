package com.narayan.ecommerce.order_service.controller;

import com.narayan.ecommerce.order_service.dto.CreateOrderRequest;
import com.narayan.ecommerce.order_service.dto.OrderResponse;
import com.narayan.ecommerce.order_service.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService service;

    // X-User-Id and X-User-Role are set by the gateway from the verified JWT
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@RequestHeader("X-User-Id") Long userId,
                                @Valid @RequestBody CreateOrderRequest request) {
        return service.placeOrder(userId, request);
    }

    @GetMapping
    public List<OrderResponse> mine(@RequestHeader("X-User-Id") Long userId) {
        return service.myOrders(userId);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable String id,
                             @RequestHeader("X-User-Id") Long userId,
                             @RequestHeader("X-User-Role") String role) {
        return service.get(id, userId, role);
    }

    @PostMapping("/{id}/cancel")
    public OrderResponse cancel(@PathVariable String id,
                                @RequestHeader("X-User-Id") Long userId,
                                @RequestHeader("X-User-Role") String role) {
        return service.cancel(id, userId, role);
    }
}