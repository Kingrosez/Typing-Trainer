package com.typingtrainer.exercises.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "custom_exercises")
public class CustomExerciseEntity {

    @Id
    @Column(name = "id", nullable = false, unique = true)
    private String id;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "category", nullable = false)
    private String category;

    @Column(name = "level", nullable = false)
    private String level;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "language", nullable = false)
    private String language;

    @Column(name = "tags_json", nullable = false, columnDefinition = "TEXT")
    private String tagsJson;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "created_at", nullable = false, columnDefinition = "TEXT")
    private Instant createdAt;

    protected CustomExerciseEntity() {
        // JPA
    }

    public CustomExerciseEntity(
            String id,
            String title,
            String category,
            String level,
            String content,
            String language,
            String tagsJson,
            Instant createdAt
    ) {
        this.id = id;
        this.title = title;
        this.category = category;
        this.level = level;
        this.content = content;
        this.language = language;
        this.tagsJson = tagsJson;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public String getLevel() { return level; }
    public String getContent() { return content; }
    public String getLanguage() { return language; }
    public String getTagsJson() { return tagsJson; }
    public Instant getCreatedAt() { return createdAt; }
}
