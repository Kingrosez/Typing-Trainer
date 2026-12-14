package com.typingtrainer.games.service;

import com.typingtrainer.games.dto.GameDtos.GameScoreDto;
import com.typingtrainer.games.dto.GameDtos.GameScoreRequest;
import com.typingtrainer.games.dto.GameDtos.GameScoresResponse;
import com.typingtrainer.games.entity.GameHighScoreEntity;
import com.typingtrainer.games.repository.GameHighScoreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class GameService {

    private static final Set<String> ALLOWED_GAMES = Set.of(
            "meteor-descent",
            "ghost-typist",
            "word-cascade"
    );

    private final GameHighScoreRepository scoreRepository;

    public GameService(GameHighScoreRepository scoreRepository) {
        this.scoreRepository = scoreRepository;
    }

    @Transactional(readOnly = true)
    public GameScoresResponse listScores(String gameId) {
        List<GameHighScoreEntity> entities;
        if (gameId != null && !gameId.isBlank()) {
            String normalized = normalizeGameId(gameId);
            entities = scoreRepository.findByGameIdOrderByScoreDesc(normalized);
        } else {
            entities = scoreRepository.findAll();
        }
        List<GameScoreDto> items = entities.stream()
                .sorted(Comparator.comparingInt(GameHighScoreEntity::getScore).reversed()
                        .thenComparing(GameHighScoreEntity::getAchievedAt, Comparator.reverseOrder()))
                .limit(20)
                .map(this::toDto)
                .toList();
        return new GameScoresResponse(items);
    }

    @Transactional
    public GameScoreDto recordScore(GameScoreRequest request) {
        String normalizedGameId = normalizeGameId(request.gameId());
        GameHighScoreEntity saved = scoreRepository.save(new GameHighScoreEntity(
                UUID.randomUUID(),
                normalizedGameId,
                request.score(),
                request.wpm(),
                request.accuracy(),
                Instant.now()
        ));
        return toDto(saved);
    }

    private String normalizeGameId(String raw) {
        String norm = raw.trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_GAMES.contains(norm)) {
            throw new IllegalArgumentException("Unsupported gameId: " + raw);
        }
        return norm;
    }

    private GameScoreDto toDto(GameHighScoreEntity e) {
        return new GameScoreDto(
                e.getId().toString(),
                e.getGameId(),
                e.getScore(),
                e.getWpm(),
                e.getAccuracy(),
                e.getAchievedAt()
        );
    }
}
