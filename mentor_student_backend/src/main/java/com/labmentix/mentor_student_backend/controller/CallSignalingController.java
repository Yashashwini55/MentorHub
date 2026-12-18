
package com.labmentix.mentor_student_backend.controller;

import java.util.Map;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class CallSignalingController {

    private final SimpMessagingTemplate messagingTemplate;

    public CallSignalingController(
            SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/call.signal")
    public void handleCallSignal(@Payload CallSignal signal) {

        if (signal.getSessionId() == null ||
            signal.getSenderId() == null ||
            signal.getType() == null) {
            return;
        }

        messagingTemplate.convertAndSend(
            "/topic/session/" + signal.getSessionId() + "/call",
            signal
        );
    }

    public static class CallSignal {

        private Long sessionId;
        private Long senderId;
        private Long receiverId;
        private String type;
        private Map<String, Object> data;

        public Long getSessionId() {
            return sessionId;
        }

        public void setSessionId(Long sessionId) {
            this.sessionId = sessionId;
        }

        public Long getSenderId() {
            return senderId;
        }

        public void setSenderId(Long senderId) {
            this.senderId = senderId;
        }

        public Long getReceiverId() {
            return receiverId;
        }

        public void setReceiverId(Long receiverId) {
            this.receiverId = receiverId;
        }

        public String getType() {
            return type;
        }

        public void setType(String type) {
            this.type = type;
        }

        public Map<String, Object> getData() {
            return data;
        }

        public void setData(Map<String, Object> data) {
            this.data = data;
        }
    }
}
