
package com.labmentix.mentor_student_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.labmentix.mentor_student_backend.entity.MentorProfile;
import com.labmentix.mentor_student_backend.entity.Role;
import com.labmentix.mentor_student_backend.entity.User;


public interface MentorProfileRepository
        extends JpaRepository<MentorProfile, Long> {

    Optional<MentorProfile> findByUser(User user);

    boolean existsByUser(User user);

    // Fetch all mentor profiles along with their user details
    @EntityGraph(attributePaths = "user")
    List<MentorProfile> findAllByUser_Role(Role role);
}
