package com.narayan.ecommerce.product_service.dto;

import com.narayan.ecommerce.product_service.model.Product;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(
        String id,
        String name,
        String description,
        BigDecimal price,
        String category,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProductResponse from(Product p) {
        return new ProductResponse(p.getId(), p.getName(), p.getDescription(),
                p.getPrice(), p.getCategory(), p.getCreatedAt(), p.getUpdatedAt());
    }
}