package com.typingtrainer.profile.service;

import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.profile.dto.ProfileDto;
import com.typingtrainer.profile.dto.ProfileUpdateRequest;
import com.typingtrainer.profile.entity.UserProfileEntity;
import com.typingtrainer.profile.repository.UserProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class ProfileService {

    private final UserProfileRepository userProfileRepository;

    public ProfileService(UserProfileRepository userProfileRepository) {
        this.userProfileRepository = userProfileRepository;
    }

    @Transactional
    public ProfileDto getProfile() {
        UUID userId = GamificationService.DEFAULT_USER_ID;
        UserProfileEntity entity = userProfileRepository.findById(userId)
                .orElseGet(() -> userProfileRepository.save(
                        new UserProfileEntity(userId, "Typist", Instant.now(), Instant.now())
                ));
        return toDto(entity);
    }

    @Transactional
    public ProfileDto updateProfile(ProfileUpdateRequest request) {
        String trimmed = request.displayName() != null ? request.displayName().trim() : "";
        if (trimmed.isEmpty() || trimmed.length() > 50) {
            throw new IllegalArgumentException("Display name must be between 1 and 50 characters");
        }
        UUID userId = GamificationService.DEFAULT_USER_ID;
        Instant now = Instant.now();
        UserProfileEntity entity = userProfileRepository.findById(userId)
                .orElseGet(() -> new UserProfileEntity(userId, trimmed, now, now));
        entity.setDisplayName(trimmed);
        entity.setUpdatedAt(now);
        UserProfileEntity saved = userProfileRepository.save(entity);
        return toDto(saved);
    }

    private ProfileDto toDto(UserProfileEntity entity) {
        return new ProfileDto(
                entity.getId().toString(),
                entity.getDisplayName(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
