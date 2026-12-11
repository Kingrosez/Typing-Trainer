package com.typingtrainer.developer.repository;

import com.typingtrainer.developer.entity.DeveloperSnippetEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeveloperSnippetRepository extends JpaRepository<DeveloperSnippetEntity, String> {
}
