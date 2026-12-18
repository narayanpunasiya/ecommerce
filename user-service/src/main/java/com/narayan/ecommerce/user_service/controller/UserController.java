package com.narayan.ecommerce.user_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @GetMapping("/me")
    public Map<String, String> me(@RequestHeader("X-User-Id") String id,
                                  @RequestHeader("X-User-Email") String email,
                                  @RequestHeader("X-User-Role") String role) {
        return Map.of("userId", id, "email", email, "role", role);
    }
}