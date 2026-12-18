
package com.labmentix.mentor_student_backend.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.labmentix.mentor_student_backend.dto.SessionResponse;
import com.labmentix.mentor_student_backend.entity.SessionStatus;
import com.labmentix.mentor_student_backend.service.SessionService;

@RestController
@RequestMapping("/api/sessions")
@CrossOrigin(origins = "http://localhost:3000")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    // Student creates a session request
    @PostMapping("/create")
    public ResponseEntity<SessionResponse> createSession(
            @RequestParam String studentEmail,
            @RequestParam @NonNull Long mentorId,
            @RequestParam LocalDateTime scheduledAt,
            @RequestParam String topic,
            @RequestParam(required = false) String description) {

        SessionResponse session = sessionService.createSession(
                studentEmail,
                mentorId,
                scheduledAt,
                topic,
                description
        );

        return ResponseEntity.ok(session);
    }

    // Mentor accepts or rejects a session
    @PutMapping("/{sessionId}/status")
    public ResponseEntity<SessionResponse> updateSessionStatus(
            @PathVariable @NonNull Long sessionId,
            @RequestParam String mentorEmail,
            @RequestParam SessionStatus status) {

        SessionResponse session = sessionService.updateSessionStatus(
                sessionId,
                mentorEmail,
                status
        );

        return ResponseEntity.ok(session);
    }

    // Mentor completes an accepted session
    @PutMapping("/{sessionId}/complete")
    public ResponseEntity<SessionResponse> completeSession(
            @PathVariable @NonNull Long sessionId,
            @RequestParam String mentorEmail) {

        SessionResponse session = sessionService.completeSession(
                sessionId,
                mentorEmail
        );

        return ResponseEntity.ok(session);
    }

    // Get session details
    @GetMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> getSession(
            @PathVariable @NonNull Long sessionId) {

        return ResponseEntity.ok(
                sessionService.getSession(sessionId)
        );
    }
// Get all sessions for a mentor
@GetMapping("/mentor")
public ResponseEntity<List<SessionResponse>> getMentorSessions(
        @RequestParam String mentorEmail) {

    return ResponseEntity.ok(
            sessionService.getMentorSessions(mentorEmail)
    );
}
    // Get all sessions for a student
    @GetMapping("/student")
    public ResponseEntity<List<SessionResponse>> getStudentSessions(
            @RequestParam String studentEmail) {

        return ResponseEntity.ok(
                sessionService.getStudentSessions(studentEmail)
        );
    }
}
