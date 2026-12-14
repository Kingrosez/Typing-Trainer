package com.typingtrainer.settings.repository;

import com.typingtrainer.settings.entity.UserSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserSettingsRepository extends JpaRepository<UserSettingsEntity, String> {
}
