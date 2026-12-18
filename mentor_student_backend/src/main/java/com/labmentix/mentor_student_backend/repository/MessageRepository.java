
package com.labmentix.mentor_student_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.labmentix.mentor_student_backend.entity.Message;


public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findBySessionIdOrderBySentAtAsc(Long sessionId);

}
