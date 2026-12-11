package com.typingtrainer.analytics.service;

import com.typingtrainer.analytics.dto.AnalyticsDtos.AnalyticsOverviewResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.TrendPointDto;
import com.typingtrainer.analytics.dto.AnalyticsDtos.TrendsResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.WeakKeyStatDto;
import com.typingtrainer.analytics.dto.AnalyticsDtos.WeakKeysResponse;
import com.typingtrainer.gamification.entity.UserGamificationEntity;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    private final TypingSessionRepository typingSessionRepository;
    private final KeyTelemetryRepository keyTelemetryRepository;
    private final GamificationService gamificationService;

    public AnalyticsService(
            TypingSessionRepository typingSessionRepository,
            KeyTelemetryRepository keyTelemetryRepository,
            GamificationService gamificationService
    ) {
        this.typingSessionRepository = typingSessionRepository;
        this.keyTelemetryRepository = keyTelemetryRepository;
        this.gamificationService = gamificationService;
    }

    public AnalyticsOverviewResponse getOverview(String periodParam, ZoneId clientZone) {
        String period = normalizePeriod(periodParam);
        Instant startBound = resolvePeriodStart(period, clientZone);

        List<TypingSessionEntity> sessions = startBound == null
                ? typingSessionRepository.findAll()
                : typingSessionRepository.findSessionsSince(startBound);
        if (sessions == null) {
            sessions = List.of();
        }

        UserGamificationEntity gamification = gamificationService.getOrCreateGamification(
                GamificationService.DEFAULT_USER_ID
        );

        if (sessions.isEmpty()) {
            return new AnalyticsOverviewResponse(
                    period,
                    0L,
                    0.0,
                    0.0,
                    0.0,
                    0.0,
                    gamification.getCurrentStreakDays()
            );
        }

        long totalSessions = sessions.size();
        double totalSeconds = sessions.stream().mapToDouble(TypingSessionEntity::getDurationSeconds).sum();
        double avgWpm = sessions.stream().mapToDouble(TypingSessionEntity::getNetWpm).average().orElse(0.0);
        double bestWpm = sessions.stream().mapToDouble(TypingSessionEntity::getNetWpm).max().orElse(0.0);
        long sumCorrect = sessions.stream().mapToLong(TypingSessionEntity::getCorrectCharacters).sum();
        long sumRaw = sessions.stream().mapToLong(TypingSessionEntity::getRawCharacters).sum();
        double avgAccuracy = sumRaw > 0
                ? (sumCorrect * 100.0) / sumRaw
                : sessions.stream().mapToDouble(TypingSessionEntity::getAccuracy).average().orElse(0.0);

        return new AnalyticsOverviewResponse(
                period,
                totalSessions,
                round1(totalSeconds / 60.0),
                round1(avgWpm),
                round1(bestWpm),
                round1(avgAccuracy),
                gamification.getCurrentStreakDays()
        );
    }

    public TrendsResponse getTrends(String fromParam, String toParam, String groupByParam, ZoneId clientZone) {
        String groupBy = "WEEK".equalsIgnoreCase(groupByParam) ? "WEEK" : "DAY";
        LocalDate fromDate = parseOptionalDate(fromParam);
        LocalDate toDate = parseOptionalDate(toParam);

        List<TypingSessionEntity> all = typingSessionRepository.findAll();
        if (all == null || all.isEmpty()) {
            return new TrendsResponse(groupBy, List.of());
        }

        Map<LocalDate, List<TypingSessionEntity>> buckets = new TreeMap<>();
        for (TypingSessionEntity session : all) {
            LocalDate localDate = session.getCompletedAt().atZone(clientZone).toLocalDate();
            if (fromDate != null && localDate.isBefore(fromDate)) {
                continue;
            }
            if (toDate != null && localDate.isAfter(toDate)) {
                continue;
            }
            LocalDate bucketDate = "WEEK".equals(groupBy)
                    ? localDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                    : localDate;
            buckets.computeIfAbsent(bucketDate, k -> new ArrayList<>()).add(session);
        }

        List<TrendPointDto> items = new ArrayList<>();
        for (Map.Entry<LocalDate, List<TypingSessionEntity>> entry : buckets.entrySet()) {
            List<TypingSessionEntity> bucket = entry.getValue();
            double avgWpm = bucket.stream().mapToDouble(TypingSessionEntity::getNetWpm).average().orElse(0.0);
            double avgAcc = bucket.stream().mapToDouble(TypingSessionEntity::getAccuracy).average().orElse(0.0);
            items.add(new TrendPointDto(
                    entry.getKey().toString(),
                    bucket.size(),
                    round1(avgWpm),
                    round1(avgAcc)
            ));
        }

        return new TrendsResponse(groupBy, items);
    }

    public WeakKeysResponse getWeakKeys(String fromParam, String toParam, int minimumAttempts, ZoneId clientZone) {
        int minOpps = Math.max(1, minimumAttempts);
        LocalDate fromDate = parseOptionalDate(fromParam);
        LocalDate toDate = parseOptionalDate(toParam);

        List<KeyTelemetryEntity> allTelemetry = keyTelemetryRepository.findAll();
        if (allTelemetry == null || allTelemetry.isEmpty()) {
            return new WeakKeysResponse(minOpps, List.of());
        }

        Map<String, long[]> aggByKey = new HashMap<>();
        for (KeyTelemetryEntity entry : allTelemetry) {
            LocalDate recordedDate = entry.getRecordedAt().atZone(clientZone).toLocalDate();
            if (fromDate != null && recordedDate.isBefore(fromDate)) {
                continue;
            }
            if (toDate != null && recordedDate.isAfter(toDate)) {
                continue;
            }
            long[] stats = aggByKey.computeIfAbsent(entry.getKeyChar(), k -> new long[3]);
            stats[0] += entry.getOpportunities();
            stats[1] += entry.getErrors();
            stats[2] += entry.getTotalLatencyMs();
        }

        List<WeakKeyStatDto> items = aggByKey.entrySet().stream()
                .filter(e -> e.getValue()[0] >= minOpps)
                .map(e -> {
                    long attempts = e.getValue()[0];
                    long errors = e.getValue()[1];
                    long totalLatency = e.getValue()[2];
                    double errRate = attempts > 0 ? round1((errors * 100.0) / attempts) : 0.0;
                    double avgLatency = attempts > 0 ? round1((double) totalLatency / attempts) : 0.0;
                    return new WeakKeyStatDto(e.getKey(), attempts, errors, errRate, avgLatency);
                })
                .sorted(Comparator.comparingDouble(WeakKeyStatDto::errorRate).reversed()
                        .thenComparing(Comparator.comparingLong(WeakKeyStatDto::attempts).reversed())
                        .thenComparing(WeakKeyStatDto::key))
                .toList();

        return new WeakKeysResponse(minOpps, items);
    }

    private String normalizePeriod(String raw) {
        if (raw == null || raw.isBlank()) {
            return "ALL_TIME";
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        return switch (normalized) {
            case "TODAY", "LAST_7_DAYS", "LAST_30_DAYS", "ALL_TIME" -> normalized;
            default -> throw new IllegalArgumentException("Unsupported analytics period: " + raw);
        };
    }

    private Instant resolvePeriodStart(String period, ZoneId zone) {
        LocalDate today = LocalDate.now(zone);
        return switch (period) {
            case "TODAY" -> today.atStartOfDay(zone).toInstant();
            case "LAST_7_DAYS" -> today.minusDays(6).atStartOfDay(zone).toInstant();
            case "LAST_30_DAYS" -> today.minusDays(29).atStartOfDay(zone).toInstant();
            default -> null;
        };
    }

    private LocalDate parseOptionalDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid ISO date parameter: " + raw);
        }
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
