package com.typingtrainer.settings.controller;

import com.typingtrainer.settings.dto.AppSettingsDto;
import com.typingtrainer.settings.dto.DatabaseBackupResponse;
import com.typingtrainer.settings.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/settings")
@Validated
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<AppSettingsDto> getSettings() {
        return ResponseEntity.ok(settingsService.getSettings());
    }

    @PutMapping
    public ResponseEntity<AppSettingsDto> updateSettings(@Valid @RequestBody AppSettingsDto request) {
        return ResponseEntity.ok(settingsService.updateSettings(request));
    }

    @PostMapping("/backup")
    public ResponseEntity<DatabaseBackupResponse> createBackup() {
        return ResponseEntity.status(HttpStatus.CREATED).body(settingsService.createBackup());
    }

    @GetMapping("/backups")
    public ResponseEntity<List<DatabaseBackupResponse>> listBackups() {
        return ResponseEntity.ok(settingsService.listBackups());
    }
}
