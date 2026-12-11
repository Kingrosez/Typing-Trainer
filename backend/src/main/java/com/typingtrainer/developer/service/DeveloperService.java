package com.typingtrainer.developer.service;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.exception.ResourceNotFoundException;
import com.typingtrainer.developer.dto.DeveloperDtos.CreateDeveloperSnippetRequest;
import com.typingtrainer.developer.dto.DeveloperDtos.DeveloperSnippetDto;
import com.typingtrainer.developer.entity.DeveloperSnippetEntity;
import com.typingtrainer.developer.repository.DeveloperSnippetRepository;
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
public class DeveloperService {

    private static final Set<String> ALLOWED_LANGUAGES = Set.of(
            "typescript", "java", "python", "rust", "sql", "json"
    );

    private static final List<DeveloperSnippetDto> BUNDLED_SNIPPETS = List.of(
            new DeveloperSnippetDto(
                    "dev-ts-guard",
                    "TypeScript Discriminated Union Guard",
                    "typescript",
                    """
                    export type Result<T, E = Error> =
                      | { ok: true; value: T }
                      | { ok: false; error: E };

                    export function unwrapOr<T>(result: Result<T>, fallback: T): T {
                      if (result.ok) {
                        return result.value;
                      }
                      return fallback;
                    }""",
                    true,
                    null
            ),
            new DeveloperSnippetDto(
                    "dev-java-record",
                    "Java 21 Immutable Service Query",
                    "java",
                    """
                    public record SessionSummary(String id, double netWpm, double accuracy) {}

                    public List<SessionSummary> filterTop(List<SessionSummary> items) {
                        return items.stream()
                                .filter(item -> item.accuracy() >= 95.0)
                                .toList();
                    }""",
                    true,
                    null
            ),
            new DeveloperSnippetDto(
                    "dev-python-window",
                    "Python Sliding Window Cadence",
                    "python",
                    """
                    def moving_average(samples: list[float], window: int) -> list[float]:
                        if window <= 0 or len(samples) < window:
                            return []
                        prefix = sum(samples[:window])
                        out = [round(prefix / window, 2)]
                        for idx in range(window, len(samples)):
                            prefix += samples[idx] - samples[idx - window]
                            out.append(round(prefix / window, 2))
                        return out""",
                    true,
                    null
            ),
            new DeveloperSnippetDto(
                    "dev-rust-lifecycle",
                    "Rust Mutex State Guard",
                    "rust",
                    """
                    pub fn try_transition(state: &mut LifecycleState) -> Result<(), &'static str> {
                        match state {
                            LifecycleState::Idle => {
                                *state = LifecycleState::Starting;
                                Ok(())
                            }
                            _ => Err("invalid state transition"),
                        }
                    }""",
                    true,
                    null
            ),
            new DeveloperSnippetDto(
                    "dev-sql-analytics",
                    "SQLite Telemetry Aggregation",
                    "sql",
                    """
                    SELECT
                        key_char,
                        SUM(opportunities) AS total_attempts,
                        SUM(errors) AS total_errors
                    FROM key_telemetry
                    GROUP BY key_char
                    HAVING SUM(opportunities) >= 20
                    ORDER BY total_errors DESC;""",
                    true,
                    null
            ),
            new DeveloperSnippetDto(
                    "dev-json-config",
                    "Tauri Security Policy Config",
                    "json",
                    """
                    {
                      "productName": "Typing Trainer",
                      "offlineOnly": true,
                      "loopbackHost": "127.0.0.1",
                      "allowedOrigins": [
                        "http://tauri.localhost",
                        "https://tauri.localhost"
                      ]
                    }""",
                    true,
                    null
            )
    );

    private final DeveloperSnippetRepository snippetRepository;

    public DeveloperService(DeveloperSnippetRepository snippetRepository) {
        this.snippetRepository = snippetRepository;
    }

    @Transactional(readOnly = true)
    public List<DeveloperSnippetDto> listSnippets(String language) {
        String normLang = language != null && !language.isBlank()
                ? language.trim().toLowerCase(Locale.ROOT)
                : null;
        List<DeveloperSnippetDto> all = new ArrayList<>(BUNDLED_SNIPPETS);
        List<DeveloperSnippetEntity> custom = snippetRepository.findAll();
        if (custom != null) {
            custom.stream()
                    .sorted(Comparator.comparing(DeveloperSnippetEntity::getCreatedAt).reversed())
                    .map(this::toDto)
                    .forEach(all::add);
        }
        return all.stream()
                .filter(s -> normLang == null || s.language().equalsIgnoreCase(normLang))
                .toList();
    }

    @Transactional
    public DeveloperSnippetDto createSnippet(CreateDeveloperSnippetRequest request) {
        String title = sanitizeTitle(request.title());
        if (title.isEmpty()) {
            throw new IllegalArgumentException("Snippet title cannot be blank");
        }
        String language = request.language().trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_LANGUAGES.contains(language)) {
            throw new IllegalArgumentException("Unsupported developer snippet language: " + request.language());
        }
        String content = sanitizeCodeContent(request.content());
        if (content.length() < 10) {
            throw new IllegalArgumentException("Snippet content must be at least 10 characters");
        }
        DeveloperSnippetEntity saved = snippetRepository.save(new DeveloperSnippetEntity(
                "dev-custom-" + UUID.randomUUID(),
                title,
                language,
                content,
                Instant.now()
        ));
        return toDto(saved);
    }

    @Transactional
    public void deleteSnippet(String id) {
        boolean isBundled = BUNDLED_SNIPPETS.stream().anyMatch(s -> s.id().equals(id));
        if (isBundled) {
            throw new ConflictException("Bundled developer snippet cannot be deleted: " + id);
        }
        if (!snippetRepository.existsById(id)) {
            throw new ResourceNotFoundException("Custom developer snippet not found: " + id);
        }
        snippetRepository.deleteById(id);
    }

    private DeveloperSnippetDto toDto(DeveloperSnippetEntity entity) {
        return new DeveloperSnippetDto(
                entity.getId(),
                entity.getTitle(),
                entity.getLanguage(),
                entity.getContent(),
                false,
                entity.getCreatedAt()
        );
    }

    private String sanitizeTitle(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (!Character.isISOControl(ch)) {
                sb.append(ch);
            }
        }
        return sb.toString().trim();
    }

    private String sanitizeCodeContent(String raw) {
        String normalized = raw.replace("\r\n", "\n").replace("\r", "\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < normalized.length(); i++) {
            char ch = normalized.charAt(i);
            if (ch == '\n' || ch == '\t' || !Character.isISOControl(ch)) {
                sb.append(ch);
            }
        }
        return sb.toString().replaceAll("[ \\t]+$", "");
    }
}
