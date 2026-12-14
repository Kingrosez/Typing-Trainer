package com.typingtrainer.exercises.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.exception.ResourceNotFoundException;
import com.typingtrainer.common.response.PagedResponse;
import com.typingtrainer.exercises.dto.ExerciseDtos.CreateExerciseRequest;
import com.typingtrainer.exercises.dto.ExerciseDtos.ExerciseDto;
import com.typingtrainer.exercises.entity.CustomExerciseEntity;
import com.typingtrainer.exercises.repository.CustomExerciseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class ExerciseService {

    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
            "CUSTOM", "IMPORTED", "DRILL", "WEAK_KEY", "N_GRAM", "PUNCTUATION", "NUMBER_ROW"
    );
    private static final Set<String> ALLOWED_LEVELS = Set.of("BEGINNER", "INTERMEDIATE", "ADVANCED");

    private static final List<ExerciseDto> BUNDLED_EXERCISES = List.of(
            new ExerciseDto(
                    "home-row-cadence",
                    "Home Row Rhythm & Alternation",
                    "DRILL",
                    "BEGINNER",
                    "ask dad; fall lad; sad flask; glad jade; ask a lad; half a glass; fall back slowly and keep crisp steady timing across both hands.",
                    "en",
                    List.of("home-row", "rhythm", "cadence"),
                    true,
                    null
            ),
            new ExerciseDto(
                    "punctuation-01",
                    "Punctuation & Dialogue Precision",
                    "PUNCTUATION",
                    "INTERMEDIATE",
                    "\"Stay calm,\" said the instructor; \"accuracy builds sustainable speed.\" Did yesterday's review clarify your form? Keep pauses short, focus crisp, and hands relaxed!",
                    "en",
                    List.of("punctuation", "quotes", "shift"),
                    true,
                    null
            ),
            new ExerciseDto(
                    "bigram-flow-01",
                    "High-Frequency English Bigrams",
                    "N_GRAM",
                    "INTERMEDIATE",
                    "the there their that this with then than when where which while what from form into through thought brought though enough every center never.",
                    "en",
                    List.of("n-gram", "bigrams", "speed"),
                    true,
                    null
            ),
            new ExerciseDto(
                    "left-right-weak-reach",
                    "Pinky & Outer Column Stability",
                    "WEAK_KEY",
                    "INTERMEDIATE",
                    "aqua zebra puzzle jazz quartz quick azure plaza zero zippy pixel complex exact box wax lazy haze amaze breeze squeeze size axis.",
                    "en",
                    List.of("weak-key", "pinky", "q", "z", "p"),
                    true,
                    null
            ),
            new ExerciseDto(
                    "number-row-sprint",
                    "Upper Row Numbers & Brackets",
                    "NUMBER_ROW",
                    "ADVANCED",
                    "batch[10] = 24 + 38; item[45] = 67 + 89; check 100% accuracy across 2026 logs, page 14, row 59, column 72, and verified route 308.",
                    "en",
                    List.of("numbers", "brackets", "accuracy"),
                    true,
                    null
            ),
            new ExerciseDto(
                    "finger-independence",
                    "Adjacent Finger Independence Drill",
                    "DRILL",
                    "ADVANCED",
                    "swedfr jukilo decfrv kijmnhaq swxzaq lkoip; myunhb gtfvbr cdexsw vbgfrt nhyujm mkilop crisp alternation without wrist twisting or tension.",
                    "en",
                    List.of("ergonomics", "dexterity"),
                    true,
                    null
            )
    );

    private final CustomExerciseRepository customExerciseRepository;
    private final ObjectMapper objectMapper;

    public ExerciseService(CustomExerciseRepository customExerciseRepository, ObjectMapper objectMapper) {
        this.customExerciseRepository = customExerciseRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public PagedResponse<ExerciseDto> listExercises(String category, String level, String tag, int page, int size) {
        List<ExerciseDto> all = new ArrayList<>(BUNDLED_EXERCISES);

        List<CustomExerciseEntity> customEntities = customExerciseRepository.findAll();
        if (customEntities != null) {
            customEntities.stream()
                    .sorted(Comparator.comparing(CustomExerciseEntity::getCreatedAt).reversed())
                    .map(this::toDto)
                    .forEach(all::add);
        }

        String normCat = category != null && !category.isBlank() ? category.trim().toUpperCase(Locale.ROOT) : null;
        String normLevel = level != null && !level.isBlank() ? level.trim().toUpperCase(Locale.ROOT) : null;
        String normTag = tag != null && !tag.isBlank() ? tag.trim().toLowerCase(Locale.ROOT) : null;

        List<ExerciseDto> filtered = all.stream()
                .filter(ex -> normCat == null || ex.category().equalsIgnoreCase(normCat))
                .filter(ex -> normLevel == null || ex.level().equalsIgnoreCase(normLevel))
                .filter(ex -> normTag == null || ex.tags().stream().anyMatch(t -> t.toLowerCase(Locale.ROOT).contains(normTag)))
                .toList();

        int boundedSize = Math.max(1, Math.min(size, 50));
        int pageNum = Math.max(0, page);
        int from = pageNum * boundedSize;
        List<ExerciseDto> slice = from >= filtered.size()
                ? List.of()
                : filtered.subList(from, Math.min(from + boundedSize, filtered.size()));
        int totalPages = filtered.isEmpty() ? 0 : (int) Math.ceil((double) filtered.size() / boundedSize);

        return new PagedResponse<>(slice, pageNum, boundedSize, filtered.size(), totalPages);
    }

    @Transactional(readOnly = true)
    public ExerciseDto getExercise(String exerciseId) {
        return BUNDLED_EXERCISES.stream()
                .filter(ex -> ex.id().equals(exerciseId))
                .findFirst()
                .orElseGet(() -> customExerciseRepository.findById(exerciseId)
                        .map(this::toDto)
                        .orElseThrow(() -> new ResourceNotFoundException("Exercise not found: " + exerciseId)));
    }

    @Transactional
    public ExerciseDto createExercise(CreateExerciseRequest request) {
        String title = sanitizeSingleLine(request.title());
        if (title.isEmpty()) {
            throw new IllegalArgumentException("Exercise title cannot be blank");
        }

        String category = request.category().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_CATEGORIES.contains(category)) {
            throw new IllegalArgumentException("Unsupported exercise category: " + request.category());
        }

        String level = request.level().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_LEVELS.contains(level)) {
            throw new IllegalArgumentException("Unsupported exercise level: " + request.level());
        }

        String content = sanitizePassageContent(request.content());
        if (content.length() < 10) {
            throw new IllegalArgumentException("Exercise content must contain at least 10 printable characters");
        }

        String language = request.language() != null && !request.language().isBlank()
                ? request.language().trim().toLowerCase(Locale.ROOT)
                : "en";
        List<String> cleanTags = request.tags() == null
                ? List.of("custom")
                : request.tags().stream()
                .map(this::sanitizeSingleLine)
                .filter(s -> !s.isEmpty() && s.length() <= 32)
                .distinct()
                .limit(10)
                .toList();

        String tagsJson;
        try {
            tagsJson = objectMapper.writeValueAsString(cleanTags);
        } catch (Exception ex) {
            tagsJson = "[]";
        }

        CustomExerciseEntity entity = new CustomExerciseEntity(
                "custom-" + UUID.randomUUID(),
                title,
                category,
                level,
                content,
                language,
                tagsJson,
                Instant.now()
        );
        return toDto(customExerciseRepository.save(entity));
    }

    @Transactional
    public void deleteExercise(String exerciseId) {
        boolean isBundled = BUNDLED_EXERCISES.stream().anyMatch(ex -> ex.id().equals(exerciseId));
        if (isBundled) {
            throw new ConflictException("Bundled system exercise cannot be deleted: " + exerciseId);
        }
        if (!customExerciseRepository.existsById(exerciseId)) {
            throw new ResourceNotFoundException("Custom exercise not found: " + exerciseId);
        }
        customExerciseRepository.deleteById(exerciseId);
    }

    private ExerciseDto toDto(CustomExerciseEntity entity) {
        List<String> tags;
        try {
            tags = objectMapper.readValue(entity.getTagsJson(), new TypeReference<>() {});
        } catch (Exception ex) {
            tags = List.of();
        }
        return new ExerciseDto(
                entity.getId(),
                entity.getTitle(),
                entity.getCategory(),
                entity.getLevel(),
                entity.getContent(),
                entity.getLanguage(),
                tags,
                false,
                entity.getCreatedAt()
        );
    }

    private String sanitizeSingleLine(String raw) {
        if (raw == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (!Character.isISOControl(ch)) {
                sb.append(ch);
            }
        }
        return sb.toString().trim();
    }

    private String sanitizePassageContent(String raw) {
        String normalized = raw.replace("\r\n", "\n").replace("\r", "\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < normalized.length(); i++) {
            char ch = normalized.charAt(i);
            if (ch == '\n' || ch == '\t' || !Character.isISOControl(ch)) {
                sb.append(ch);
            }
        }
        return sb.toString().trim();
    }
}
