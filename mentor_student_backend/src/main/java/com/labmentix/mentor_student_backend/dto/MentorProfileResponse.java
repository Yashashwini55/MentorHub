
package com.labmentix.mentor_student_backend.dto;

import com.labmentix.mentor_student_backend.entity.MentorProfile;

public record MentorProfileResponse(
        Long id,
        Long userId,
        String name,
        String email,
        String phone,
        String qualification,
        String skills,
        Integer experience,
        String bio,
        String linkedinUrl,
        String profileImage
) {
    public static MentorProfileResponse from(MentorProfile profile) {
        return new MentorProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getName(),
                profile.getUser().getEmail(),
                profile.getPhone(),
                profile.getQualification(),
                profile.getSkills(),
                profile.getExperience(),
                profile.getBio(),
                profile.getLinkedinUrl(),
                profile.getProfileImage()
        );
    }
}
