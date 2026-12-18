

package com.labmentix.mentor_student_backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.labmentix.mentor_student_backend.dto.MentorProfileResponse;
import com.labmentix.mentor_student_backend.entity.MentorProfile;
import com.labmentix.mentor_student_backend.entity.Role;
import com.labmentix.mentor_student_backend.entity.User;
import com.labmentix.mentor_student_backend.repository.MentorProfileRepository;
import com.labmentix.mentor_student_backend.repository.UserRepository;

@Service
public class MentorProfileService {

    private final MentorProfileRepository mentorProfileRepository;
    private final UserRepository userRepository;

    public MentorProfileService(
            MentorProfileRepository mentorProfileRepository,
            UserRepository userRepository) {

        this.mentorProfileRepository = mentorProfileRepository;
        this.userRepository = userRepository;
    }

    // SAVE MENTOR PROFILE
    @Transactional
    public MentorProfile saveProfile(
            String email,
            MentorProfile profile) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (user.getRole() != Role.MENTOR) {
            throw new RuntimeException(
                    "Only mentors can create mentor profiles");
        }

        MentorProfile existing = mentorProfileRepository
                .findByUser(user)
                .orElse(new MentorProfile());

        existing.setUser(user);
        existing.setPhone(profile.getPhone());
        existing.setQualification(profile.getQualification());
        existing.setSkills(profile.getSkills());
        existing.setExperience(profile.getExperience());
        existing.setBio(profile.getBio());
        existing.setLinkedinUrl(profile.getLinkedinUrl());
        existing.setProfileImage(profile.getProfileImage());

        return mentorProfileRepository.save(existing);
    }

    // GET INDIVIDUAL MENTOR PROFILE
    @Transactional(readOnly = true)
    public MentorProfile getProfile(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        if (user.getRole() != Role.MENTOR) {
            throw new RuntimeException(
                    "Only mentors can access mentor profiles");
        }

        return mentorProfileRepository.findByUser(user)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Mentor profile not found"));
    }

    // GET ALL MENTORS FOR STUDENTS
    @Transactional(readOnly = true)
    public List<MentorProfileResponse> getAllMentors() {

        List<MentorProfile> mentors =
                mentorProfileRepository.findAllByUser_Role(Role.MENTOR);

        return mentors.stream()
                .map(MentorProfileResponse::from)
                .toList();
    }
}
