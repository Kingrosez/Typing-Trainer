package com.typingtrainer.settings.service;

import com.typingtrainer.dashboard.service.DashboardService;
import com.typingtrainer.settings.dto.AppSettingsDto;
import com.typingtrainer.settings.dto.DatabaseBackupResponse;
import com.typingtrainer.settings.entity.UserSettingsEntity;
import com.typingtrainer.settings.repository.UserSettingsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

@Service
public class SettingsService {

    public static final String KEY_THEME = "app.theme";
    public static final String KEY_SOUND_ENABLED = "app.sound_enabled";
    public static final String KEY_SHOW_KEYBOARD = "app.show_keyboard";
    public static final String KEY_SHOW_LIVE_WPM = "app.show_live_wpm";
    public static final String KEY_DEFAULT_DURATION = "app.default_test_duration_seconds";
    public static final String KEY_KEYBOARD_LAYOUT = "app.keyboard_layout";
    public static final String KEY_REDUCED_MOTION = "app.reduced_motion";
    public static final String KEY_VISUAL_RENDERER = "app.visual_renderer_mode";
    public static final String KEY_DAILY_GOAL = DashboardService.DAILY_GOAL_SETTING_KEY;

    private static final Set<String> ALLOWED_THEMES = Set.of("SYSTEM", "DARK", "LIGHT");
    private static final Set<String> ALLOWED_LAYOUTS = Set.of("US_QWERTY", "UK_QWERTY", "DVORAK", "COLEMAK");
    private static final Set<String> ALLOWED_RENDERERS = Set.of("AUTO", "THREE_D", "TWO_D");
    private static final Set<Integer> ALLOWED_DURATIONS = Set.of(15, 30, 60, 120);
    private static final int MAX_RETAINED_BACKUPS = 5;
    private static final DateTimeFormatter BACKUP_TS_FORMATTER =
            DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS").withZone(ZoneOffset.UTC);

    private final UserSettingsRepository userSettingsRepository;
    private final JdbcTemplate jdbcTemplate;
    private final String datasourceUrl;

    @Autowired
    public SettingsService(
            UserSettingsRepository userSettingsRepository,
            JdbcTemplate jdbcTemplate,
            @Value("${spring.datasource.url:}") String datasourceUrl
    ) {
        this.userSettingsRepository = userSettingsRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.datasourceUrl = datasourceUrl;
    }

    @Transactional(readOnly = true)
    public AppSettingsDto getSettings() {
        Map<String, String> all = loadSettingsMap();
        String theme = normalizeEnumOrDefault(all.get(KEY_THEME), ALLOWED_THEMES, "DARK");
        boolean soundEnabled = Boolean.parseBoolean(all.getOrDefault(KEY_SOUND_ENABLED, "false"));
        boolean showKeyboard = !all.containsKey(KEY_SHOW_KEYBOARD)
                || Boolean.parseBoolean(all.get(KEY_SHOW_KEYBOARD));
        boolean showLiveWpm = !all.containsKey(KEY_SHOW_LIVE_WPM)
                || Boolean.parseBoolean(all.get(KEY_SHOW_LIVE_WPM));
        int defaultDuration = parseIntOrDefault(all.get(KEY_DEFAULT_DURATION), 60);
        if (!ALLOWED_DURATIONS.contains(defaultDuration)) {
            defaultDuration = 60;
        }
        String layout = normalizeEnumOrDefault(all.get(KEY_KEYBOARD_LAYOUT), ALLOWED_LAYOUTS, "US_QWERTY");
        boolean reducedMotion = Boolean.parseBoolean(all.getOrDefault(KEY_REDUCED_MOTION, "false"));
        String visualRenderer = normalizeEnumOrDefault(all.get(KEY_VISUAL_RENDERER), ALLOWED_RENDERERS, "AUTO");
        int dailyGoal = resolveDailyGoalMinutes(all);

        return new AppSettingsDto(
                theme,
                soundEnabled,
                showKeyboard,
                showLiveWpm,
                defaultDuration,
                layout,
                reducedMotion,
                visualRenderer,
                dailyGoal
        );
    }

    @Transactional
    public AppSettingsDto updateSettings(AppSettingsDto request) {
        String theme = validateEnum(request.theme(), ALLOWED_THEMES, "theme");
        String layout = validateEnum(request.keyboardLayout(), ALLOWED_LAYOUTS, "keyboardLayout");
        int duration = request.defaultTestDurationSeconds();
        if (!ALLOWED_DURATIONS.contains(duration)) {
            throw new IllegalArgumentException(
                    "defaultTestDurationSeconds must be one of [15, 30, 60, 120]"
            );
        }

        String visualRenderer = request.visualRendererMode() != null && !request.visualRendererMode().isBlank()
                ? validateEnum(request.visualRendererMode(), ALLOWED_RENDERERS, "visualRendererMode")
                : "AUTO";

        saveSetting(KEY_THEME, theme);
        saveSetting(KEY_SOUND_ENABLED, Boolean.toString(Boolean.TRUE.equals(request.soundEnabled())));
        saveSetting(KEY_SHOW_KEYBOARD, Boolean.toString(Boolean.TRUE.equals(request.showKeyboard())));
        saveSetting(KEY_SHOW_LIVE_WPM, Boolean.toString(Boolean.TRUE.equals(request.showLiveWpm())));
        saveSetting(KEY_DEFAULT_DURATION, Integer.toString(duration));
        saveSetting(KEY_KEYBOARD_LAYOUT, layout);
        saveSetting(KEY_REDUCED_MOTION, Boolean.toString(Boolean.TRUE.equals(request.reducedMotion())));
        saveSetting(KEY_VISUAL_RENDERER, visualRenderer);

        if (request.dailyPracticeGoalMinutes() != null) {
            setDailyGoalMinutes(request.dailyPracticeGoalMinutes());
        }

        return getSettings();
    }

