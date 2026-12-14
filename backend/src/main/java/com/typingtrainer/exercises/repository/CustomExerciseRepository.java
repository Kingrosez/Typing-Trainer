package com.typingtrainer.exercises.repository;

import com.typingtrainer.exercises.entity.CustomExerciseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomExerciseRepository extends JpaRepository<CustomExerciseEntity, String> {
}
