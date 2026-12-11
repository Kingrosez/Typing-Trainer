package com.typingtrainer.learning.curriculum;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.typingtrainer.common.exception.ResourceNotFoundException;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.KeyChordSpec;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.LessonDefinition;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.ModuleDefinition;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.StageDefinition;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Component
public class CurriculumRegistry {

    public static final String DEFAULT_CATALOG_RESOURCE = "curriculum/lessons-v1.json";

    private final String catalogVersion;
    private final List<ModuleDefinition> modules;
    private final List<LessonDefinition> lessons;
    private final Map<String, ModuleDefinition> modulesById;
    private final Map<String, LessonDefinition> lessonsById;
    private final Map<String, List<LessonDefinition>> dependentLessonsByPrerequisite;

    @Autowired
    public CurriculumRegistry(ObjectMapper objectMapper) {
        this(objectMapper, new ClassPathResource(DEFAULT_CATALOG_RESOURCE));
    }

    public CurriculumRegistry(ObjectMapper objectMapper, Resource catalogResource) {
        if (objectMapper == null) {
            throw new IllegalArgumentException("ObjectMapper is required to load curriculum catalog");
        }
        if (catalogResource == null || !catalogResource.exists()) {
            throw new IllegalStateException("Curriculum catalog resource not found: " + catalogResource);
        }

        CurriculumCatalog parsed;
        try (InputStream in = catalogResource.getInputStream()) {
            parsed = objectMapper.readValue(in, CurriculumCatalog.class);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to parse curriculum catalog JSON", ex);
        }

        validateCatalog(parsed);

        this.catalogVersion = parsed.catalogVersion();
        this.modules = List.copyOf(parsed.modules());
        this.lessons = List.copyOf(parsed.lessons());

        Map<String, ModuleDefinition> modMap = new HashMap<>();
        for (ModuleDefinition mod : this.modules) {
            modMap.put(mod.id(), mod);
        }
        this.modulesById = Collections.unmodifiableMap(modMap);

        Map<String, LessonDefinition> lesMap = new HashMap<>();
        Map<String, List<LessonDefinition>> depMap = new HashMap<>();
        for (LessonDefinition lesson : this.lessons) {
            lesMap.put(lesson.id(), lesson);
            if (lesson.prerequisiteLessonId() != null) {
                depMap.computeIfAbsent(lesson.prerequisiteLessonId(), k -> new java.util.ArrayList<>())
                        .add(lesson);
            }
        }
        this.lessonsById = Collections.unmodifiableMap(lesMap);
        Map<String, List<LessonDefinition>> unmodifiableDeps = new HashMap<>();
        for (Map.Entry<String, List<LessonDefinition>> e : depMap.entrySet()) {
            unmodifiableDeps.put(e.getKey(), List.copyOf(e.getValue()));
        }
        this.dependentLessonsByPrerequisite = Collections.unmodifiableMap(unmodifiableDeps);
    }

    public static CurriculumRegistry fromCatalog(CurriculumCatalog catalog) {
        validateCatalog(catalog);
        return new CurriculumRegistry(catalog);
    }

    private CurriculumRegistry(CurriculumCatalog validated) {
        this.catalogVersion = validated.catalogVersion();
        this.modules = List.copyOf(validated.modules());
        this.lessons = List.copyOf(validated.lessons());

        Map<String, ModuleDefinition> modMap = new HashMap<>();
        for (ModuleDefinition mod : this.modules) {
            modMap.put(mod.id(), mod);
        }
        this.modulesById = Collections.unmodifiableMap(modMap);

        Map<String, LessonDefinition> lesMap = new HashMap<>();
        Map<String, List<LessonDefinition>> depMap = new HashMap<>();
        for (LessonDefinition lesson : this.lessons) {
            lesMap.put(lesson.id(), lesson);
            if (lesson.prerequisiteLessonId() != null) {
                depMap.computeIfAbsent(lesson.prerequisiteLessonId(), k -> new java.util.ArrayList<>())
                        .add(lesson);
            }
        }
        this.lessonsById = Collections.unmodifiableMap(lesMap);
        Map<String, List<LessonDefinition>> unmodifiableDeps = new HashMap<>();
        for (Map.Entry<String, List<LessonDefinition>> e : depMap.entrySet()) {
            unmodifiableDeps.put(e.getKey(), List.copyOf(e.getValue()));
        }
        this.dependentLessonsByPrerequisite = Collections.unmodifiableMap(unmodifiableDeps);
    }

