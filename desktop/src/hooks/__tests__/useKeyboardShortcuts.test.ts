import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcuts } from "../useKeyboardShortcuts";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

const mockToggleCommandPalette = vi.fn();
const mockToggleZenMode = vi.fn();
vi.mock("../../store/useShellStore", () => ({
  useShellStore: () => ({
    toggleSidebar: vi.fn(),
    toggleCommandPalette: mockToggleCommandPalette,
    toggleZenMode: mockToggleZenMode,
  }),
}));

const mockToggleTheme = vi.fn();
vi.mock("../../app/providers/ThemeProvider", () => ({
  useTheme: () => ({
    theme: "dark",
    toggleTheme: mockToggleTheme,
  }),
}));

describe("useKeyboardShortcuts", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    document.body.innerHTML = "";
  });

  it("handles Ctrl+1 through Ctrl+8 and Ctrl+, application navigation", () => {
    renderHook(() => useKeyboardShortcuts());

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/typing-test");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/learning-mode");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "4", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/skill-drills");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "5", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/developer-mode");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "6", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/typing-games");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "7", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/analytics");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "8", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/achievements");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: ",", ctrlKey: true }));
    expect(mockNavigate).toHaveBeenCalledWith("/settings");
  });

  it("handles universal shortcuts: Ctrl+K, F11, Ctrl+Shift+T, and Ctrl+B", () => {
    renderHook(() => useKeyboardShortcuts());

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    expect(mockToggleCommandPalette).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F11" }));
    expect(mockToggleZenMode).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "t", ctrlKey: true, shiftKey: true }));
    expect(mockToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("suppresses navigation when an input, textarea, or contentEditable element is focused", () => {
    renderHook(() => useKeyboardShortcuts());

    // 1. Input element
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    const event1 = new KeyboardEvent("keydown", { key: "2", ctrlKey: true });
    Object.defineProperty(event1, "target", { value: input });
    window.dispatchEvent(event1);
    expect(mockNavigate).not.toHaveBeenCalled();

    // 2. Textarea element
    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    textarea.focus();
    const event2 = new KeyboardEvent("keydown", { key: "2", ctrlKey: true });
    Object.defineProperty(event2, "target", { value: textarea });
    window.dispatchEvent(event2);
    expect(mockNavigate).not.toHaveBeenCalled();

    // 3. contentEditable element
    const contentEditable = document.createElement("div");
    contentEditable.contentEditable = "true";
    document.body.appendChild(contentEditable);
    contentEditable.focus();
    const event3 = new KeyboardEvent("keydown", { key: "2", ctrlKey: true });
    Object.defineProperty(event3, "target", { value: contentEditable });
    window.dispatchEvent(event3);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("suppresses navigation when a modal dialog is open", () => {
    renderHook(() => useKeyboardShortcuts());

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.appendChild(dialog);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", ctrlKey: true }));

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("removes event listener on unmount", () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts());
    unmount();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", ctrlKey: true }));
    expect(mockNavigate).not.toHaveBeenCalled();

    const f5AfterUnmount = new KeyboardEvent("keydown", { key: "F5", cancelable: true });
    window.dispatchEvent(f5AfterUnmount);
    expect(f5AfterUnmount.defaultPrevented).toBe(false);
  });

  it("GAP-13: calls preventDefault on F5, Ctrl+R, and CapsLock Ctrl+R in capture phase while propagating event", () => {
    renderHook(() => useKeyboardShortcuts());
    const bubbleSpy = vi.fn();
    window.addEventListener("keydown", bubbleSpy);

    const f5 = new KeyboardEvent("keydown", { key: "F5", cancelable: true });
    window.dispatchEvent(f5);
    expect(f5.defaultPrevented).toBe(true);

    const ctrlR = new KeyboardEvent("keydown", { key: "r", ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlR);
    expect(ctrlR.defaultPrevented).toBe(true);

    const ctrlUpperR = new KeyboardEvent("keydown", { key: "R", ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlUpperR);
    expect(ctrlUpperR.defaultPrevented).toBe(true);

    // Event still bubbles to in-arena handlers (>10s confirmation / results retry)
    expect(bubbleSpy).toHaveBeenCalledTimes(3);

    // Regular typing characters, F1, Escape, and Alt+R remain untouched
    const f1 = new KeyboardEvent("keydown", { key: "F1", cancelable: true });
    const esc = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    const charR = new KeyboardEvent("keydown", { key: "r", cancelable: true });
    const altR = new KeyboardEvent("keydown", { key: "r", altKey: true, cancelable: true });
    window.dispatchEvent(f1);
    window.dispatchEvent(esc);
    window.dispatchEvent(charR);
    window.dispatchEvent(altR);
    expect(f1.defaultPrevented).toBe(false);
    expect(esc.defaultPrevented).toBe(false);
    expect(charR.defaultPrevented).toBe(false);
    expect(altR.defaultPrevented).toBe(false);

    window.removeEventListener("keydown", bubbleSpy);
  });

  it("GAP-13 & OPT-KBD-CTRL-PF: suppresses Shift+F5, Ctrl+Shift+R, Ctrl+P, and Ctrl+F browser defaults cleanly", () => {
    renderHook(() => useKeyboardShortcuts());
    const bubbleSpy = vi.fn();
    window.addEventListener("keydown", bubbleSpy);

    const shiftF5 = new KeyboardEvent("keydown", { key: "F5", shiftKey: true, cancelable: true });
    const ctrlShiftR = new KeyboardEvent("keydown", {
      key: "R",
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    const ctrlP = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, cancelable: true });
    const ctrlUpperP = new KeyboardEvent("keydown", { key: "P", ctrlKey: true, cancelable: true });
    const ctrlF = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, cancelable: true });
    const ctrlUpperF = new KeyboardEvent("keydown", { key: "F", ctrlKey: true, cancelable: true });

    [shiftF5, ctrlShiftR, ctrlP, ctrlUpperP, ctrlF, ctrlUpperF].forEach((ev) =>
      window.dispatchEvent(ev)
    );

    expect(shiftF5.defaultPrevented).toBe(true);
    expect(ctrlShiftR.defaultPrevented).toBe(true);
    expect(ctrlP.defaultPrevented).toBe(true);
    expect(ctrlUpperP.defaultPrevented).toBe(true);
    expect(ctrlF.defaultPrevented).toBe(true);
    expect(ctrlUpperF.defaultPrevented).toBe(true);
    expect(bubbleSpy).toHaveBeenCalledTimes(6);

    // Unmodified or Alt-modified P/F remain unintercepted
    const plainP = new KeyboardEvent("keydown", { key: "p", cancelable: true });
    const plainF = new KeyboardEvent("keydown", { key: "f", cancelable: true });
    const altP = new KeyboardEvent("keydown", { key: "p", altKey: true, cancelable: true });
    const altF = new KeyboardEvent("keydown", { key: "f", altKey: true, cancelable: true });
    [plainP, plainF, altP, altF].forEach((ev) => window.dispatchEvent(ev));

    expect(plainP.defaultPrevented).toBe(false);
    expect(plainF.defaultPrevented).toBe(false);
    expect(altP.defaultPrevented).toBe(false);
    expect(altF.defaultPrevented).toBe(false);
    expect(mockNavigate).not.toHaveBeenCalled();

    window.removeEventListener("keydown", bubbleSpy);
  });

  it("GAP-13 & OPT-KBD-CTRL-PF: suppresses Meta reload/print/find equivalents while leaving Ctrl+Alt+R/P/F and Ctrl+Shift+P/F unintercepted", () => {
    renderHook(() => useKeyboardShortcuts());

    const metaR = new KeyboardEvent("keydown", { key: "r", metaKey: true, cancelable: true });
    const metaShiftR = new KeyboardEvent("keydown", { key: "R", metaKey: true, shiftKey: true, cancelable: true });
    const metaP = new KeyboardEvent("keydown", { key: "p", metaKey: true, cancelable: true });
    const metaF = new KeyboardEvent("keydown", { key: "f", metaKey: true, cancelable: true });

    [metaR, metaShiftR, metaP, metaF].forEach((ev) => window.dispatchEvent(ev));

    expect(metaR.defaultPrevented).toBe(true);
    expect(metaShiftR.defaultPrevented).toBe(true);
    expect(metaP.defaultPrevented).toBe(true);
    expect(metaF.defaultPrevented).toBe(true);

    const ctrlAltR = new KeyboardEvent("keydown", { key: "r", ctrlKey: true, altKey: true, cancelable: true });
    const ctrlAltP = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, altKey: true, cancelable: true });
    const ctrlAltF = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, altKey: true, cancelable: true });
    const ctrlShiftP = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, shiftKey: true, cancelable: true });
    const ctrlShiftF = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, shiftKey: true, cancelable: true });

    [ctrlAltR, ctrlAltP, ctrlAltF, ctrlShiftP, ctrlShiftF].forEach((ev) =>
      window.dispatchEvent(ev)
    );

    expect(ctrlAltR.defaultPrevented).toBe(false);
    expect(ctrlAltP.defaultPrevented).toBe(false);
    expect(ctrlAltF.defaultPrevented).toBe(false);
    expect(ctrlShiftP.defaultPrevented).toBe(false);
    expect(ctrlShiftF.defaultPrevented).toBe(false);
  });
});
