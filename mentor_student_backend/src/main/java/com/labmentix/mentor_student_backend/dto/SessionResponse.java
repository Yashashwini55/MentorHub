
package com.labmentix.mentor_student_backend.dto;

import java.time.LocalDateTime;

import com.labmentix.mentor_student_backend.entity.Session;
import com.labmentix.mentor_student_backend.entity.SessionStatus;

public record SessionResponse(
        Long id,
        Long studentId,
        String studentName,
        String studentEmail,
        Long mentorId,
        String mentorName,
        String mentorEmail,
        LocalDateTime scheduledAt,
        String topic,
        String description,
        SessionStatus status,
        LocalDateTime createdAt
) {
    public static SessionResponse from(Session session) {

        return new SessionResponse(
                session.getId(),
                session.getStudent().getId(),
                session.getStudent().getName(),
                session.getStudent().getEmail(),
                session.getMentor().getId(),
                session.getMentor().getName(),
                session.getMentor().getEmail(),
                session.getScheduledAt(),
                session.getTopic(),
                session.getDescription(),
                session.getStatus(),
                session.getCreatedAt()
        );
    }
}
