package com.labmentix.mentor_student_backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    @GetMapping("/")
    public String home() {
        return "MentorHub Backend is running successfully!";
    }

    @GetMapping("/health")
    public String health() {
        return "MentorHub Backend Health: OK";
    }
}