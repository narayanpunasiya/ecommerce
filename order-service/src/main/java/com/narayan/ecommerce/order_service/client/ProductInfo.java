package com.narayan.ecommerce.order_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ProductInfo(String id, String name, BigDecimal price) {}