package com.typingtrainer.achievements.repository;

import com.typingtrainer.achievements.entity.UserAchievementEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAchievementRepository extends JpaRepository<UserAchievementEntity, String> {
}
