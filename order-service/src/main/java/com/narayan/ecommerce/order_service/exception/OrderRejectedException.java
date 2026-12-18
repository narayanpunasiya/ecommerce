package com.narayan.ecommerce.order_service.exception;

public class OrderRejectedException extends RuntimeException {
    private final String orderId;

    public OrderRejectedException(String orderId, String message) {
        super(message);
        this.orderId = orderId;
    }

    public String getOrderId() {
        return orderId;
    }
}