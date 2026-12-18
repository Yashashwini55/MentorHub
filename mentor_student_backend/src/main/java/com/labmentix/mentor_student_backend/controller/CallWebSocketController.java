
package com.labmentix.mentor_student_backend.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class CallWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    public CallWebSocketController(
            SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/call")
    public void handleCall(@Payload Map<String, Object> callData) {

        Long sessionId = Long.valueOf(
            callData.get("sessionId").toString()
        );

        messagingTemplate.convertAndSend(
            "/topic/session/" + sessionId + "/call",
            callData
        );
    } 
}
