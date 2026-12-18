package com.narayan.ecommerce.user_service.dto;

import com.narayan.ecommerce.user_service.model.Role;

public record UserResponse(Long id, String name, String email, Role role) {}