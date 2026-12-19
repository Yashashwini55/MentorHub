


package com.labmentix.mentor_student_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.labmentix.mentor_student_backend.entity.User;
import com.labmentix.mentor_student_backend.service.AuthService;
import com.labmentix.mentor_student_backend.service.JwtService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(
            AuthService authService,
            JwtService jwtService) {

        this.authService = authService;
        this.jwtService = jwtService;
    }

    // Get currently logged-in user
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Please login first"));
        }

        User user = authService.getUserByEmail(
                authentication.getName());

        return ResponseEntity.ok(
                new AuthResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole().name(),
                        user.getProfileImage(),
                        null,
                        "User details fetched successfully"
                )
        );
    }

    // Student Registration
    @PostMapping("/register/student")
    public ResponseEntity<?> registerStudent(
            @Valid @RequestBody RegisterRequest request) {

        try {
            User user = authService.registerStudent(
                    request.name(),
                    request.email(),
                    request.password()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new AuthResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            user.getRole().name(),
                            user.getProfileImage(),
                            null,
                            "Student registration successful"
                    ));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse(e.getMessage()));
        }
    }

    // Mentor Registration
    @PostMapping("/register/mentor")
    public ResponseEntity<?> registerMentor(
            @Valid @RequestBody RegisterRequest request) {

        try {
            User user = authService.registerMentor(
                    request.name(),
                    request.email(),
                    request.password()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new AuthResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            user.getRole().name(),
                            user.getProfileImage(),
                            null,
                            "Mentor registration successful"
                    ));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse(e.getMessage()));
        }
    }

    // Student and Mentor Login
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {

        try {
            User user = authService.login(
                    request.email(),
                    request.password()
            );

            String token = jwtService.generateToken(user);

            return ResponseEntity.ok(
                    new AuthResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            user.getRole().name(),
                            user.getProfileImage(),
                            token,
                            "Login successful"
                    )
            );

        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse(
                            "Invalid email or password"
                    ));
        }
    }

    // Registration Request DTO
    public record RegisterRequest(
            @NotBlank String name,
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8) String password
    ) {}

    // Login Request DTO
    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank String password
    ) {}

    // Authentication Response DTO
    public record AuthResponse(
            Long id,
            String name,
            String email,
            String role,
            String profileImage,
            String token,
            String message
    ) {}

    // Error Message DTO
    public record MessageResponse(String message) {}
}
