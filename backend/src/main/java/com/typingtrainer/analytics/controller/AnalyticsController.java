package com.typingtrainer.analytics.controller;

import com.typingtrainer.analytics.dto.AnalyticsDtos.AnalyticsOverviewResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.TrendsResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.WeakKeysResponse;
import com.typingtrainer.analytics.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZoneId;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewResponse> getOverview(
            @RequestParam(defaultValue = "ALL_TIME") String period,
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        return ResponseEntity.ok(analyticsService.getOverview(period, resolveZone(timezoneHeader)));
    }

    @GetMapping("/trends")
    public ResponseEntity<TrendsResponse> getTrends(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "DAY") String groupBy,
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        return ResponseEntity.ok(analyticsService.getTrends(from, to, groupBy, resolveZone(timezoneHeader)));
    }

    @GetMapping("/weak-keys")
    public ResponseEntity<WeakKeysResponse> getWeakKeys(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "20") int minimumAttempts,
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        return ResponseEntity.ok(analyticsService.getWeakKeys(from, to, minimumAttempts, resolveZone(timezoneHeader)));
    }

    private ZoneId resolveZone(String timezoneHeader) {
        if (timezoneHeader != null && !timezoneHeader.isBlank()) {
            try {
                return ZoneId.of(timezoneHeader.trim());
            } catch (Exception ignored) {
                // fallback safely
            }
        }
        return ZoneId.systemDefault();
    }
}
