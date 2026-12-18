
package com.labmentix.mentor_student_backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.lang.NonNull;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.labmentix.mentor_student_backend.dto.SessionResponse;
import com.labmentix.mentor_student_backend.entity.Role;
import com.labmentix.mentor_student_backend.entity.Session;
import com.labmentix.mentor_student_backend.entity.SessionStatus;
import com.labmentix.mentor_student_backend.entity.User;
import com.labmentix.mentor_student_backend.repository.SessionRepository;
import com.labmentix.mentor_student_backend.repository.UserRepository;

@Service
public class SessionService {

    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public SessionService(
            SessionRepository sessionRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {

        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    // Send notifications only after the database transaction commits.
   private void notifyAfterCommit(
        @NonNull String destination,
        @NonNull SessionResponse response) {

    Runnable notification = () ->
            messagingTemplate.convertAndSend(destination, response);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {

            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            notification.run();
                        }
                    });

        } else {
            notification.run();
        }
    }

    // Notify both student and mentor.
    private void notifyBothUsers(SessionResponse response) {

        notifyAfterCommit(
                "/topic/student/" + response.studentEmail() + "/sessions",
                response
        );

        notifyAfterCommit(
                "/topic/mentor/" + response.mentorEmail() + "/sessions",
                response
        );
    }

    // STUDENT CREATES SESSION
    @Transactional
    public SessionResponse createSession(
            String studentEmail,
            @NonNull Long mentorId,
            LocalDateTime scheduledAt,
            String topic,
            String description) {

        User student = userRepository.findByEmail(studentEmail)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        User mentor = userRepository.findById(mentorId)
                .orElseThrow(() -> new RuntimeException("Mentor not found"));

        if (student.getRole() != Role.STUDENT) {
            throw new RuntimeException("User is not a student");
        }

        if (mentor.getRole() != Role.MENTOR) {
            throw new RuntimeException("Selected user is not a mentor");
        }

        if (scheduledAt == null ||
                !scheduledAt.isAfter(LocalDateTime.now())) {
            throw new RuntimeException("Session date must be in the future");
        }

        if (topic == null || topic.isBlank()) {
            throw new RuntimeException("Topic is required");
        }

        Session session = new Session();

        session.setStudent(student);
        session.setMentor(mentor);
        session.setScheduledAt(scheduledAt);
        session.setTopic(topic);
        session.setDescription(description);
        session.setStatus(SessionStatus.PENDING);

        Session savedSession = sessionRepository.save(session);

        SessionResponse response = SessionResponse.from(savedSession);

        notifyBothUsers(response);

        return response;
    }

    // GET MENTOR SESSIONS
    @Transactional(readOnly = true)
    public List<SessionResponse> getMentorSessions(String mentorEmail) {

        return sessionRepository
                .findByMentor_EmailOrderByScheduledAtDesc(mentorEmail)
                .stream()
                .map(SessionResponse::from)
                .toList();
    }

    // GET STUDENT SESSIONS
    @Transactional(readOnly = true)
    public List<SessionResponse> getStudentSessions(String studentEmail) {

        return sessionRepository
                .findByStudent_EmailOrderByScheduledAtDesc(studentEmail)
                .stream()
                .map(SessionResponse::from)
                .toList();
    }

    // GET ONE SESSION
    @Transactional(readOnly = true)
    public SessionResponse getSession(@NonNull Long sessionId) {

        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        return SessionResponse.from(session);
    }

    // MENTOR ACCEPTS OR REJECTS SESSION
    @Transactional
    public SessionResponse updateSessionStatus(
            @NonNull Long sessionId,
            String mentorEmail,
            SessionStatus newStatus) {

        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        if (!session.getMentor().getEmail().equals(mentorEmail)) {
            throw new RuntimeException(
                    "You are not authorized to update this session");
        }

        if (session.getStatus() != SessionStatus.PENDING) {
            throw new RuntimeException(
                    "Only pending sessions can be updated");
        }

        if (newStatus != SessionStatus.ACCEPTED &&
                newStatus != SessionStatus.REJECTED) {
            throw new RuntimeException("Invalid session status");
        }

        session.setStatus(newStatus);

        Session savedSession = sessionRepository.save(session);

        SessionResponse response = SessionResponse.from(savedSession);

        notifyBothUsers(response);

        return response;
    }

    // MENTOR COMPLETES SESSION
    @Transactional
    public SessionResponse completeSession(
            @NonNull Long sessionId,
            String mentorEmail) {

        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        if (!session.getMentor().getEmail().equals(mentorEmail)) {
            throw new RuntimeException(
                    "You are not authorized to complete this session");
        }

        if (session.getStatus() != SessionStatus.ACCEPTED) {
            throw new RuntimeException(
                    "Only accepted sessions can be completed");
        }

        session.setStatus(SessionStatus.COMPLETED);

        Session savedSession = sessionRepository.save(session);

        SessionResponse response = SessionResponse.from(savedSession);

        notifyBothUsers(response);

        return response;
    }
}