    public static void validateCatalog(CurriculumCatalog catalog) {
        if (catalog == null) {
            throw new IllegalStateException("Curriculum catalog must not be null");
        }
        if (catalog.catalogVersion() == null || catalog.catalogVersion().isBlank()) {
            throw new IllegalStateException("Curriculum catalogVersion must not be blank");
        }
        if (catalog.modules() == null || catalog.modules().isEmpty()) {
            throw new IllegalStateException("Curriculum catalog must define at least one module");
        }
        if (catalog.lessons() == null || catalog.lessons().isEmpty()) {
            throw new IllegalStateException("Curriculum catalog must define at least one lesson");
        }

        Map<String, ModuleDefinition> moduleIds = new HashMap<>();
        Set<Integer> moduleNumbers = new HashSet<>();
        for (int i = 0; i < catalog.modules().size(); i++) {
            ModuleDefinition m = catalog.modules().get(i);
            if (m.id() == null || m.id().isBlank()) {
                throw new IllegalStateException("Module ID must not be blank");
            }
            if (moduleIds.put(m.id(), m) != null) {
                throw new IllegalStateException("Duplicate module ID: " + m.id());
            }
            if (m.moduleNumber() != i + 1 || !moduleNumbers.add(m.moduleNumber())) {
                throw new IllegalStateException("Invalid or duplicate moduleNumber ordering at module: " + m.id());
            }
            if (m.title() == null || m.title().isBlank()) {
                throw new IllegalStateException("Module title must not be blank for module: " + m.id());
            }
            if (m.targetWpm() <= 0 || m.masteryAccuracy() <= 0 || m.masteryAccuracy() > 100.0) {
                throw new IllegalStateException("Invalid WPM or accuracy threshold on module: " + m.id());
            }
            if (m.capstoneLessonId() == null || m.capstoneLessonId().isBlank()) {
                throw new IllegalStateException("Module missing capstoneLessonId: " + m.id());
            }
        }

        for (ModuleDefinition m : catalog.modules()) {
            if (m.prerequisiteModuleId() != null) {
                ModuleDefinition prereq = moduleIds.get(m.prerequisiteModuleId());
                if (prereq == null) {
                    throw new IllegalStateException(
                            "Invalid prerequisiteModuleId " + m.prerequisiteModuleId() + " on module " + m.id()
                    );
                }
                if (prereq.moduleNumber() >= m.moduleNumber()) {
                    throw new IllegalStateException("Module prerequisite cycle or ordering error on " + m.id());
                }
            }
        }

        Map<String, LessonDefinition> lessonMap = new HashMap<>();
        Map<String, Integer> lessonCountsByModule = new HashMap<>();
        Map<String, String> capstonesFoundByModule = new HashMap<>();

        for (int i = 0; i < catalog.lessons().size(); i++) {
            LessonDefinition l = catalog.lessons().get(i);
            if (l.id() == null || l.id().isBlank()) {
                throw new IllegalStateException("Lesson ID must not be blank");
            }
            if (lessonMap.put(l.id(), l) != null) {
                throw new IllegalStateException("Duplicate lesson ID: " + l.id());
            }
            if (l.lessonNumber() != i + 1) {
                throw new IllegalStateException("Expected continuous lessonNumber " + (i + 1) + " but got " + l.lessonNumber() + " on " + l.id());
            }
            ModuleDefinition mod = moduleIds.get(l.moduleId());
            if (mod == null || mod.moduleNumber() != l.moduleNumber()) {
                throw new IllegalStateException("Lesson " + l.id() + " references invalid module " + l.moduleId());
            }
            if (l.title() == null || l.title().isBlank()) {
                throw new IllegalStateException("Lesson title must not be blank: " + l.id());
            }
            if (l.practiceText() == null || l.practiceText().isBlank()) {
                throw new IllegalStateException("Lesson practiceText must not be blank: " + l.id());
            }
            if (l.targetKeys() == null || l.targetKeys().isEmpty()) {
                throw new IllegalStateException("Lesson targetKeys must not be empty: " + l.id());
            }
            if (l.targetWpm() <= 0 || l.passAccuracy() <= 0 || l.passAccuracy() > 100.0
                    || l.masteryAccuracy() <= 0 || l.masteryAccuracy() > 100.0
                    || l.threeStarAccuracy() < l.masteryAccuracy() || l.threeStarAccuracy() > 100.0) {
                throw new IllegalStateException("Invalid pedagogical thresholds on lesson: " + l.id());
            }
            if (l.isCapstone() && (l.passAccuracy() < 95.0 || l.masteryAccuracy() < 95.0)) {
                throw new IllegalStateException("Capstone lesson must enforce >= 95.0 mastery threshold: " + l.id());
            }
            validateStagesAndBundle1Compliance(l);

            int nextOrder = lessonCountsByModule.getOrDefault(l.moduleId(), 0) + 1;
            if (l.orderInModule() != nextOrder) {
                throw new IllegalStateException("Expected orderInModule " + nextOrder + " for lesson " + l.id());
            }
            lessonCountsByModule.put(l.moduleId(), nextOrder);

            if (l.isCapstone()) {
                String existingCap = capstonesFoundByModule.put(l.moduleId(), l.id());
                if (existingCap != null) {
                    throw new IllegalStateException("Module " + l.moduleId() + " defines multiple capstones");
                }
                if (!l.id().equals(mod.capstoneLessonId())) {
                    throw new IllegalStateException("Module " + mod.id() + " capstone mismatch: expected "
                            + mod.capstoneLessonId() + " but found " + l.id());
                }
            }
        }

        // Verify all module capstones exist and match capstone-flagged lessons, and check prerequisites
        for (ModuleDefinition mod : catalog.modules()) {
            LessonDefinition capLesson = lessonMap.get(mod.capstoneLessonId());
            if (capLesson == null || !capLesson.isCapstone() || !mod.id().equals(capLesson.moduleId())) {
                throw new IllegalStateException("Invalid capstoneLessonId " + mod.capstoneLessonId() + " on module " + mod.id());
            }
            Integer count = lessonCountsByModule.get(mod.id());
            if (count == null || count < 1 || capLesson.orderInModule() != count) {
                throw new IllegalStateException("Capstone lesson must be the final lesson of module " + mod.id());
            }
        }

        for (LessonDefinition lesson : catalog.lessons()) {
            if (lesson.prerequisiteLessonId() != null) {
                LessonDefinition prereq = lessonMap.get(lesson.prerequisiteLessonId());
                if (prereq == null) {
                    throw new IllegalStateException(
                            "Invalid prerequisiteLessonId " + lesson.prerequisiteLessonId() + " on lesson " + lesson.id()
                    );
                }
                if (prereq.lessonNumber() >= lesson.lessonNumber()) {
                    throw new IllegalStateException("Lesson prerequisite cycle or forward reference on lesson " + lesson.id());
                }
            } else if (lesson.lessonNumber() != 1) {
                throw new IllegalStateException("Only lesson 1 may omit prerequisiteLessonId (violated by " + lesson.id() + ")");
            }
        }
    }

