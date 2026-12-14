package com.typingtrainer.learning.curriculum;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.LessonDefinition;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.ModuleDefinition;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CurriculumRegistryTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void loadsCanonicalLessonsV1With4ModulesAnd32OrderedLessons() {
        CurriculumRegistry registry = new CurriculumRegistry(objectMapper);

        assertThat(registry.getCatalogVersion()).isEqualTo("1.0.0");
        assertThat(registry.getModules()).hasSize(4);
        assertThat(registry.getLessons()).hasSize(32);

        List<LessonDefinition> lessons = registry.getLessons();
        for (int i = 0; i < 32; i++) {
            LessonDefinition lesson = lessons.get(i);
            assertThat(lesson.lessonNumber()).isEqualTo(i + 1);
            assertThat(lesson.practiceText()).isNotBlank();
            assertThat(lesson.targetKeys()).isNotEmpty();
            if (i == 0) {
                assertThat(lesson.prerequisiteLessonId()).isNull();
            } else {
                assertThat(lesson.prerequisiteLessonId()).isEqualTo(lessons.get(i - 1).id());
            }
        }

        // Verify D5 module target WPMs and capstones (lessons 8, 16, 24, 32)
        assertThat(registry.getModules())
                .extracting(ModuleDefinition::targetWpm, ModuleDefinition::capstoneLessonId)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple(20.0, "MOD1_LES08"),
                        org.assertj.core.groups.Tuple.tuple(30.0, "MOD2_LES16"),
                        org.assertj.core.groups.Tuple.tuple(40.0, "MOD3_LES24"),
                        org.assertj.core.groups.Tuple.tuple(50.0, "MOD4_LES32")
                );
    }

    @Test
    void rejectsDuplicateLessonIds() {
        CurriculumCatalog valid = loadBaselineCatalog();
        List<LessonDefinition> badLessons = new ArrayList<>(valid.lessons());
        LessonDefinition dup = new LessonDefinition(
                badLessons.get(0).id(), 33, "MODULE_4", 4, 9, "Dup", "Obj",
                List.of("a"), false, "MOD4_LES32", 50.0, 90.0, 95.0, 98.0, "asdf"
        );
        badLessons.add(dup);

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", valid.modules(), badLessons)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Duplicate lesson ID");
    }

    @Test
    void rejectsInvalidPrerequisiteReference() {
        CurriculumCatalog valid = loadBaselineCatalog();
        List<LessonDefinition> badLessons = new ArrayList<>(valid.lessons());
        LessonDefinition target = badLessons.get(1);
        badLessons.set(1, new LessonDefinition(
                target.id(), target.lessonNumber(), target.moduleId(), target.moduleNumber(),
                target.orderInModule(), target.title(), target.learningObjective(),
                target.targetKeys(), target.isCapstone(), "NON_EXISTENT_LESSON",
                target.targetWpm(), target.passAccuracy(), target.masteryAccuracy(),
                target.threeStarAccuracy(), target.practiceText()
        ));

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", valid.modules(), badLessons)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Invalid prerequisiteLessonId");
    }

    @Test
    void rejectsForwardOrCyclicLessonPrerequisite() {
        CurriculumCatalog valid = loadBaselineCatalog();
        List<LessonDefinition> badLessons = new ArrayList<>(valid.lessons());
        LessonDefinition target = badLessons.get(1); // lesson 2 pointing forward to lesson 3
        badLessons.set(1, new LessonDefinition(
                target.id(), target.lessonNumber(), target.moduleId(), target.moduleNumber(),
                target.orderInModule(), target.title(), target.learningObjective(),
                target.targetKeys(), target.isCapstone(), badLessons.get(2).id(),
                target.targetWpm(), target.passAccuracy(), target.masteryAccuracy(),
                target.threeStarAccuracy(), target.practiceText()
        ));

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", valid.modules(), badLessons)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("prerequisite cycle or forward reference");
    }

    @Test
    void rejectsInvalidCapstoneReferenceOnModule() {
        CurriculumCatalog valid = loadBaselineCatalog();
        List<ModuleDefinition> badModules = new ArrayList<>(valid.modules());
        ModuleDefinition mod1 = badModules.get(0);
        badModules.set(0, new ModuleDefinition(
                mod1.id(), mod1.moduleNumber(), mod1.title(), mod1.description(),
                mod1.targetWpm(), mod1.masteryAccuracy(), "UNKNOWN_CAPSTONE", mod1.prerequisiteModuleId()
        ));

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", badModules, valid.lessons())))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("capstone mismatch");
    }

    @Test
    void enforcesModule4FiveStageStructureAndCur03Bundle1Compatibility() {
        CurriculumRegistry registry = new CurriculumRegistry(objectMapper);
        List<LessonDefinition> mod4Lessons = registry.getLessons().stream()
                .filter(l -> l.moduleNumber() == 4)
                .toList();
        assertThat(mod4Lessons).hasSize(8);

        for (LessonDefinition lesson : mod4Lessons) {
            assertThat(lesson.effectiveLayoutId()).isEqualTo(CurriculumCatalog.DEFAULT_LAYOUT_ID);
            assertThat(lesson.stages()).isNotNull().hasSize(5);
            assertThat(lesson.practiceText().length()).isGreaterThanOrEqualTo(145);
            assertThat(lesson.practiceText()).doesNotContain("#", ">", "<");
        }

        List<LessonDefinition> mod1To3 = registry.getLessons().stream()
                .filter(l -> l.moduleNumber() < 4)
                .toList();
        assertThat(mod1To3).hasSize(24);
        assertThat(mod1To3).allSatisfy(l -> assertThat(l.stages()).isNull());
    }

    @Test
    void rejectsEmptyStagesArrayAndUnsupportedBundle1CharactersInModule4() {
        CurriculumCatalog valid = loadBaselineCatalog();
        List<LessonDefinition> emptyStageLessons = new ArrayList<>(valid.lessons());
        LessonDefinition target = emptyStageLessons.get(24); // MOD4_LES25
        emptyStageLessons.set(24, new LessonDefinition(
                target.id(), target.lessonNumber(), target.moduleId(), target.moduleNumber(),
                target.orderInModule(), target.title(), target.learningObjective(),
                target.targetKeys(), target.isCapstone(), target.prerequisiteLessonId(),
                target.targetWpm(), target.passAccuracy(), target.masteryAccuracy(),
                target.threeStarAccuracy(), target.practiceText(), target.layoutId(), List.of()
        ));

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", valid.modules(), emptyStageLessons)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("stages array must not be empty");

        List<LessonDefinition> unsupportedCharLessons = new ArrayList<>(valid.lessons());
        unsupportedCharLessons.set(24, new LessonDefinition(
                target.id(), target.lessonNumber(), target.moduleId(), target.moduleNumber(),
                target.orderInModule(), target.title(), target.learningObjective(),
                target.targetKeys(), target.isCapstone(), target.prerequisiteLessonId(),
                target.targetWpm(), target.passAccuracy(), target.masteryAccuracy(),
                target.threeStarAccuracy(), "Unsupported # and > symbols", target.layoutId(), target.stages()
        ));

        assertThatThrownBy(() -> CurriculumRegistry.validateCatalog(
                new CurriculumCatalog("1.0.0", valid.modules(), unsupportedCharLessons)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Unsupported CUR-03 Bundle 1 character");
    }

    private CurriculumCatalog loadBaselineCatalog() {
        CurriculumRegistry registry = new CurriculumRegistry(objectMapper);
        return new CurriculumCatalog(registry.getCatalogVersion(), registry.getModules(), registry.getLessons());
    }
}
