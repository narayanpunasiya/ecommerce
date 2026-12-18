package com.narayan.ecommerce.order_service.client;

import com.narayan.ecommerce.order_service.exception.InsufficientStockException;
import com.narayan.ecommerce.order_service.exception.ServiceUnavailableException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;

@Component
public class InventoryClient {

    private record ReserveItem(String productId, int quantity) {}
    private record ReserveRequest(String orderId, List<ReserveItem> items) {}

    private final RestClient client;

    public InventoryClient(RestClient.Builder builder) {
        this.client = builder.baseUrl("http://inventory-service").build();
    }

    public void reserve(String orderId, Map<String, Integer> quantities) {
        List<ReserveItem> items = quantities.entrySet().stream()
                .map(e -> new ReserveItem(e.getKey(), e.getValue()))
                .toList();
        try {
            client.post()
                    .uri("/internal/inventory/reserve")
                    .body(new ReserveRequest(orderId, items))
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.Conflict e) {
            throw new InsufficientStockException("Insufficient stock for one or more items");
        } catch (RestClientException | IllegalStateException e) {
            throw new ServiceUnavailableException("Inventory service is unavailable");
        }
    }

    public void release(String orderId) {
        try {
            client.post()
                    .uri("/internal/inventory/release/{orderId}", orderId)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException | IllegalStateException e) {
            throw new ServiceUnavailableException("Inventory service is unavailable");
        }
    }
}