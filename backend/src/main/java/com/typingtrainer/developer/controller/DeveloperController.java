package com.typingtrainer.developer.controller;

import com.typingtrainer.developer.dto.DeveloperDtos.CreateDeveloperSnippetRequest;
import com.typingtrainer.developer.dto.DeveloperDtos.DeveloperSnippetDto;
import com.typingtrainer.developer.service.DeveloperService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/developer/snippets")
@Validated
public class DeveloperController {

    private final DeveloperService developerService;

    public DeveloperController(DeveloperService developerService) {
        this.developerService = developerService;
    }

    @GetMapping
    public ResponseEntity<List<DeveloperSnippetDto>> listSnippets(
            @RequestParam(required = false) String language
    ) {
        return ResponseEntity.ok(developerService.listSnippets(language));
    }

    @PostMapping
    public ResponseEntity<DeveloperSnippetDto> createSnippet(
            @Valid @RequestBody CreateDeveloperSnippetRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(developerService.createSnippet(request));
    }

    @DeleteMapping("/{snippetId}")
    public ResponseEntity<Void> deleteSnippet(@PathVariable String snippetId) {
        developerService.deleteSnippet(snippetId);
        return ResponseEntity.noContent().build();
    }
}
