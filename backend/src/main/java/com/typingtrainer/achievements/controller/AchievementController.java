package com.typingtrainer.achievements.controller;

import com.typingtrainer.achievements.dto.AchievementDtos.AchievementsResponse;
import com.typingtrainer.achievements.service.AchievementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/achievements")
public class AchievementController {

    private final AchievementService achievementService;

    public AchievementController(AchievementService achievementService) {
        this.achievementService = achievementService;
    }

    @GetMapping
    public ResponseEntity<AchievementsResponse> listAchievements() {
        return ResponseEntity.ok(achievementService.evaluateAndList());
    }
}