    private static void validateStagesAndBundle1Compliance(LessonDefinition lesson) {
        if (lesson.stages() != null) {
            if (lesson.stages().isEmpty()) {
                throw new IllegalStateException(
                        "Lesson stages array must not be empty when defined (use null for single-stage): " + lesson.id()
                );
            }
            for (int idx = 0; idx < lesson.stages().size(); idx++) {
                StageDefinition stage = lesson.stages().get(idx);
                if (stage.stageNumber() != idx + 1) {
                    throw new IllegalStateException(
                            "Expected continuous stageNumber " + (idx + 1) + " on lesson " + lesson.id()
                    );
                }
                if (stage.title() == null || stage.title().isBlank()) {
                    throw new IllegalStateException("Stage title must not be blank on lesson " + lesson.id());
                }
                if (stage.practiceText() == null || stage.practiceText().isBlank()) {
                    throw new IllegalStateException("Stage practiceText must not be blank on lesson " + lesson.id());
                }
                if (CurriculumCatalog.DEFAULT_LAYOUT_ID.equals(lesson.effectiveLayoutId())
                        && lesson.moduleNumber() == 4) {
                    assertCur03Bundle1Text(stage.practiceText(), lesson.id() + " stage " + stage.stageNumber());
                }
                if (stage.targetChords() != null) {
                    for (KeyChordSpec chord : stage.targetChords()) {
                        if (chord.key() == null || chord.key().isEmpty()) {
                            throw new IllegalStateException("Chord key must not be empty on lesson " + lesson.id());
                        }
                        if (chord.expectedHand() == null
                                || (!"left".equals(chord.expectedHand()) && !"right".equals(chord.expectedHand()))) {
                            throw new IllegalStateException(
                                    "Chord expectedHand must be left or right on lesson " + lesson.id()
                            );
                        }
                    }
                }
            }
        }

        if (CurriculumCatalog.DEFAULT_LAYOUT_ID.equals(lesson.effectiveLayoutId())
                && lesson.moduleNumber() == 4) {
            assertCur03Bundle1Text(lesson.practiceText(), lesson.id());
        }
    }

    private static void assertCur03Bundle1Text(String text, String sourceLabel) {
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            boolean supported = (ch >= 'a' && ch <= 'z')
                    || (ch >= 'A' && ch <= 'Z')
                    || (ch >= '0' && ch <= '9')
                    || ch == ' '
                    || ch == '\n'
                    || ".,;'\"/?!-_+=()[]&%:".indexOf(ch) >= 0;
            if (!supported) {
                throw new IllegalStateException(
                        "Unsupported CUR-03 Bundle 1 character '" + ch + "' in " + sourceLabel
                );
            }
        }
    }

    public String getCatalogVersion() {
        return catalogVersion;
    }

    public List<ModuleDefinition> getModules() {
        return modules;
    }

    public List<LessonDefinition> getLessons() {
        return lessons;
    }

    public LessonDefinition getLessonOrThrow(String lessonId) {
        LessonDefinition lesson = lessonsById.get(lessonId);
        if (lesson == null) {
            throw new ResourceNotFoundException("Unknown learning lesson ID: " + lessonId);
        }
        return lesson;
    }

    public Optional<ModuleDefinition> findModule(String moduleId) {
        return Optional.ofNullable(modulesById.get(moduleId));
    }

    public List<LessonDefinition> getLessonsUnlockedBy(String lessonId) {
        return dependentLessonsByPrerequisite.getOrDefault(lessonId, List.of());
    }
}