    @Transactional(readOnly = true)
    public int getDailyGoalMinutes() {
        return resolveDailyGoalMinutes(loadSettingsMap());
    }

    @Transactional
    public int setDailyGoalMinutes(int minutes) {
        if (minutes < 5 || minutes > 240) {
            throw new IllegalArgumentException("Daily practice goal must be between 5 and 240 minutes");
        }
        saveSetting(KEY_DAILY_GOAL, Integer.toString(minutes));
        return minutes;
    }

    public DatabaseBackupResponse createBackup() {
        Path backupDir = resolveBackupDirectory();
        try {
            Files.createDirectories(backupDir);
            Instant now = Instant.now();
            String fileName = "typing-trainer-backup-" + BACKUP_TS_FORMATTER.format(now) + ".db";
            Path targetFile = backupDir.resolve(fileName).normalize();
            if (!targetFile.getParent().equals(backupDir)) {
                throw new IllegalArgumentException("Invalid backup file destination");
            }

            jdbcTemplate.execute((Connection conn) -> {
                try (PreparedStatement ps = conn.prepareStatement("VACUUM INTO ?")) {
                    ps.setString(1, targetFile.toAbsolutePath().toString());
                    ps.execute();
                }
                return null;
            });

            long sizeBytes = Files.size(targetFile);
            pruneOldBackups(backupDir);
            return new DatabaseBackupResponse(fileName, sizeBytes, now);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed creating local SQLite backup", ex);
        }
    }

    public List<DatabaseBackupResponse> listBackups() {
        Path backupDir = resolveBackupDirectory();
        if (!Files.isDirectory(backupDir)) {
            return List.of();
        }
        try (Stream<Path> stream = Files.list(backupDir)) {
            return stream
                    .filter(Files::isRegularFile)
                    .filter(p -> p.getFileName().toString().endsWith(".db"))
                    .sorted(Comparator.comparing((Path p) -> p.getFileName().toString()).reversed())
                    .map(p -> {
                        try {
                            return new DatabaseBackupResponse(
                                    p.getFileName().toString(),
                                    Files.size(p),
                                    Files.getLastModifiedTime(p).toInstant()
                            );
                        } catch (IOException e) {
                            return new DatabaseBackupResponse(p.getFileName().toString(), 0L, Instant.EPOCH);
                        }
                    })
                    .toList();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed listing local backups", ex);
        }
    }

    private Path resolveBackupDirectory() {
        if (datasourceUrl == null || !datasourceUrl.startsWith("jdbc:sqlite:")) {
            throw new IllegalStateException("Local backup is only supported for file-backed SQLite databases");
        }
        String rawPath = datasourceUrl.substring("jdbc:sqlite:".length());
        int queryIdx = rawPath.indexOf('?');
        if (queryIdx >= 0) {
            rawPath = rawPath.substring(0, queryIdx);
        }
        if (rawPath.isBlank() || ":memory:".equalsIgnoreCase(rawPath)) {
            throw new IllegalStateException("Cannot create disk backup from in-memory database");
        }
        Path dbPath = Path.of(rawPath).toAbsolutePath().normalize();
        Path parent = dbPath.getParent();
        if (parent == null) {
            throw new IllegalStateException("Invalid database directory for backup");
        }
        return parent.resolve("backups").normalize();
    }

    private void pruneOldBackups(Path backupDir) throws IOException {
        try (Stream<Path> stream = Files.list(backupDir)) {
            List<Path> backups = stream
                    .filter(Files::isRegularFile)
                    .filter(p -> p.getFileName().toString().endsWith(".db"))
                    .sorted(Comparator.comparing((Path p) -> p.getFileName().toString()).reversed())
                    .toList();
            for (int i = MAX_RETAINED_BACKUPS; i < backups.size(); i++) {
                Files.deleteIfExists(backups.get(i));
            }
        }
    }

    private int resolveDailyGoalMinutes(Map<String, String> all) {
        int val = parseIntOrDefault(all.get(KEY_DAILY_GOAL), DashboardService.DEFAULT_DAILY_GOAL_MINUTES);
        if (val < 5 || val > 240) {
            return DashboardService.DEFAULT_DAILY_GOAL_MINUTES;
        }
        return val;
    }

    private Map<String, String> loadSettingsMap() {
        java.util.HashMap<String, String> map = new java.util.HashMap<>();
        for (UserSettingsEntity entity : userSettingsRepository.findAll()) {
            map.put(entity.getKey(), entity.getValue());
        }
        return map;
    }

    private void saveSetting(String key, String value) {
        UserSettingsEntity entity = userSettingsRepository.findById(key)
                .orElseGet(() -> new UserSettingsEntity(key, value));
        entity.setValue(value);
        userSettingsRepository.save(entity);
    }

    private String validateEnum(String raw, Set<String> allowed, String fieldName) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException(fieldName + " is required");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        if (!allowed.contains(normalized)) {
            throw new IllegalArgumentException("Unsupported " + fieldName + ": " + raw);
        }
        return normalized;
    }

    private String normalizeEnumOrDefault(String raw, Set<String> allowed, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        return allowed.contains(normalized) ? normalized : fallback;
    }

    private int parseIntOrDefault(String raw, int fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}
