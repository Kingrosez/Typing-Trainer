package com.typingtrainer.learning.repository;

import com.typingtrainer.learning.entity.LessonAttemptEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonAttemptRepository extends JpaRepository<LessonAttemptEntity, UUID> {

    Optional<LessonAttemptEntity> findBySessionId(UUID sessionId);

    int countByUserIdAndLessonIdAndLocalPracticeDate(UUID userId, String lessonId, String localPracticeDate);

    List<LessonAttemptEntity> findByUserIdAndLocalPracticeDate(UUID userId, String localPracticeDate);
}
