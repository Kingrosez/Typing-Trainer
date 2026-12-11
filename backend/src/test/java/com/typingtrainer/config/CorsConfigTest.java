package com.typingtrainer.config;

import com.typingtrainer.HealthController;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.lang.reflect.Field;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CorsConfigTest {

    private final CorsConfig corsConfig = new CorsConfig();

    @ParameterizedTest
    @ValueSource(strings = {
            "http://tauri.localhost",
            "https://tauri.localhost",
            "tauri://localhost",
            "http://localhost:1420",
            "http://127.0.0.1:1420"
    })
    @DisplayName("Allows approved Tauri v2 and local dev origins on /api/v1/health")
    void shouldAllowApprovedOrigins(String origin) throws Exception {
        CorsFilter filter = corsConfig.corsFilter();
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new HealthController())
                .addFilters(filter)
                .build();

        mockMvc.perform(get("/api/v1/health").header("Origin", origin))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origin))
                .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"));
    }

    @Test
    @DisplayName("Rejects disallowed external origin and avoids wildcard configuration")
    void shouldRejectDisallowedOriginAndAvoidWildcards() throws Exception {
        CorsFilter filter = corsConfig.corsFilter();

        Field configSourceField = CorsFilter.class.getDeclaredField("configSource");
        configSourceField.setAccessible(true);
        UrlBasedCorsConfigurationSource source = (UrlBasedCorsConfigurationSource) configSourceField.get(filter);
        CorsConfiguration cors = source.getCorsConfigurations().get("/**");

        assertThat(cors).isNotNull();
        assertThat(cors.getAllowedOrigins()).containsExactlyInAnyOrder(
                "http://localhost:1420",
                "http://127.0.0.1:1420",
                "tauri://localhost",
                "http://tauri.localhost",
                "https://tauri.localhost"
        );
        assertThat(cors.getAllowedOrigins()).doesNotContain("*");
        assertThat(cors.getAllowCredentials()).isFalse();

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/health");
        request.addHeader("Origin", "https://evil.example.com");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(403);
        assertThat(response.getHeader("Access-Control-Allow-Origin")).isNull();
    }
}
