

package com.labmentix.mentor_student_backend.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.labmentix.mentor_student_backend.entity.Role;
import com.labmentix.mentor_student_backend.entity.User;
import com.labmentix.mentor_student_backend.repository.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Student Registration
    public User registerStudent(
            String name, String email, String password) {

        return registerUser(name, email, password, Role.STUDENT);
    }

    // Mentor Registration
    public User registerMentor(
            String name, String email, String password) {

        return registerUser(name, email, password, Role.MENTOR);
    }

    // Common registration logic
    private User registerUser(
            String name,
            String email,
            String password,
            Role role) {

        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();

        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);

        return userRepository.save(user);
    }

    // User Login
    public User login(String email, String password) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (!passwordEncoder.matches(
                password, user.getPassword())) {

            throw new RuntimeException("Invalid password");
        }

        return user;
    }

    // Get currently logged-in user
    public User getUserByEmail(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));
    }

    // Update profile image for Student or Mentor
    public User updateProfileImage(
            String email,
            String imageUrl) {

        User user = getUserByEmail(email);

        user.setProfileImage(imageUrl);

        return userRepository.save(user);
    }

    // Remove profile image
    public User removeProfileImage(String email) {

        User user = getUserByEmail(email);

        user.setProfileImage(null);

        return userRepository.save(user);
    }
}
