
package com.labmentix.mentor_student_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;


import com.labmentix.mentor_student_backend.entity.Session;


public interface SessionRepository extends JpaRepository<Session, Long> {

    // Get all sessions requested by a student
    List<Session> findByStudent_EmailOrderByScheduledAtDesc(String email);

    // Get all sessions assigned to a mentor
    List<Session> findByMentor_EmailOrderByScheduledAtDesc(String email);
}