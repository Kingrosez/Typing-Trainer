import { describe, it, expect, vi, beforeEach } from "vitest";
import { sessionService } from "../sessionService";
import { apiClient } from "../apiClient";
import type { PagedResponse, TypingSessionResponse } from "../types";

vi.mock("../apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("sessionService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches paginated sessions with default parameters", async () => {
    const mockPagedData: PagedResponse<TypingSessionResponse> = {
      items: [
        {
          id: "sess-1",
          grossWpm: 70.0,
          netWpm: 65.0,
          accuracy: 96.0,
          totalErrors: 2,
          rawCharacters: 350,
          correctCharacters: 336,
          durationSeconds: 60.0,
          passage: "Sample",
          completedAt: "2026-11-20T10:00:00Z",
          sessionMode: "TYPING_TEST",
          xpEarned: 35,
          isOfficialBenchmark: true,
        },
      ],
      page: 0,
      size: 5,
      totalItems: 1,
      totalPages: 1,
    };

    vi.mocked(apiClient.get).mockResolvedValue(mockPagedData);

    const result = await sessionService.getRecentSessions();

    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/v1/sessions?page=0&size=5&sort=completedAt%2Cdesc",
      { requiresAuth: true }
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.sessionMode).toBe("TYPING_TEST");
    expect(result.items[0]?.xpEarned).toBe(35);
  });

  it("passes custom page and size parameters correctly", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      items: [],
      page: 2,
      size: 10,
      totalItems: 25,
      totalPages: 3,
    });

    const result = await sessionService.getRecentSessions(2, 10, "netWpm,desc");

    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/v1/sessions?page=2&size=10&sort=netWpm%2Cdesc",
      { requiresAuth: true }
    );
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(3);
  });

  it("submits session with client request data", async () => {
    const mockRequest = {
      sessionId: "123e4567-e89b-12d3-a456-426614174000",
      grossWpm: 75.0,
      netWpm: 70.0,
      accuracy: 97.5,
      totalErrors: 2,
      rawCharacters: 375,
      correctCharacters: 365,
      durationSeconds: 60.0,
      passage: "The quick brown fox",
      sessionMode: "TYPING_TEST",
      testDurationTarget: 60,
      corpusType: "common",
      pauseCount: 0,
      cumulativePauseSeconds: 0,
      keyTelemetry: [
        { keyChar: "a", opportunities: 10, errors: 0, totalLatencyMs: 1500 },
      ],
      telemetryOverflow: false,
    };

    const mockResponse: TypingSessionResponse = {
      id: "123e4567-e89b-12d3-a456-426614174000",
      grossWpm: 75.0,
      netWpm: 70.0,
      accuracy: 97.5,
      totalErrors: 2,
      rawCharacters: 375,
      correctCharacters: 365,
      durationSeconds: 60.0,
      passage: "The quick brown fox",
      completedAt: "2026-11-24T10:00:00Z",
      sessionMode: "TYPING_TEST",
      xpEarned: 35,
      isOfficialBenchmark: true,
    };

    vi.mocked(apiClient.post).mockResolvedValue(mockResponse);

    const result = await sessionService.submitSession(mockRequest);

    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/v1/sessions",
      mockRequest,
      { requiresAuth: true }
    );
    expect(result.id).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(result.isOfficialBenchmark).toBe(true);
  });
});
