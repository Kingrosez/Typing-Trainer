package com.typingtrainer.games.controller;

import com.typingtrainer.games.dto.GameDtos.GameScoreDto;
import com.typingtrainer.games.dto.GameDtos.GameScoreRequest;
import com.typingtrainer.games.dto.GameDtos.GameScoresResponse;
import com.typingtrainer.games.service.GameService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/games/scores")
@Validated
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping
    public ResponseEntity<GameScoresResponse> listScores(@RequestParam(required = false) String gameId) {
        return ResponseEntity.ok(gameService.listScores(gameId));
    }

    @PostMapping
    public ResponseEntity<GameScoreDto> submitScore(@Valid @RequestBody GameScoreRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(gameService.recordScore(request));
    }
}
