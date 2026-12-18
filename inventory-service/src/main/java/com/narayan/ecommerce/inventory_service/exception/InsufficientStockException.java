package com.narayan.ecommerce.inventory_service.exception;

public class InsufficientStockException extends RuntimeException {
    public InsufficientStockException(String productId) {
        super("Insufficient stock (or unknown product): " + productId);
    }
}