package com.narayan.ecommerce.order_service.client;

import com.narayan.ecommerce.order_service.exception.ProductNotFoundException;
import com.narayan.ecommerce.order_service.exception.ServiceUnavailableException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class ProductClient {

    private final RestClient client;

    public ProductClient(RestClient.Builder builder) {
        this.client = builder.baseUrl("http://product-service").build();
    }

    public ProductInfo getProduct(String productId) {
        try {
            ProductInfo product = client.get()
                    .uri("/api/products/{id}", productId)
                    .retrieve()
                    .body(ProductInfo.class);
            if (product == null) {
                throw new ProductNotFoundException(productId);
            }
            return product;
        } catch (HttpClientErrorException.NotFound e) {
            throw new ProductNotFoundException(productId);
        } catch (RestClientException | IllegalStateException e) {
            throw new ServiceUnavailableException("Product service is unavailable");
        }
    }
}