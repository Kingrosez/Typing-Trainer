import { useEffect } from "react";
import { useShellStore } from "../../store/useShellStore";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import { useBackendHealth } from "../../hooks/useBackendHealth";
import { BackendHealthContext } from "../../hooks/backendHealthContext";
import { useTheme } from "../../app/providers/ThemeProvider";
import { apiClient } from "../../services/api/apiClient";
import { drainOutbox } from "../../services/api/outboxService";
import { Titlebar } from "./Titlebar";
import { Sidebar } from "./Sidebar";
import { TopUtilityBar } from "./TopUtilityBar";
import { StatusBar } from "./StatusBar";
import { CommandPalette } from "./CommandPalette";
import { ErrorBoundary } from "./ErrorBoundary";
import { Outlet, useLocation } from "react-router-dom";

export function AppShell() {
  const location = useLocation();
  const { isSidebarCollapsed, toggleSidebar, zenMode, hydrateFromBackend, refreshOutboxCount } =
    useShellStore();
  const { setTheme } = useTheme();
  const backendHealth = useBackendHealth();

  // Initialize global desktop keyboard shortcuts
  useKeyboardShortcuts();

  // Hydrate persisted settings/user status & auto-drain CL-04 outbox once backend is Online
  useEffect(() => {
    void refreshOutboxCount();
    if (backendHealth.state === "Online" && apiClient.isConnected()) {
      const onDashboard = location.pathname === "/" || location.pathname === "/dashboard";
      void drainOutbox().then((report) => {
        useShellStore.getState().setPendingOutboxCount(report.remainingCount);
        return hydrateFromBackend(setTheme, { skipDashboardFetch: onDashboard });
      });
    }
  }, [backendHealth.state, hydrateFromBackend, location.pathname, refreshOutboxCount, setTheme]);

  return (
    <BackendHealthContext.Provider value={backendHealth}>
      <div className="flex flex-col h-screen w-screen bg-background text-foreground overflow-hidden font-sans select-none antialiased">
        {/* 01. Custom Native Windows Titlebar */}
        <Titlebar />

        {/* 02. Body Region (Sidebar + Main Workspace) */}
        <div className="flex flex-1 overflow-hidden relative">
          {/* Navigation Sidebar (hidden in Zen Mode) */}
          {!zenMode && (
            <Sidebar
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={toggleSidebar}
            />
          )}

          {/* 03. Main Viewport */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
            {/* Top Utility Bar (Breadcrumbs & Toggles) */}
            {!zenMode && <TopUtilityBar />}

            {/* Central Stage Canvas */}
            <main className="flex-1 overflow-y-auto px-6 py-6 focus:outline-hidden">
              <div className="max-w-[1200px] mx-auto w-full">
                <ErrorBoundary>
                  <Outlet />
                </ErrorBoundary>
              </div>
            </main>

            {/* Bottom Persistent Status Bar */}
            {!zenMode && <StatusBar />}
          </div>
        </div>

        {/* 04. Command Palette Overlay (Ctrl+K) */}
        <CommandPalette />
      </div>
    </BackendHealthContext.Provider>
  );
}

export default AppShell;
