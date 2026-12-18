
package com.labmentix.mentor_student_backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.labmentix.mentor_student_backend.dto.MentorProfileResponse;
import com.labmentix.mentor_student_backend.entity.MentorProfile;
import com.labmentix.mentor_student_backend.service.MentorProfileService;

@RestController
@RequestMapping("/api/mentor")
@CrossOrigin(origins = "http://localhost:3000")
public class MentorProfileController {

    private final MentorProfileService mentorProfileService;

    public MentorProfileController(
            MentorProfileService mentorProfileService) {
        this.mentorProfileService = mentorProfileService;
    }

    // SAVE MENTOR PROFILE
    @PostMapping("/profile")
    public ResponseEntity<MentorProfileResponse> saveProfile(
            Authentication authentication,
            @RequestBody MentorProfile profile) {

        MentorProfile saved =
                mentorProfileService.saveProfile(
                        authentication.getName(), profile);

        return ResponseEntity.ok(
                MentorProfileResponse.from(saved));
    }

    // GET LOGGED-IN MENTOR PROFILE
    @GetMapping("/profile")
    public ResponseEntity<MentorProfileResponse> getProfile(
            Authentication authentication) {

        MentorProfile profile =
                mentorProfileService.getProfile(
                        authentication.getName());

        return ResponseEntity.ok(
                MentorProfileResponse.from(profile));
    }

    // GET ALL MENTORS FOR STUDENT DASHBOARD
    @GetMapping("/all")
    public ResponseEntity<List<MentorProfileResponse>> getAllMentors() {

        List<MentorProfileResponse> mentors =
                mentorProfileService.getAllMentors();

        return ResponseEntity.ok(mentors);
    }
}
