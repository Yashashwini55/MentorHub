
package com.labmentix.mentor_student_backend.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class CodeWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    public CodeWebSocketController(
            SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/code")
    public void shareCode(@Payload Map<String, Object> codeData) {

        Long sessionId = Long.valueOf(
            codeData.get("sessionId").toString()
        );

        messagingTemplate.convertAndSend(
            "/topic/session/" + sessionId + "/code",
            codeData
        );
    }
}
