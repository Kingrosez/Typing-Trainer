package com.typingtrainer.games.repository;

import com.typingtrainer.games.entity.GameHighScoreEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface GameHighScoreRepository extends JpaRepository<GameHighScoreEntity, UUID> {
    List<GameHighScoreEntity> findByGameIdOrderByScoreDesc(String gameId);
}
