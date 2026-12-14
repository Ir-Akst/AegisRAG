import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Shield,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { AegisAccessBrandCard, AegisCompactLogo } from "../assets/BrandLogo";
import { Button, Dropdown, Input, Modal, StatusBadge, ToastViewport } from "../components";
import { useAppContext } from "../app/AppContext";
import { findNavByPath, NAV_ITEMS, NAV_SECTIONS } from "../app/navigation";
import type { ThemeMode } from "../types/ui";
import { cn } from "../utils/cn";
import { formatTimestamp } from "../utils/formatters";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    apiToken,
    setApiToken,
    connectionState,
    connectionError,
    lastUpdated,
    isRefreshing,
    demoMode,
    setDemoMode,
    health,
    refreshTelemetry,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    themeMode,
    setThemeMode,
    toasts,
    dismissToast,
    pushToast,
  } = useAppContext();

  const location = useLocation();
  const activeNav = findNavByPath(location.pathname);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return globalThis.localStorage?.getItem("aegisrag_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [tokenDraft, setTokenDraft] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [dismissedTokenBanner, setDismissedTokenBanner] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        globalThis.localStorage?.setItem("aegisrag_sidebar_collapsed", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const connStatus = (() => {
    if (connectionState === "connected") {
      return { label: "Backend connected", dotColor: "var(--success-dot)" };
    }
    if (connectionState === "degraded") {
      return { label: "Backend degraded", dotColor: "var(--warning-dot)" };
    }
    if (connectionState === "checking") {
      return { label: "Connecting…", dotColor: "var(--info-dot)" };
    }
    return { label: "Backend offline", dotColor: "var(--danger-dot)" };
  })();

  const handleSaveToken = () => {
    const trimmed = tokenDraft.trim();
    setApiToken(trimmed);
    setTokenDraft("");
    setShowToken(false);
    setAccessModalOpen(false);
    pushToast(trimmed ? "Operator token updated" : "Operator token cleared", {
      description: trimmed
        ? "Bearer token stored in sessionStorage for this tab."
        : "Bearer token removed from sessionStorage.",
      tone: "info",
    });
    void refreshTelemetry();
  };

  const handleClearToken = () => {
    setTokenDraft("");
    setApiToken("");
    setShowToken(false);
    setAccessModalOpen(false);
    pushToast("Operator token cleared", {
      description: "Bearer token removed from sessionStorage.",
      tone: "info",
    });
    void refreshTelemetry();
  };

  const renderNavLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
      {NAV_SECTIONS.map((section) => {
        const items = NAV_ITEMS.filter((i) => i.section === section);
        return (
          <div key={section} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]">
                {section}
              </div>
            )}
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 h-8 px-2.5 rounded-[6px] text-[13px] transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                      collapsed && "justify-center px-2",
                      isActive
                        ? "bg-[var(--accent-soft)] text-[var(--navy)] font-medium border-l-2 border-[var(--accent)] rounded-l-none"
                        : "text-[var(--text-2)] font-normal hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                    )
                  }
                >
                  <Icon
                    className="w-4 h-4 shrink-0"
                    strokeWidth={1.75}
                    style={item.stageColor ? { color: item.stageColor } : undefined}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)] overflow-x-clip">
      {/* Desktop Sidebar (240px) */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen transition-[width] duration-150",
          sidebarCollapsed ? "w-[60px]" : "w-[240px]"
        )}
      >
        <div
          className={cn(
            "h-12 px-3 border-b border-[var(--border)] flex items-center shrink-0",
            sidebarCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <AegisCompactLogo collapsed={sidebarCollapsed} subtitle="RAG Security Platform" />
        </div>

        {renderNavLinks(sidebarCollapsed)}

        {/* Plain Footer Row */}
        <div className="px-3 py-2.5 border-t border-[var(--border)] shrink-0">
          <button
            type="button"
            onClick={() => {
              setTokenDraft("");
              setShowToken(false);
              setAccessModalOpen(true);
            }}
            className={cn(
              "w-full flex items-center gap-2.5 py-1 text-left rounded-[6px] hover:bg-[var(--surface-2)] transition-colors duration-150 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
              sidebarCollapsed ? "justify-center px-0" : "px-1.5"
            )}
            title="Operator Session & API Access"
          >
            <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-semibold bg-[var(--neutral-soft)] text-[var(--text)]">
              OP
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[var(--text-2)] truncate">
                  Security Operator
                </span>
                <span className="text-[11px] font-mono text-[var(--text-3)] shrink-0">
                  v1.0.0
                </span>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          style={{ backgroundColor: "var(--backdrop)" }}
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[240px] max-w-[85vw] h-full flex flex-col border-r border-[var(--border)] bg-[var(--surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-12 px-3 border-b border-[var(--border)] flex items-center justify-between">
              <AegisCompactLogo subtitle="RAG Security Platform" />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1 rounded-[4px] text-[var(--text-3)] hover:bg-[var(--surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            {renderNavLinks(false, () => setMobileNavOpen(false))}
            <div className="px-3 py-2.5 border-t border-[var(--border)] text-[11px] font-mono flex items-center justify-between text-[var(--text-3)]">
              <span>AegisRAG</span>
              <span>v1.0.0</span>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (48px) — Breadcrumb left, minimal controls right */}
        <header className="sticky top-0 z-30 h-12 px-4 lg:px-6 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-3)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[13px] min-w-0"
            >
              <span className="text-[var(--text-3)] hidden sm:inline">AegisRAG</span>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-3)] hidden sm:inline" strokeWidth={1.75} />
              <span className="text-[var(--text-2)] hidden md:inline">{activeNav.section}</span>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-3)] hidden md:inline" strokeWidth={1.75} />
              <span className="font-medium text-[var(--text)] truncate">{activeNav.label}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Minimal Backend Status Dot + Text */}
            <div
              title={
                connectionError
                  ? `Backend unreachable: ${connectionError}`
                  : lastUpdated
                    ? `Last checked ${formatTimestamp(lastUpdated)}`
                    : "Checking backend connectivity"
              }
              className="inline-flex items-center gap-1.5 px-2 text-[12px] text-[var(--text-2)]"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: connStatus.dotColor }}
              />
              <span className="hidden sm:inline">{connStatus.label}</span>
            </div>

            {/* Refresh Icon Button */}
            <button
              type="button"
              onClick={() => void refreshTelemetry()}
              disabled={isRefreshing}
              aria-label="Refresh live backend telemetry"
              title="Refresh telemetry"
              className="h-8 w-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} strokeWidth={1.75} />
            </button>

            {/* Notifications Dropdown */}
            <Dropdown
              widthClass="w-80"
              trigger={
                <span
                  className="relative h-8 w-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer"
                  title="Security Notifications"
                >
                  <Bell className="w-4 h-4" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--danger-dot)]" />
                  )}
                </span>
              }
            >
              {() => (
                <div className="space-y-2 p-1">
                  <div className="flex items-center justify-between px-1.5 py-1">
                    <span className="text-[12px] font-semibold text-[var(--text)]">
                      Console Events
                    </span>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="py-5 px-3 text-center text-[12px] rounded-[6px] bg-[var(--surface-2)] text-[var(--text-2)]">
                      No console events recorded yet.
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-1.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "rounded-[6px] border border-[var(--border)] p-2 text-[12px] space-y-0.5",
                            n.read ? "bg-[var(--surface)]" : "bg-[var(--surface-2)]"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--text)]">{n.title}</span>
                            <StatusBadge label={n.source || "Event"} tone={n.tone} dot={false} />
                          </div>
                          <p className="m-0 text-[12px] text-[var(--text-2)]">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Dropdown>

            {/* Theme Icon Button */}
            <Dropdown
              widthClass="w-44"
              trigger={
                <span
                  className="h-8 w-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer"
                  title="Switch theme"
                >
                  {themeMode === "dark" ? (
                    <Moon className="w-4 h-4" strokeWidth={1.75} />
                  ) : themeMode === "system" ? (
                    <Monitor className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Sun className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </span>
              }
            >
              {(close) => (
                <div className="space-y-0.5">
                  <div className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]">
                    Appearance
                  </div>
                  {(
                    [
                      { id: "light", label: "Light", icon: Sun },
                      { id: "dark", label: "Dark", icon: Moon },
                      { id: "system", label: "System", icon: Monitor },
                    ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = themeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setThemeMode(opt.id);
                          close();
                        }}
                        className={cn(
                          "w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] text-[13px] cursor-pointer",
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--navy)] font-medium"
                            : "text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Dropdown>

            {/* User Avatar Menu (holds Operator info + Preview Mode toggle) */}
            <Dropdown
              widthClass="w-64"
              trigger={
                <span
                  className="h-8 w-8 rounded-full inline-flex items-center justify-center border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-[11px] font-semibold cursor-pointer hover:border-[var(--border-strong)]"
                  title="Operator & Session Settings"
                >
                  OP
                </span>
              }
            >
              {(close) => (
                <div className="space-y-1 p-1">
                  <div className="px-2 py-1.5 border-b border-[var(--border)]">
                    <div className="text-[13px] font-semibold text-[var(--text)]">
                      Security Operator
                    </div>
                    <div className="text-[12px] text-[var(--text-2)]">
                      Auth: {health?.auth_mode || "backend offline"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      setTokenDraft("");
                      setShowToken(false);
                      setAccessModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[4px] text-[13px] text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} />
                    <span>API Bearer Token</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      const next = !demoMode;
                      setDemoMode(next);
                      pushToast(
                        next ? "Preview fixtures enabled" : "Returned to live backend",
                        {
                          description: next
                            ? "Displaying isolated frontend preview fixtures."
                            : "Showing live backend status and telemetry.",
                          tone: next ? "warn" : "info",
                        }
                      );
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[4px] text-[13px] text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} />
                      <span>Preview Fixtures</span>
                    </span>
                    <StatusBadge
                      label={demoMode ? "ON" : "OFF"}
                      tone={demoMode ? "warn" : "muted"}
                      dot={false}
                    />
                  </button>
                </div>
              )}
            </Dropdown>
          </div>
        </header>

        {/* Preview Fixtures Notice (calm inline bar) */}
        {demoMode && (
          <div className="px-6 py-2 border-b border-[var(--border)] bg-[var(--warning-soft)] text-[var(--warning)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>
                <strong>Preview Mode:</strong> Showing static frontend fixtures, not live backend telemetry.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className="font-medium underline cursor-pointer text-[var(--warning)]"
            >
              Return to live
            </button>
          </div>
        )}

        {/* Bearer Token Required Notice (slim dismissible bar, high contrast in light & dark) */}
        {!demoMode &&
          !dismissedTokenBanner &&
          connectionState === "connected" &&
          health?.auth_mode === "token_required" &&
          !apiToken.trim() && (
            <div className="px-4 lg:px-6 py-2 border-b border-[var(--border)] border-l-2 border-l-[var(--stage-g1)] bg-[var(--info-soft)] text-[var(--text)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound className="w-4 h-4 shrink-0 text-[var(--stage-g1)]" strokeWidth={1.75} />
                <span>
                  Backend connected in production mode — enter your API Bearer Token to view metrics and run checks.
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setTokenDraft("");
                    setShowToken(false);
                    setAccessModalOpen(true);
                  }}
                  className="font-medium underline cursor-pointer text-[var(--accent)]"
                >
                  Enter API Token
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedTokenBanner(true)}
                  aria-label="Dismiss token notice"
                  className="p-0.5 rounded-[4px] text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          )}

        {/* Main Content (24px padding, ~1100px max reading width) */}
        <main className="flex-1 p-6 max-w-[1100px] w-full mx-auto">{children}</main>
      </div>

      {/* Operator Access & Token Modal */}
      <Modal
        open={accessModalOpen}
        onClose={() => {
          setAccessModalOpen(false);
          setTokenDraft("");
          setShowToken(false);
        }}
        title="Operator Access & API Authentication"
        subtitle="Configure Bearer authentication for protected backend endpoints."
        footer={
          <>
            {apiToken.trim() && (
              <Button variant="ghost" onClick={handleClearToken}>
                Clear
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                setAccessModalOpen(false);
                setTokenDraft("");
                setShowToken(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveToken}
              icon={<UserCheck className="w-3.5 h-3.5" strokeWidth={1.75} />}
            >
              Save Token
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <AegisAccessBrandCard authMode={health?.auth_mode || "backend_offline"} />
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[var(--text-2)]">
                API Bearer Token
              </span>
              {apiToken.trim() && (
                <StatusBadge label="Token configured (masked)" tone="ok" />
              )}
            </div>
            <div className="relative flex items-center gap-2">
              <div className="flex-1">
                <Input
                  type={showToken ? "text" : "password"}
                  autoComplete="off"
                  value={tokenDraft}
                  onChange={(e) => setTokenDraft(e.target.value)}
                  placeholder={apiToken.trim() ? "Enter new token to replace…" : "Paste TRUSTRAG_API_TOKEN…"}
                  hint="Stored only in sessionStorage for this browser tab (never written to localStorage)."
                />
              </div>
              <button
                type="button"
                onClick={() => setShowToken((s) => !s)}
                aria-label={showToken ? "Hide token" : "Show token"}
                className="h-9 px-2.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer self-start inline-flex items-center gap-1 text-[12px] font-medium"
              >
                {showToken ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12px] text-[var(--text-2)] flex items-start gap-2">
            <Shield className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-3)]" strokeWidth={1.75} />
            <span>
              In production mode, protected API endpoints require a valid Bearer token. Saved tokens stay masked and are never rendered in the DOM.
            </span>
          </div>
        </div>
      </Modal>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
