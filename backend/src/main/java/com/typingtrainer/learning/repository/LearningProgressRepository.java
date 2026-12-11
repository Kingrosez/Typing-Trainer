package com.typingtrainer.learning.repository;

import com.typingtrainer.learning.entity.LearningProgressEntity;
import com.typingtrainer.learning.entity.LearningProgressId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LearningProgressRepository extends JpaRepository<LearningProgressEntity, LearningProgressId> {

    List<LearningProgressEntity> findByUserId(UUID userId);

    Optional<LearningProgressEntity> findByUserIdAndLessonId(UUID userId, String lessonId);
}
