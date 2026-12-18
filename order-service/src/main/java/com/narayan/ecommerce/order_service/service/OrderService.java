package com.narayan.ecommerce.order_service.service;

import com.narayan.ecommerce.order_service.client.InventoryClient;
import com.narayan.ecommerce.order_service.client.ProductClient;
import com.narayan.ecommerce.order_service.client.ProductInfo;
import com.narayan.ecommerce.order_service.dto.CreateOrderRequest;
import com.narayan.ecommerce.order_service.dto.OrderResponse;
import com.narayan.ecommerce.order_service.exception.*;
import com.narayan.ecommerce.order_service.model.Order;
import com.narayan.ecommerce.order_service.model.OrderItem;
import com.narayan.ecommerce.order_service.model.OrderStatus;
import com.narayan.ecommerce.order_service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

// Deliberately NOT @Transactional: we never hold a DB transaction open during HTTP calls.
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductClient productClient;
    private final InventoryClient inventoryClient;

    public OrderResponse placeOrder(Long userId, CreateOrderRequest request) {
        // 1. Merge duplicate products into one quantity each
        Map<String, Integer> quantities = new LinkedHashMap<>();
        request.items().forEach(i -> quantities.merge(i.productId(), i.quantity(), Integer::sum));

        // 2. Names and prices come from product-service, never from the client
        List<OrderItem> items = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<String, Integer> entry : quantities.entrySet()) {
            ProductInfo product = productClient.getProduct(entry.getKey());
            items.add(OrderItem.builder()
                    .productId(product.id())
                    .productName(product.name())
                    .unitPrice(product.price())
                    .quantity(entry.getValue())
                    .build());
            total = total.add(product.price().multiply(BigDecimal.valueOf(entry.getValue())));
        }

        // 3. Save as PENDING
        Order order = orderRepository.save(Order.builder()
                .userId(userId)
                .status(OrderStatus.PENDING)
                .totalAmount(total)
                .items(items)
                .build());
        String orderId = order.getId().toString();

        // 4. Reserve stock
        try {
            inventoryClient.reserve(orderId, quantities);
        } catch (InsufficientStockException ex) {
            order.setStatus(OrderStatus.REJECTED);
            order.setFailureReason(ex.getMessage());
            orderRepository.save(order);
            throw new OrderRejectedException(orderId, ex.getMessage());
        } catch (ServiceUnavailableException ex) {
            // We can't know if the reservation went through before the failure, so try to undo it
            order.setStatus(OrderStatus.REJECTED);
            order.setFailureReason(ex.getMessage());
            orderRepository.save(order);
            try {
                inventoryClient.release(orderId);
            } catch (RuntimeException ignored) {
                log.warn("Could not release reservation for order {} after inventory failure", orderId);
            }
            throw ex;
        }

        // 5. Confirm; if that fails, give the stock back
        try {
            order.setStatus(OrderStatus.CONFIRMED);
            return OrderResponse.from(orderRepository.save(order));
        } catch (RuntimeException ex) {
            log.error("Failed to confirm order {}; releasing stock", orderId, ex);
            inventoryClient.release(orderId);
            throw ex;
        }
    }

    public List<OrderResponse> myOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(OrderResponse::from)
                .toList();
    }

    public OrderResponse get(String id, Long userId, String role) {
        return OrderResponse.from(findVisible(id, userId, role));
    }

    public OrderResponse cancel(String id, Long userId, String role) {
        Order order = findVisible(id, userId, role);
        if (order.getStatus() != OrderStatus.CONFIRMED) {
            throw new InvalidOrderStateException(
                    "Only CONFIRMED orders can be cancelled (current status: " + order.getStatus() + ")");
        }
        // Release is idempotent in inventory-service, so a double cancel can't restock twice
        inventoryClient.release(order.getId().toString());
        order.setStatus(OrderStatus.CANCELLED);
        return OrderResponse.from(orderRepository.save(order));
    }

    // Owners see their own orders; ADMIN sees all. Others get 404 so existence isn't leaked.
    private Order findVisible(String id, Long userId, String role) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new OrderNotFoundException(id);
        }
        Order order = orderRepository.findById(uuid).orElseThrow(() -> new OrderNotFoundException(id));
        if (!"ADMIN".equals(role) && !order.getUserId().equals(userId)) {
            throw new OrderNotFoundException(id);
        }
        return order;
    }
}