
package com.labmentix.mentor_student_backend.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import com.labmentix.mentor_student_backend.entity.Message;
import com.labmentix.mentor_student_backend.service.MessageService;

@Controller
public class ChatWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;
    private final MessageService messageService;

    public ChatWebSocketController(
            SimpMessagingTemplate messagingTemplate,
            MessageService messageService) {

        this.messagingTemplate = messagingTemplate;
        this.messageService = messageService;
    }

    @MessageMapping("/chat")
    public void sendMessage(@Payload Message message) {

        // Save message in PostgreSQL
        Message savedMessage = messageService.sendMessage(message);

        // Broadcast message to everyone in this session
        messagingTemplate.convertAndSend(
                "/topic/session/" + savedMessage.getSessionId(),
                savedMessage
        );
    }
}
 