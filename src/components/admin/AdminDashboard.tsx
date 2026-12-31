"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Settings,
  Image as ImageIcon,
  BookOpen,
  HeartHandshake,
  Music,
  ListChecks,
  MessageSquareHeart,
  Mail,
  Flower2,
  Sparkles,
  MailOpen,
  Gift,
  CheckSquare,
  Gamepad2,
  Bell,
  ShieldCheck,
  ExternalLink,
  Menu,
  X,
  LogOut,
  Database,
  RefreshCw,
} from "lucide-react";
import type {
  AdminContentPayload,
  AdminNotificationItem,
  AdminOverviewStats,
  AdminResponsesPayload,
  AdminSectionId,
  AssetManifest,
} from "@/components/admin/types";
import { AssetPickerModal } from "@/components/admin/AssetPickerModal";
import {
  GameResponsesPanel,
  HerLettersInboxPanel,
  NotificationsPanel,
  QuizResponsesPanel,
} from "@/components/admin/AdminResponsesSections";
import {
  BucketListManagerPanel,
  GiftsManagerPanel,
  LoveLetterEditorPanel,
  MemoriesManagerPanel,
  MusicManagerPanel,
  OpenWhenManagerPanel,
  QuizBuilderPanel,
  ScratchCardsManagerPanel,
  SecurityPanel,
  SettingsEditorPanel,
  WishesManagerPanel,
} from "@/components/admin/AdminCmsSections";

