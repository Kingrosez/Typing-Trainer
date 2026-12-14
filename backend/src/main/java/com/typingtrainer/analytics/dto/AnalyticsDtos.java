package com.typingtrainer.analytics.dto;

import java.util.List;

public final class AnalyticsDtos {

    private AnalyticsDtos() {}

    public record AnalyticsOverviewResponse(
            String period,
            long totalSessions,
            double totalPracticeMinutes,
            double averageWpm,
            double bestWpm,
            double averageAccuracy,
            int currentStreakDays
    ) {}

    public record TrendPointDto(
            String date,
            long sessionCount,
            double averageWpm,
            double averageAccuracy
    ) {}

    public record TrendsResponse(
            String groupBy,
            List<TrendPointDto> items
    ) {}

    public record WeakKeyStatDto(
            String key,
            long attempts,
            long errors,
            double errorRate,
            double averageLatencyMs
    ) {}

    public record WeakKeysResponse(
            int minimumAttempts,
            List<WeakKeyStatDto> items
    ) {}
}
