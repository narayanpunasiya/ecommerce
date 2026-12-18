package com.narayan.ecommerce.user_service.controller;

import com.narayan.ecommerce.user_service.dto.AuthResponse;
import com.narayan.ecommerce.user_service.dto.LoginRequest;
import com.narayan.ecommerce.user_service.dto.RegisterRequest;
import com.narayan.ecommerce.user_service.dto.UserResponse;
import com.narayan.ecommerce.user_service.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }
}