interface SidebarItem {
  id: AdminSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AdminDashboard({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSectionId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>(
    []
  );
  const [content, setContent] = useState<AdminContentPayload | null>(null);
  const [responses, setResponses] = useState<AdminResponsesPayload | null>(null);
  const [assetsOnlyManifest, setAssetsOnlyManifest] =
    useState<AssetManifest | null>(null);

  const [pickerRequest, setPickerRequest] = useState<{
    filterKind: "image" | "audio" | "video" | "all";
    title: string;
    currentPath?: string;
    onSelect: (path: string) => void;
  } | null>(null);

  const showToast = useCallback((kind: "success" | "error", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const assetsRes = await fetch("/api/admin/assets", { cache: "no-store" });
      if (assetsRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (assetsRes.ok) {
        setAssetsOnlyManifest((await assetsRes.json()) as AssetManifest);
      }

      if (!dbConfigured) {
        setLoading(false);
        return;
      }

      const [overviewRes, contentRes, responsesRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/content", { cache: "no-store" }),
        fetch("/api/admin/responses", { cache: "no-store" }),
      ]);

      if (
        overviewRes.status === 401 ||
        contentRes.status === 401 ||
        responsesRes.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      if (overviewRes.ok) {
        const oData = (await overviewRes.json()) as {
          stats: AdminOverviewStats;
          notifications: AdminNotificationItem[];
        };
        setStats(oData.stats);
        setNotifications(oData.notifications);
      }

      if (contentRes.ok) {
        setContent((await contentRes.json()) as AdminContentPayload);
      }

      if (responsesRes.ok) {
        const rData = (await responsesRes.json()) as AdminResponsesPayload;
        setResponses(rData);
      }
    } catch {
      showToast("error", "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [dbConfigured, router, showToast]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void loadAllData();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadAllData]);

  // Lightweight 15-second notification polling while dashboard is open
  useEffect(() => {
    if (!dbConfigured) return;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (!res.ok) return;
        const oData = (await res.json()) as {
          stats: AdminOverviewStats;
          notifications: AdminNotificationItem[];
        };
        setStats(oData.stats);
        setNotifications(oData.notifications);
      } catch {
        // Ignore transient polling hiccups
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, [dbConfigured]);

  const saveCmsSection = async (section: string, data: unknown) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, data }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast("error", json.error || "Failed to save changes.");
        return;
      }
      showToast("success", "Saved and synced with MongoDB Atlas ♡");
      await loadAllData();
    } catch {
      showToast("error", "Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleResponseFlag = async (
    target: "quiz" | "reply" | "game" | "notification",
    id: string,
    patch: { isRead?: boolean; isFavourite?: boolean }
  ) => {
    const res = await fetch("/api/admin/responses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, id, ...patch }),
    });
    if (res.ok) {
      await loadAllData();
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const res = await fetch("/api/admin/responses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "mark-all-notifications-read" }),
    });
    if (res.ok) {
      showToast("success", "All notifications marked read.");
      await loadAllData();
    }
  };

  const handleDeleteResponse = async (target: "quiz" | "reply", id: string) => {
    const res = await fetch(
      `/api/admin/responses?target=${encodeURIComponent(target)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("success", "Entry removed.");
      await loadAllData();
    } else {
      showToast("error", "Failed to remove entry.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const navItems: SidebarItem[] = [
    { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
    { id: "settings", label: "Website Settings", icon: Settings },
    { id: "photos", label: "Local Photo Manager", icon: ImageIcon },
    { id: "book", label: "Memory Book Manager", icon: BookOpen },
    { id: "letter", label: "Love Letter Editor", icon: HeartHandshake },
    { id: "music", label: "Music Manager", icon: Music },
    { id: "quiz-builder", label: "Quiz Builder", icon: ListChecks },
    {
      id: "quiz-responses",
      label: "Quiz Responses",
      icon: MessageSquareHeart,
      badge: stats?.unreadQuizCount,
    },
    {
      id: "her-letters",
      label: "Her Personal Letters",
      icon: Mail,
      badge: stats?.unreadRepliesCount,
    },
    { id: "wishes", label: "Wishing Garden", icon: Flower2 },
    { id: "scratch-cards", label: "Scratch Cards", icon: Sparkles },
    { id: "open-when", label: "Open When Letters", icon: MailOpen },
    { id: "gifts", label: "Virtual Gifts", icon: Gift },
    { id: "bucket-list", label: "Bucket List", icon: CheckSquare },
    { id: "games", label: "Game Responses", icon: Gamepad2 },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      badge: stats?.unreadNotificationsCount,
    },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "preview", label: "Live Preview", icon: ExternalLink },
  ];

  const manifest: AssetManifest = content?.manifest ??
    assetsOnlyManifest ?? {
      generatedAt: "",
      totalCount: 0,
      categories: [],
      items: [],
    };

  return (
    <div className="min-h-dvh w-full bg-gradient-to-br from-[#FFF8FB] via-[#FFE4EF]/55 to-[#FFF8FB] text-[#261327] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#FFF8FB]/90 backdrop-blur-xl border-b border-[#FFB7D5]/60 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-xl bg-[#FFE4EF] text-[#D6336C]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <p className="font-serif text-lg font-medium leading-none">
              Our Universe Studio
            </p>
            <p className="text-[11px] font-sans text-[#D6336C]">Admin CMS</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection("notifications")}
          className="relative p-2 rounded-full bg-[#FFE4EF] text-[#D6336C]"
          aria-label="View notifications"
        >
          <Bell className="w-4 h-4" />
          {(stats?.unreadNotificationsCount ?? 0) > 0 && (
            <span className="absolute -top-1 -right-1 rounded-full bg-[#D6336C] text-white text-[10px] font-bold px-1.5">
              {stats?.unreadNotificationsCount}
            </span>
          )}
        </button>
      </header>

      {/* Sidebar (Desktop fixed + Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#FFF8FB]/95 backdrop-blur-2xl border-r border-[#FFB7D5]/60 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5 border-b border-[#FFE4EF] flex items-center justify-between">
          <div>
            <p className="font-serif text-xl font-medium text-[#261327]">
              Our Universe
            </p>
            <p className="text-[11px] font-sans uppercase tracking-[0.2em] text-[#D6336C] font-semibold">
              Private Studio
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-sans font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white shadow-md"
                    : "text-[#261327]/80 hover:bg-[#FFE4EF]/75 hover:text-[#D6336C]"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-white text-[#D6336C]"
                        : "bg-[#D6336C] text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#FFE4EF] space-y-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FFE4EF] text-[#D6336C] py-2 text-xs font-sans font-semibold hover:bg-[#FFB7D5]/60"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Live Website</span>
          </a>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white border border-[#FFB7D5] text-[#261327]/80 py-2 text-xs font-sans font-semibold hover:text-[#D6336C] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-6xl mx-auto w-full">
        {toast && (
          <div
            role="status"
            className={`mb-5 rounded-2xl px-4 py-3 text-xs font-sans font-semibold shadow-sm border ${
              toast.kind === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-rose-50 border-rose-300 text-rose-800"
            }`}
          >
            {toast.text}
          </div>
        )}

        {!dbConfigured && (
          <div className="mb-6 rounded-3xl bg-amber-50/90 border border-amber-300 p-5 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-serif text-lg font-medium">
                  MongoDB Atlas Not Configured Yet
                </h2>
                <p className="text-xs font-sans mt-1 leading-relaxed">
                  Add <code className="font-mono bg-white px-1 rounded">MONGODB_URI</code>{" "}
                  inside <code className="font-mono bg-white px-1 rounded">.env.local</code>{" "}
                  and run <code className="font-mono bg-white px-1 rounded">npm run setup</code>{" "}
                  to enable database persistence, quiz/letter inbox, and live CMS editing.
                  Discovered local assets ({manifest.totalCount}) are still listed below.
                </p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center font-serif italic text-lg text-[#D6336C]">
            Loading your private studio...
          </div>
        ) : (
          <>
            {activeSection === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-serif text-3xl font-medium text-[#261327]">
                      Welcome back, Akash ♡
                    </h1>
                    <p className="text-xs font-sans text-[#D6336C]">
                      Live overview of Our Universe 2027, her answers, and local media.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadAllData()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#FFB7D5] px-4 py-2 text-xs font-sans font-semibold text-[#D6336C] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard
                    label="Unread Letters"
                    value={stats?.unreadRepliesCount ?? 0}
                    sub={`${stats?.repliesCount ?? 0} total received`}
                    onClick={() => setActiveSection("her-letters")}
                  />
                  <StatCard
                    label="Unread Quiz Attempts"
                    value={stats?.unreadQuizCount ?? 0}
                    sub={`${stats?.quizResponsesCount ?? 0} submissions`}
                    onClick={() => setActiveSection("quiz-responses")}
                  />
                  <StatCard
                    label="Bucket List Ticked"
                    value={stats?.selectedBucketCount ?? 0}
                    sub={`${stats?.wishesCount ?? 27} wishes active`}
                    onClick={() => setActiveSection("bucket-list")}
                  />
                  <StatCard
                    label="Local Assets Ready"
                    value={manifest.totalCount}
                    sub={`${stats?.memoriesCount ?? 0} memories`}
                    onClick={() => setActiveSection("photos")}
                  />
                </div>

                {notifications.length > 0 && (
                  <NotificationsPanel
                    notifications={notifications.slice(0, 6)}
                    onMarkAllRead={handleMarkAllNotificationsRead}
                    onMarkOneRead={(id) =>
                      handleToggleResponseFlag("notification", id, {
                        isRead: true,
                      })
                    }
                    onNavigate={(type) => {
                      if (type === "quiz") setActiveSection("quiz-responses");
                      else if (type === "letter") setActiveSection("her-letters");
                      else if (type === "wish") setActiveSection("wishes");
                      else if (type === "bucket") setActiveSection("bucket-list");
                      else if (type === "game") setActiveSection("games");
                    }}
                  />
                )}
              </div>
            )}

            {activeSection === "settings" && content && (
              <SettingsEditorPanel
                settings={content.settings}
                saving={saving}
                onOpenAssetPicker={setPickerRequest}
                onSave={(data) => saveCmsSection("settings", data)}
              />
            )}

            {(activeSection === "photos" || activeSection === "book") &&
              content && (
                <MemoriesManagerPanel
                  mode={activeSection}
                  memories={content.memories}
                  saving={saving}
                  onOpenAssetPicker={setPickerRequest}
                  onSave={(data) => saveCmsSection("memories", data)}
                />
              )}

            {activeSection === "letter" && content && (
              <LoveLetterEditorPanel
                loveLetter={content.loveLetter}
                saving={saving}
                onSave={(data) => saveCmsSection("loveLetter", data)}
              />
            )}

            {activeSection === "music" && content && (
              <MusicManagerPanel
                musicSettings={content.settings.musicSettings}
                saving={saving}
                onOpenAssetPicker={setPickerRequest}
                onSave={(data) => saveCmsSection("music", data)}
              />
            )}

            {activeSection === "quiz-builder" && content && (
              <QuizBuilderPanel
                questions={content.quizQuestions}
                saving={saving}
                onOpenAssetPicker={setPickerRequest}
                onSave={(data) => saveCmsSection("quizQuestions", data)}
              />
            )}

            {activeSection === "quiz-responses" && responses && (
              <QuizResponsesPanel
                responses={responses.quizResponses}
                onToggleFlag={handleToggleResponseFlag}
                onDelete={handleDeleteResponse}
              />
            )}

            {activeSection === "her-letters" && responses && (
              <HerLettersInboxPanel
                replies={responses.personalReplies}
                onToggleFlag={handleToggleResponseFlag}
                onDelete={handleDeleteResponse}
              />
            )}

            {activeSection === "wishes" && content && (
              <WishesManagerPanel
                wishes={content.wishes}
                saving={saving}
                onSave={(data) => saveCmsSection("wishes", data)}
              />
            )}

            {activeSection === "scratch-cards" && content && (
              <ScratchCardsManagerPanel
                cards={content.scratchCards}
                saving={saving}
                onSave={(data) => saveCmsSection("scratchCards", data)}
              />
            )}

            {activeSection === "open-when" && content && (
              <OpenWhenManagerPanel
                letters={content.openWhenLetters}
                saving={saving}
                onSave={(data) => saveCmsSection("openWhenLetters", data)}
              />
            )}

            {activeSection === "gifts" && content && (
              <GiftsManagerPanel
                giftMessage={content.giftMessage}
                saving={saving}
                onOpenAssetPicker={setPickerRequest}
                onSave={(data) => saveCmsSection("giftMessage", data)}
              />
            )}

            {activeSection === "bucket-list" && content && (
              <BucketListManagerPanel
                items={content.bucketList}
                saving={saving}
                onSave={(data) => saveCmsSection("bucketList", data)}
              />
            )}

            {activeSection === "games" && responses && (
              <GameResponsesPanel gameResponses={responses.gameResponses} />
            )}

            {activeSection === "notifications" && (
              <NotificationsPanel
                notifications={notifications}
                onMarkAllRead={handleMarkAllNotificationsRead}
                onMarkOneRead={(id) =>
                  handleToggleResponseFlag("notification", id, { isRead: true })
                }
                onNavigate={(type) => {
                  if (type === "quiz") setActiveSection("quiz-responses");
                  else if (type === "letter") setActiveSection("her-letters");
                  else if (type === "wish") setActiveSection("wishes");
                  else if (type === "bucket") setActiveSection("bucket-list");
                  else if (type === "game") setActiveSection("games");
                }}
              />
            )}

            {activeSection === "security" && (
              <SecurityPanel
                dbConfigured={dbConfigured}
                onLogout={handleLogout}
              />
            )}

            {activeSection === "preview" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-medium">
                      Live Website Preview
                    </h2>
                    <p className="text-xs font-sans text-[#D6336C]">
                      Signed-in admins automatically bypass the access code gate.
                    </p>
                  </div>
                  <a
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Fullscreen in New Tab</span>
                  </a>
                </div>
                <div className="rounded-[28px] overflow-hidden border-2 border-[#FFB7D5] bg-[#261327] h-[72dvh] shadow-xl">
                  <iframe
                    src="/"
                    title="Our Universe 2027 Live Preview"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <AssetPickerModal
        open={Boolean(pickerRequest)}
        manifest={manifest}
        filterKind={pickerRequest?.filterKind ?? "all"}
        title={pickerRequest?.title ?? "Select Local Asset"}
        selectedPath={pickerRequest?.currentPath}
        onSelect={(path) => pickerRequest?.onSelect(path)}
        onClose={() => setPickerRequest(null)}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  onClick,
}: {
  label: string;
  value: number;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 hover:border-[#FF699E] hover:shadow-md transition-all cursor-pointer"
    >
      <p className="text-[11px] font-sans uppercase tracking-wider text-[#D6336C] font-semibold">
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl font-medium text-[#261327]">
        {value}
      </p>
      <p className="mt-1 text-xs font-sans text-[#261327]/65">{sub}</p>
    </button>
  );
}
