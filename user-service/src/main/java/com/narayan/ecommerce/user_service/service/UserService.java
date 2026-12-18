package com.narayan.ecommerce.user_service.service;

import com.narayan.ecommerce.user_service.dto.AuthResponse;
import com.narayan.ecommerce.user_service.dto.LoginRequest;
import com.narayan.ecommerce.user_service.dto.RegisterRequest;
import com.narayan.ecommerce.user_service.dto.UserResponse;
import com.narayan.ecommerce.user_service.exception.EmailAlreadyExistsException;
import com.narayan.ecommerce.user_service.exception.InvalidCredentialsException;
import com.narayan.ecommerce.user_service.model.Role;
import com.narayan.ecommerce.user_service.model.User;
import com.narayan.ecommerce.user_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException(email);
        }

        User user = User.builder()
                .name(request.name().trim())
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .role(Role.USER)
                .build();

        return toResponse(userRepository.save(user));
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        // Same error for "no such user" and "wrong password" so attackers can't tell which emails exist
        User user = userRepository.findByEmail(email)
                .filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .orElseThrow(InvalidCredentialsException::new);

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toResponse(user));
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}