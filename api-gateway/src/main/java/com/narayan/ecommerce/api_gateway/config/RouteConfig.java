package com.narayan.ecommerce.api_gateway.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RouteConfig {

    @Bean
    public RouteLocator routes(RouteLocatorBuilder builder) {
        return builder.routes()
                .route("user-service", r -> r
                        .path("/api/auth/**", "/api/users/**")
                        .uri("lb://user-service"))
                .route("product-service", r -> r    
                        .path("/api/products/**")
                        .uri("lb://product-service"))
                .route("inventory-service", r -> r
                        .path("/api/inventory/**")
                        .uri("lb://inventory-service"))
                .route("order-service", r -> r
                        .path("/api/orders/**", "/api/orders")
                        .uri("lb://order-service"))
                .build();
    }
}