package com.narayan.ecommerce.order_service.dto;

import com.narayan.ecommerce.order_service.model.Order;
import com.narayan.ecommerce.order_service.model.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        String id,
        Long userId,
        OrderStatus status,
        BigDecimal totalAmount,
        String failureReason,
        Instant createdAt,
        List<OrderItemResponse> items
) {
    public static OrderResponse from(Order o) {
        List<OrderItemResponse> items = o.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getProductId(),
                        i.getProductName(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()))))
                .toList();
        return new OrderResponse(o.getId().toString(), o.getUserId(), o.getStatus(),
                o.getTotalAmount(), o.getFailureReason(), o.getCreatedAt(), items);
    }
}