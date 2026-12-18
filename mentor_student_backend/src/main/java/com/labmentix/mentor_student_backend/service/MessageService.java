
package com.labmentix.mentor_student_backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.labmentix.mentor_student_backend.entity.Message;
import com.labmentix.mentor_student_backend.repository.MessageRepository;

@Service
public class MessageService {

    private final MessageRepository messageRepository;

    public MessageService(MessageRepository messageRepository) {
        this.messageRepository = messageRepository;
    }

    // Save a new message
    public Message sendMessage(Message message) {
        message.setSentAt(LocalDateTime.now());

        return messageRepository.save(message);
    }

    // Get messages for a session
    public List<Message> getMessages(Long sessionId) {
        return messageRepository
                .findBySessionIdOrderBySentAtAsc(sessionId);
    }
}
