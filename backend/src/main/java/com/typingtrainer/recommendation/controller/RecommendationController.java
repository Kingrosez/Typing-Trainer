package com.typingtrainer.recommendation.controller;

import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.WeakKeyOverviewDto;
import com.typingtrainer.recommendation.dto.WeakKeyRecommendation;
import com.typingtrainer.recommendation.service.RecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/recommendations")
public class RecommendationController {

    public record RecommendationsResponse(
            WeakKeyOverviewDto overview,
            List<WeakKeyRecommendation> items
    ) {}

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @GetMapping
    public ResponseEntity<RecommendationsResponse> getRecommendations() {
        var analysis = recommendationService.analyzeRecommendations();
        return ResponseEntity.ok(new RecommendationsResponse(analysis.overview(), analysis.recommendations()));
    }
}
