package com.narayan.ecommerce.inventory_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ReserveRequest(
        @NotBlank String orderId,
        @NotEmpty List<@Valid ReserveItem> items
) {}