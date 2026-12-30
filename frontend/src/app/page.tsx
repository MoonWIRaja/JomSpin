"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import {
  Users,
  Trophy,
  ArrowsClockwise,
  GearSix,
  Plus,
  Trash,
  SpeakerHigh,
  SpeakerSlash,
  MagnifyingGlass,
  UploadSimple,
  CheckCircle,
  WarningCircle,
  X,
  ArrowLeft,
  Play,
  ListPlus,
  Crown,
  CornersOut,
  CornersIn,
} from "@phosphor-icons/react";
import { createSoundEngine, getReelTimes } from "./sound";

interface Participant {
  id: number;
  name: string;
  drawn_round: number | null;
  drawn_at: string | null;
  created_at: string;
}

interface Settings {
  event_title: string;
  event_subtext: string;
  wallpaper_url: string;
  sound_enabled: boolean;
}

interface AppState {
  settings: Settings;
  total_count: number;
  remaining_count: number;
  drawn_count: number;
  current_round: number;
  names: Participant[];
  winners: Participant[];
}

interface SpinResponse {
  winner: Participant;
  round: number;
  reel_names: string[];
  state: AppState;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

// The backend always sends 49 reel names with the winner second from the end
const REEL_STEPS = 47;

/** Lets long names shrink (or take two lines) instead of being cut off. */
const nameLength = (name: string) => {
  const capitals = name.match(/\p{Lu}/gu)?.length ?? 0; // capitals are wider
  return {
    "--n": Math.max(name.length + capitals * 0.4, 1),
  } as React.CSSProperties;
};

const SAMPLE_NAMES = [
  "Aisyah Sofia Binti Ahmad",
  "Muhammad Danial Hakim",
  "Nurul Izzah Binti Roslan",
  "Tan Mei Ling",
  "Rajan Kumar A/L Subramaniam",
  "Zarith Sofea Binti Zamry",
  "Kamelia Azika Binti Nazri",
  "Amirul Haziq Bin Ismail",
  "Chloe Lim Jia Yi",
  "Farah Nabilah Binti Zulkifli",
  "Harith Iskandar Bin Razak",
  "Siti Sarah Binti Mahmud",
];

export default function JomSpinApp() {
  // Pre-render Loading Gate state
  const [appReady, setAppReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(20);
  const [loadingStage, setLoadingStage] = useState("Loading JomSpin...");

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Core application state
  const [state, setState] = useState<AppState>({
    settings: {
      event_title: "JomSpin",
      event_subtext: "",
      wallpaper_url: "",
      sound_enabled: true,
    },
    total_count: 0,
    remaining_count: 0,
    drawn_count: 0,
    current_round: 0,
    names: [],
    winners: [],
  });

  const [activeView, setActiveView] = useState<"spin" | "names">("spin");

  // Spin roller state
  const [isSpinning, setIsSpinning] = useState(false);
  const [reelItems, setReelItems] = useState<string[]>([]);
  const [reelIndex, setReelIndex] = useState(0);
  const [currentWinner, setCurrentWinner] = useState<Participant | null>(null);

  // Modals & notifications
  const [showResetModal, setShowResetModal] = useState(false);
  const [showClearAllModal, setShowClearAllModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showWinnersDrawer, setShowWinnersDrawer] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Names page inputs
  const [singleNameInput, setSingleNameInput] = useState("");
  const [bulkNameInput, setBulkNameInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "remaining" | "drawn">(
    "all"
  );

  // Settings form state
  const [titleInput, setTitleInput] = useState("JomSpin");
  const [wallpaperInput, setWallpaperInput] = useState("");
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);

  const soundRef = useRef<ReturnType<typeof createSoundEngine> | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const confettiTimersRef = useRef<number[]>([]);
  const soundOnRef = useRef(true);

  useEffect(() => {
    const sound = createSoundEngine();
    soundRef.current = sound;
    // Rendered after the loading screen so start-up stays quick
    const warmUpTimer = window.setTimeout(
      () => sound.warmUp(REEL_STEPS),
      900
    );
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      e.preventDefault();
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.clearTimeout(warmUpTimer);
      sound.stop();
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      const win = window as unknown as {
        jomspinToggleFullscreen?: () => Promise<boolean>;
      };
      if (typeof win.jomspinToggleFullscreen === "function") {
        const nextFs = await win.jomspinToggleFullscreen();
        setIsFullscreen(Boolean(nextFs));
        return;
      }
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if blocked
    }
  };

  // Muting takes effect straight away, even in the middle of a spin
  useEffect(() => {
    soundOnRef.current = state.settings.sound_enabled;
    if (!state.settings.sound_enabled) soundRef.current?.stop();
  }, [state.settings.sound_enabled]);

  const notify = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const syncSettingsDraft = useCallback((s: Settings) => {
    setTitleInput(s.event_title || "JomSpin");
    setWallpaperInput(s.wallpaper_url || "");
  }, []);

  // Pre-render Loading Sequence
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        setLoadingProgress(40);
        setLoadingStage("Loading participant pool...");
        const res = await fetch(`${API_BASE}/api/state`, { cache: "no-store" });
        if (!res.ok) throw new Error("Backend not reachable");
        const data: AppState = await res.json();
        if (cancelled) return;

        setState(data);
        syncSettingsDraft(data.settings);

        setLoadingProgress(75);
        setLoadingStage("Preparing display assets...");

        const preloadImage = (src: string) =>
          new Promise<void>((resolve) => {
            if (!src) return resolve();
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = src;
          });

        const resolvedWall =
          data.settings.wallpaper_url &&
          data.settings.wallpaper_url.startsWith("/wallpapers/")
            ? `${API_BASE}${data.settings.wallpaper_url}`
            : data.settings.wallpaper_url;

        await Promise.all([
          preloadImage("/logo.svg"),
          preloadImage(resolvedWall),
          typeof document !== "undefined" && "fonts" in document
            ? (document as Document & { fonts: FontFaceSet }).fonts.ready
            : Promise.resolve(),
        ]);

        if (cancelled) return;
        setLoadingProgress(100);
        setLoadingStage("Ready");
        window.setTimeout(() => {
          if (!cancelled) setAppReady(true);
        }, 360);
      } catch {
        if (cancelled) return;
        setLoadingProgress(100);
        setLoadingStage("Ready");
        window.setTimeout(() => {
          if (!cancelled) setAppReady(true);
        }, 360);
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [syncSettingsDraft]);

  const fireCelebrationConfetti = useCallback(() => {
    const colors = [
      "#5A3821",
      "#FCC68A",
      "#E59843",
      "#0072BC",
      "#051329",
      "#FDF6EA",
    ];
    // Keep the paper pieces in proportion on big projector screens
    const size = Math.min(2.2, Math.max(1, window.innerHeight / 860));
    confetti({
      particleCount: 130,
      spread: 95,
      startVelocity: 52,
      scalar: size,
      origin: { y: 0.58 },
      colors,
      disableForReducedMotion: false,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 60,
        angle: 60,
        spread: 65,
        scalar: size,
        origin: { x: 0.05, y: 0.65 },
        colors,
        disableForReducedMotion: false,
      });
      confetti({
        particleCount: 60,
        angle: 120,
        spread: 65,
        scalar: size,
        origin: { x: 0.95, y: 0.65 },
        colors,
        disableForReducedMotion: false,
      });
    }, 220);
    // Follow-up cannons, in time with the pops in the winner sound
    [
      { at: 750, x: 0.8, y: 0.45 },
      { at: 1350, x: 0.2, y: 0.42 },
      { at: 1950, x: 0.78, y: 0.4 },
      { at: 2550, x: 0.5, y: 0.45 },
    ].forEach(({ at, x, y }) => {
      confettiTimersRef.current.push(
        window.setTimeout(() => {
          confetti({
            particleCount: 55,
            spread: 110,
            startVelocity: 32,
            scalar: size,
            origin: { x, y },
            colors,
            disableForReducedMotion: false,
          });
        }, at)
      );
    });
  }, []);

  // Execute Spin
  const handleSpin = async () => {
    if (isSpinning) return;
    if (state.remaining_count === 0) {
      notify(
        "err",
        state.total_count === 0
          ? "Add participant names first before spinning."
          : "All names have been drawn. Click Reset to restore the pool."
      );
      return;
    }

    try {
      setIsSpinning(true);
      setCurrentWinner(null);
      soundRef.current?.stop();
      confettiTimersRef.current.forEach((t) => window.clearTimeout(t));
      confettiTimersRef.current = [];

      const res = await fetch(`${API_BASE}/api/spin`, { method: "POST" });
      const payload = await res.json();
      if (!res.ok) {
        setIsSpinning(false);
        notify("err", payload.error || "Unable to spin right now.");
        return;
      }

      const spinData: SpinResponse = payload;
      const items = spinData.reel_names;
      setReelItems(items);
      setReelIndex(0);

      let step = 0;
      // The winner is at items.length - 2 (index 47), and items.length - 1 (index 48) is the trailing bottom ghost row
      const winnerIndex = Math.max(1, items.length - 2);
      const reelTimes = getReelTimes(winnerIndex);
      const startedAt = performance.now();
      // Each step aims for a fixed time on the clock, so the reel stops exactly
      // on the final drum hit even when the computer is busy.
      const waitFor = (nextStep: number) =>
        Math.max(0, startedAt + reelTimes[nextStep - 1] * 1000 - performance.now());

      if (soundOnRef.current) soundRef.current?.playSpin(winnerIndex);

      const advanceReel = () => {
        step += 1;
        setReelIndex(step);

        if (step < winnerIndex) {
          spinTimerRef.current = window.setTimeout(
            advanceReel,
            waitFor(step + 1)
          );
        } else {
          setCurrentWinner(spinData.winner);
          setState(spinData.state);
          setIsSpinning(false);
          if (soundOnRef.current) soundRef.current?.playWin();
          fireCelebrationConfetti();
        }
      };

      spinTimerRef.current = window.setTimeout(advanceReel, waitFor(1));
    } catch {
      setIsSpinning(false);
      notify("err", "Network error while spinning.");
    }
  };

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      confettiTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleAddSingleName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleNameInput.trim();
    if (!trimmed) return;
    try {
      const res = await fetch(`${API_BASE}/api/names`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Failed to add name");
        return;
      }
      setState(data);
      setSingleNameInput("");
      notify("ok", `Added "${trimmed}".`);
    } catch {
      notify("err", "Could not connect to backend.");
    }
  };

  const handleAddBulkNames = async () => {
    const lines = bulkNameInput
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      notify("err", "Paste at least one name per line.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/names`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: lines }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Failed to add names");
        return;
      }
      setState(data);
      setBulkNameInput("");
      notify("ok", `Added ${lines.length} names.`);
    } catch {
      notify("err", "Could not connect to backend.");
    }
  };

  const handleLoadSampleNames = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/names`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: SAMPLE_NAMES }),
      });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        notify("ok", `Loaded ${SAMPLE_NAMES.length} sample names.`);
      }
    } catch {
      notify("err", "Failed to load sample names.");
    }
  };

  const handleDeleteName = async (id: number, name: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/names/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        if (currentWinner?.id === id) {
          setCurrentWinner(null);
        }
        notify("ok", `Removed "${name}".`);
      }
    } catch {
      notify("err", "Failed to remove participant.");
    }
  };

  const handleClearAllNames = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/names?all=true`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        setCurrentWinner(null);
        setReelItems([]);
        setShowClearAllModal(false);
        notify("ok", "Cleared all names.");
      }
    } catch {
      notify("err", "Failed to clear names.");
    }
  };

  const handleConfirmReset = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/reset`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        setCurrentWinner(null);
        setReelItems([]);
        setShowResetModal(false);
        notify("ok", `Restored all ${data.total_count} names to the pool.`);
      }
    } catch {
      notify("err", "Failed to reset pool.");
    }
  };

  const handleToggleSound = async () => {
    const nextSettings: Settings = {
      ...state.settings,
      sound_enabled: !state.settings.sound_enabled,
    };
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      });
      if (res.ok) {
        const data: AppState = await res.json();
        setState(data);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_title: titleInput.trim() || "JomSpin",
          event_subtext: "",
          wallpaper_url: wallpaperInput.trim(),
          sound_enabled: state.settings.sound_enabled,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        syncSettingsDraft(data.settings);
        setShowSettingsModal(false);
        notify("ok", "Settings saved.");
      }
    } catch {
      notify("err", "Failed to save settings.");
    }
  };

  const handleWallpaperUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingWallpaper(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_BASE}/api/wallpaper`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Wallpaper upload failed.");
      } else {
        setState(data);
        setWallpaperInput(data.settings.wallpaper_url);
        notify("ok", "Wallpaper updated.");
      }
    } catch {
      notify("err", "Failed to upload image.");
    } finally {
      setUploadingWallpaper(false);
      e.target.value = "";
    }
  };

  const handleRemoveWallpaper = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/wallpaper`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setState(data);
        setWallpaperInput("");
        notify("ok", "Wallpaper removed.");
      }
    } catch {
      notify("err", "Failed to clear wallpaper.");
    }
  };

  const resolvedWallpaperUrl = state.settings.wallpaper_url
    ? state.settings.wallpaper_url.startsWith("/wallpapers/")
      ? `${API_BASE}${state.settings.wallpaper_url}`
      : state.settings.wallpaper_url
    : "";

  const filteredNames = state.names.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filterMode === "remaining") return p.drawn_round === null;
    if (filterMode === "drawn") return p.drawn_round !== null;
    return true;
  });

  const poolPreviewNames = React.useMemo(() => {
    const remaining = state.names.filter((p) => p.drawn_round === null);
    return remaining.length > 0 ? remaining.map((p) => p.name) : state.names.map((p) => p.name);
  }, [state.names]);

  const prevReelName =
    reelItems.length > 0 && reelIndex > 0
      ? reelItems[reelIndex - 1]
      : poolPreviewNames.length > 1
      ? poolPreviewNames[0]
      : "";
  const activeReelName =
    reelItems.length > 0
      ? reelItems[reelIndex]
      : currentWinner
      ? currentWinner.name
      : state.remaining_count > 0
      ? "READY TO SPIN"
      : "ADD NAMES TO START";
  const nextReelName =
    reelItems.length > 0 && reelIndex + 1 < reelItems.length
      ? reelItems[reelIndex + 1]
      : poolPreviewNames.length > 1
      ? poolPreviewNames[poolPreviewNames.length - 1]
      : "";

  return (
    <>
      {/* PRE-RENDER LOADING SCREEN GATE */}
      <AnimatePresence>
        {!appReady && (
          <motion.div
            key="jomspin-preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="ui-scale fixed inset-0 z-50 flex flex-col items-center justify-center mint-grid-bg px-6"
          >
            <div className="neo-morph-card max-w-md w-full p-8 flex flex-col items-center text-center">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="w-24 h-24 mb-5"
              >
                <img
                  src="/logo.svg"
                  alt="JomSpin"
                  className="w-full h-full object-contain"
                />
              </motion.div>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#2B180A] mb-2">
                JomSpin
              </h1>
              <p className="text-sm font-semibold text-[#6E4F37] mb-6">
                {loadingStage}
              </p>

              <div className="w-full h-4 bg-[#F5E5CC] border-3 border-[#2B180A] rounded-full overflow-hidden p-0.5 shadow-[3px_3px_0px_#2B180A]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#5A3821] via-[#E59843] to-[#0072BC]"
                  initial={{ width: "15%" }}
                  animate={{ width: `${loadingProgress}%` }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 100% FULL-BLEED APPLICATION SHELL (EDGE-TO-EDGE LEFT AND RIGHT) */}
      <div
        className="ui-scale app-shell w-full relative flex flex-col mint-grid-bg transition-all duration-300"
        style={
          resolvedWallpaperUrl
            ? {
                backgroundImage: `linear-gradient(180deg, rgba(253, 246, 234, 0.72) 0%, rgba(253, 246, 234, 0.84) 100%), url("${resolvedWallpaperUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
              }
            : undefined
        }
      >
        {/* TOP NAVIGATION BAR — 100% FULL WIDTH */}
        <header className="w-full px-6 lg:px-10 pt-5 pb-3 flex items-center justify-between gap-4 z-20">
          <button
            type="button"
            onClick={() => setActiveView("spin")}
            className="flex items-center gap-3.5 group text-left focus:outline-none cursor-pointer"
          >
            <img
              src="/logo.svg"
              alt="JomSpin"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl transition-transform group-hover:scale-105"
            />
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2B180A]">
              JomSpin
            </span>
          </button>

          {/* Top Right Action Controls */}
          <div className="flex items-center gap-2.5">
            {activeView === "names" && (
              <button
                type="button"
                onClick={() => setActiveView("spin")}
                className="neo-morph-pill px-4 py-2.5 bg-[#FCC68A] text-[#2B180A] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft weight="bold" className="w-4 h-4" />
                <span className="whitespace-nowrap">
                  Back<span className="hidden sm:inline"> to Spin</span>
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                syncSettingsDraft(state.settings);
                setShowSettingsModal(true);
              }}
              className="neo-morph-pill px-4 py-2.5 bg-[#FFFDF9] text-[#2B180A] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              title="Settings"
              aria-label="Settings"
            >
              <GearSix weight="bold" className="w-5 h-5 text-[#5A3821]" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </header>

        {/* TOAST BANNER */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="fixed top-20 right-6 z-40"
            >
              <div
                className={`neo-morph-pill px-4 py-2.5 flex items-center gap-2.5 text-sm font-bold ${
                  toast.type === "ok"
                    ? "bg-[#FCC68A] text-[#2B180A]"
                    : "bg-[#5A3821] text-[#FDF6EA]"
                }`}
              >
                {toast.type === "ok" ? (
                  <CheckCircle weight="fill" className="w-5 h-5 text-[#5A3821]" />
                ) : (
                  <WarningCircle weight="fill" className="w-5 h-5 text-[#FCC68A]" />
                )}
                <span>{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* VIEW 1: MAIN SPIN STAGE — CENTERED AS A COHESIVE STAGE WITH BALANCED TOP/BOTTOM BREATHING ROOM */}
        {activeView === "spin" && (
          <main className="flex-1 w-full px-6 lg:px-10 pb-6 pt-2 flex flex-col justify-between z-10 min-h-0">
            {/* Centered Main Stage: Event Title + Counter Cards + Slot Machine Card */}
            <div className="flex-1 @container/stage w-[88%] sm:w-[82%] lg:w-[76%] max-w-6xl mx-auto flex flex-col items-center justify-center gap-4 sm:gap-5 min-h-0">
              {/* Editable Event Title — Positioned cleanly above the cards with balanced spacing */}
              <div className="w-full flex items-center justify-center text-center mb-5 sm:mb-7 lg:mb-8">
                <h1
                  style={nameLength((state.settings.event_title || "JomSpin").toUpperCase())}
                  className="event-title font-black uppercase tracking-tight text-[#5A3821] drop-shadow-[3px_3px_0px_rgba(43,24,10,0.18)] leading-none">
                  {state.settings.event_title || "JomSpin"}
                </h1>
              </div>

              {/* 3 COUNTER CARDS */}
              <div className="w-full grid grid-cols-3 gap-4 sm:gap-5">
                <div className="neo-morph-card px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2B180A]">
                    {state.total_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#6E4F37] mt-1">
                    Total Names
                  </span>
                </div>

                <div className="neo-morph-matcha px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2B180A]">
                    {state.remaining_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#5A3821] mt-1">
                    Remaining
                  </span>
                </div>

                <div className="neo-morph-pink px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#FDF6EA]">
                    {state.drawn_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#FCC68A] mt-1">
                    Drawn Out
                  </span>
                </div>
              </div>

              {/* SLOT MACHINE STAGE CARD */}
              <div className="w-full flex flex-col justify-center neo-morph-card p-6 sm:p-7 lg:p-8">
                {/* 3-Row Vertical Slot Window */}
                <div className="neo-morph-well relative h-48 sm:h-52 lg:h-56 w-full overflow-hidden grid grid-rows-[1fr_auto_1fr] items-center px-8 py-3 select-none">
                  {/* Left & Right Selection Pointers */}
                  <div className="pointer-events-none absolute inset-y-0 left-3 sm:left-5 flex items-center z-20">
                    <div className="w-5 h-5 sm:w-5.5 sm:h-5.5 rotate-45 bg-[#E59843] border-2 border-[#2B180A] shadow-[2px_2px_0px_#2B180A]" />
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 right-3 sm:right-5 flex items-center z-20">
                    <div className="w-5 h-5 sm:w-5.5 sm:h-5.5 rotate-45 bg-[#E59843] border-2 border-[#2B180A] shadow-[2px_2px_0px_#2B180A]" />
                  </div>

                  {/* Center highlight bar */}
                  <div className="pointer-events-none absolute inset-x-5 top-1/2 -translate-y-1/2 h-16 sm:h-20 rounded-2xl bg-[#FFFDF9]/95 border-3 border-[#2B180A] shadow-[0_4px_12px_rgba(43,24,10,0.08)]" />

                  {/* Top ghost row */}
                  <div className="z-10 h-full w-full flex items-center justify-center text-base sm:text-lg font-bold text-[#6E4F37]/50 min-w-0 px-6 sm:px-10">
                    <span className="truncate">{prevReelName || "\u00A0"}</span>
                  </div>

                  {/* Center Active Winner / Rolling Row */}
                  <div className="z-10 h-16 sm:h-20 w-full flex items-center justify-center px-6 sm:px-10 overflow-hidden">
                    <motion.div
                      key={isSpinning ? `spin-${reelIndex}` : `win-${activeReelName}`}
                      initial={{ y: isSpinning ? 16 : 8, opacity: isSpinning ? 0.7 : 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{
                        duration: isSpinning ? 0.045 : 0.22,
                        ease: "easeOut",
                      }}
                      style={nameLength(activeReelName)}
                      className={`reel-name w-full text-center font-extrabold tracking-tight ${
                        currentWinner && !isSpinning
                          ? "reel-name-lg text-[#5A3821]"
                          : isSpinning
                          ? "text-[#0072BC]"
                          : "text-[#2B180A]"
                      }`}
                    >
                      {activeReelName}
                    </motion.div>
                  </div>

                  {/* Bottom ghost row */}
                  <div className="z-10 h-full w-full flex items-center justify-center text-base sm:text-lg font-bold text-[#6E4F37]/50 min-w-0 px-6 sm:px-10">
                    <span className="truncate">{nextReelName || "\u00A0"}</span>
                  </div>
                </div>

                {/* Primary CTA Button Row */}
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  {state.total_count === 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveView("names")}
                      className="neo-morph-btn-lg w-full sm:w-auto px-10 py-3.5 bg-[#FCC68A] text-[#2B180A] text-lg sm:text-xl font-extrabold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <Plus weight="bold" className="w-5 h-5" />
                      <span>ADD NAMES TO START</span>
                    </button>
                  ) : state.remaining_count === 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowResetModal(true)}
                      className="neo-morph-btn-lg w-full sm:w-auto px-10 py-3.5 bg-[#FCC68A] text-[#2B180A] text-lg sm:text-xl font-extrabold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <ArrowsClockwise weight="bold" className="w-5 h-5" />
                      <span>RESET POOL</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSpin}
                      disabled={isSpinning}
                      className="neo-morph-btn-lg w-full sm:w-auto sm:min-w-[280px] px-6 sm:px-12 py-4 bg-gradient-to-r from-[#FCC68A] via-[#F4B36C] to-[#E59843] text-[#2B180A] text-xl sm:text-2xl font-black tracking-wide flex items-center justify-center gap-3 disabled:opacity-65 cursor-pointer"
                    >
                      <Play weight="fill" className="w-6 h-6 text-[#5A3821]" />
                      <span>{isSpinning ? "SPINNING..." : "SPIN NOW"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Action Bar: Add Name (Bottom-Left) & Winners (Bottom-Right) */}
            <div className="w-full mt-4 flex items-center justify-between gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setActiveView("names")}
                disabled={isSpinning}
                className="neo-morph-pill px-3 sm:px-5 py-3 whitespace-nowrap bg-[#FCC68A] text-[#2B180A] font-extrabold text-[13px] sm:text-base flex items-center gap-1.5 sm:gap-2.5 disabled:opacity-50 cursor-pointer"
              >
                <Users weight="bold" className="w-5 h-5 text-[#5A3821]" />
                <span>Add Name</span>
                <span className="px-2.5 py-0.5 text-xs font-mono bg-[#FFFDF9] border-2 border-[#2B180A] rounded-full">
                  {state.total_count}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowWinnersDrawer(true)}
                className="neo-morph-pill px-3 sm:px-5 py-3 whitespace-nowrap bg-[#FFFDF9] text-[#2B180A] font-extrabold text-[13px] sm:text-base flex items-center gap-1.5 sm:gap-2.5 cursor-pointer"
                title="Winners List"
              >
                <Trophy weight="fill" className="w-5 h-5 text-[#E59843]" />
                <span>Winners</span>
                <span className="px-2.5 py-0.5 text-xs font-mono font-extrabold bg-[#FCE1BF] border-2 border-[#2B180A] rounded-full">
                  {state.drawn_count}
                </span>
              </button>
            </div>
          </main>
        )}

        {/* VIEW 2: PARTICIPANT NAMES MENU — 100% FULL WIDTH & FULL HEIGHT */}
        {activeView === "names" && (
          <main className="flex-1 w-full px-6 lg:px-10 pb-6 pt-2 flex flex-col z-10 min-h-0">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
              {/* Left Column: Add Single or Bulk Names */}
              <div className="lg:col-span-5 flex flex-col gap-6 min-h-0">
                <form
                  onSubmit={handleAddSingleName}
                  className="neo-morph-card p-6 shrink-0"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Plus weight="bold" className="w-5 h-5 text-[#5A3821]" />
                    <h2 className="text-lg font-extrabold text-[#2B180A]">
                      Add Name
                    </h2>
                  </div>
                  <label
                    htmlFor="single-name-input"
                    className="block text-xs font-bold uppercase tracking-wider text-[#6E4F37] mb-2"
                  >
                    Participant Name
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="single-name-input"
                      type="text"
                      value={singleNameInput}
                      onChange={(e) => setSingleNameInput(e.target.value)}
                      placeholder="Enter name..."
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFFDF9] border-2 border-[#2B180A] text-sm font-bold text-[#2B180A] placeholder:text-[#6E4F37]/55 focus:outline-none focus:ring-2 focus:ring-[#E59843]"
                    />
                    <button
                      type="submit"
                      className="neo-morph-pill px-6 py-2.5 bg-[#FCC68A] text-[#2B180A] font-extrabold text-sm cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div className="neo-morph-card p-6 flex-1 flex flex-col min-h-[300px]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <ListPlus
                        weight="bold"
                        className="w-5 h-5 text-[#5A3821]"
                      />
                      <h2 className="text-lg font-extrabold text-[#2B180A]">
                        Bulk Add Names
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadSampleNames}
                      className="text-xs font-extrabold text-[#5A3821] underline cursor-pointer"
                    >
                      + Load Sample Names
                    </button>
                  </div>
                  <label
                    htmlFor="bulk-names-textarea"
                    className="block text-xs font-bold text-[#6E4F37] mb-2"
                  >
                    Paste multiple names (one per line):
                  </label>
                  <textarea
                    id="bulk-names-textarea"
                    value={bulkNameInput}
                    onChange={(e) => setBulkNameInput(e.target.value)}
                    placeholder={
                      "Muhamad Ilyas Bin Shaik Ali\nKamelia Azika Binti Nazri\nBatrisyia Balqis Binti Rosli"
                    }
                    className="w-full flex-1 min-h-[160px] resize-none p-3.5 rounded-xl bg-[#FFFDF9] border-2 border-[#2B180A] text-sm font-semibold text-[#2B180A] placeholder:text-[#6E4F37]/50 focus:outline-none focus:ring-2 focus:ring-[#E59843]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBulkNames}
                    className="mt-3 w-full neo-morph-pill py-3 bg-[#5A3821] text-[#FDF6EA] font-extrabold text-sm cursor-pointer shrink-0"
                  >
                    Add All Names
                  </button>
                </div>
              </div>

              {/* Right Column: Participant List */}
              <div className="lg:col-span-7 neo-morph-card p-6 flex flex-col min-h-[420px]">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#2B180A]">
                      Name List ({state.total_count})
                    </h2>
                    <p className="text-xs font-semibold text-[#6E4F37]">
                      {state.remaining_count} remaining · {state.drawn_count}{" "}
                      drawn
                    </p>
                  </div>

                  {state.total_count > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowClearAllModal(true)}
                      className="neo-morph-pill px-3.5 py-1.5 bg-[#FCE1BF] text-[#2B180A] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash
                        weight="bold"
                        className="w-3.5 h-3.5 text-[#5A3821]"
                      />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>

                {/* Search & Filter Controls */}
                <div className="flex flex-wrap items-center gap-2.5 mb-4 shrink-0">
                  <div className="relative flex-1 min-w-[200px]">
                    <MagnifyingGlass
                      weight="bold"
                      className="w-4 h-4 text-[#6E4F37] absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name..."
                      aria-label="Search name"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FFFDF9] border-2 border-[#2B180A] text-xs font-bold text-[#2B180A] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(["all", "remaining", "drawn"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFilterMode(mode)}
                        className={`px-3 py-1.5 rounded-full text-xs font-extrabold uppercase border-2 border-[#2B180A] cursor-pointer ${
                          filterMode === mode
                            ? "bg-[#FCC68A] text-[#2B180A]"
                            : "bg-[#FFFDF9] text-[#6E4F37]"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Roster List */}
                <div className="flex-1 min-h-0 flex flex-col overflow-y-auto pr-1 space-y-2">
                  {filteredNames.length === 0 ? (
                    <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center border-2 border-dashed border-[#2B180A]/30 rounded-2xl p-6">
                      <p className="text-sm font-bold text-[#6E4F37]">
                        {state.total_count === 0
                          ? "No names added yet."
                          : "No names match your search."}
                      </p>
                    </div>
                  ) : (
                    filteredNames.map((p, idx) => (
                      <div
                        key={p.id}
                        className={`px-4 py-2.5 rounded-xl border-2 border-[#2B180A] flex items-center justify-between gap-3 shrink-0 ${
                          p.drawn_round === null
                            ? "bg-[#FFFDF9]"
                            : "bg-[#FCE1BF]/70"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#F5E5CC] border border-[#2B180A]">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-sm text-[#2B180A] truncate">
                            {p.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {p.drawn_round === null ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FCC68A] text-[#2B180A] border border-[#2B180A]">
                              In Pool
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#5A3821] text-[#FDF6EA] border border-[#2B180A]">
                              Drawn #{p.drawn_round}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteName(p.id, p.name)}
                            className="p-1.5 rounded-lg bg-[#FFFDF9] hover:bg-[#FCE1BF] border border-[#2B180A] text-[#2B180A] cursor-pointer"
                            title="Delete"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash weight="bold" className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* MODAL 1: RESET POOL CONFIRMATION POPUP */}
        <AnimatePresence>
          {showResetModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#051329]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-md w-full p-6"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FCE1BF] border-2 border-[#2B180A]">
                    Confirm Reset
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="p-1.5 rounded-lg border-2 border-[#2B180A] bg-[#FFFDF9] cursor-pointer"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-xl font-extrabold text-[#2B180A] mb-2">
                  Restore All Drawn Names?
                </h3>
                <p className="text-sm font-medium text-[#6E4F37] mb-6">
                  Return all{" "}
                  <strong className="text-[#2B180A]">{state.drawn_count}</strong>{" "}
                  drawn winners back into the pool so all {state.total_count}{" "}
                  names are ready to spin again.
                </p>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="neo-morph-pill px-4 py-2 bg-[#FFFDF9] text-[#2B180A] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="neo-morph-pill px-5 py-2 bg-[#FCC68A] text-[#2B180A] text-sm font-extrabold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 2: CLEAR ALL PARTICIPANTS CONFIRMATION */}
        <AnimatePresence>
          {showClearAllModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#051329]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-md w-full p-6"
              >
                <h3 className="text-xl font-extrabold text-[#2B180A] mb-2">
                  Delete All {state.total_count} Names?
                </h3>
                <p className="text-sm font-medium text-[#6E4F37] mb-6">
                  This removes every name from the list. To return drawn winners
                  to the pool without deleting them, use <strong>Reset</strong>{" "}
                  instead.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowClearAllModal(false)}
                    className="neo-morph-pill px-4 py-2 bg-[#FFFDF9] text-[#2B180A] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllNames}
                    className="neo-morph-pill px-5 py-2 bg-[#5A3821] text-[#FDF6EA] text-sm font-extrabold cursor-pointer"
                  >
                    Delete All
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 3: EVENT TITLE & WALLPAPER SETTINGS */}
        <AnimatePresence>
          {showSettingsModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#051329]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.form
                onSubmit={handleSaveSettings}
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-xl w-full p-6 sm:p-7 max-h-[calc(96dvh/var(--ui,1))] overflow-y-auto"
              >
                <div className="flex items-center justify-between pb-4 mb-5 border-b-2 border-[#2B180A]/15">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FCC68A] border-2 border-[#2B180A] flex items-center justify-center shadow-[2px_2px_0px_#2B180A]">
                      <GearSix weight="bold" className="w-5 h-5 text-[#2B180A]" />
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold text-[#2B180A] leading-tight">
                        Settings
                      </h3>
                      <p className="text-xs font-semibold text-[#6E4F37]">
                        Customize event appearance & quick controls
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="w-9 h-9 rounded-xl border-2 border-[#2B180A] bg-[#FFFDF9] hover:bg-[#FCE1BF] flex items-center justify-center shadow-[2px_2px_0px_#2B180A] cursor-pointer transition-colors"
                  >
                    <X weight="bold" className="w-4 h-4 text-[#2B180A]" />
                  </button>
                </div>

                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="event-title-input"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#5A3821] mb-2"
                    >
                      Event Title
                    </label>
                    <input
                      id="event-title-input"
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="JomSpin"
                      className="w-full h-11 px-4 rounded-xl bg-[#FFFDF9] border-2 border-[#2B180A] text-sm font-bold text-[#2B180A] focus:outline-none focus:ring-2 focus:ring-[#E59843]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wallpaper-url-input"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#5A3821] mb-2"
                    >
                      Background Wallpaper
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        id="wallpaper-url-input"
                        type="text"
                        value={wallpaperInput}
                        onChange={(e) => setWallpaperInput(e.target.value)}
                        placeholder="Paste image URL or upload file..."
                        className="shrink-0 sm:shrink sm:flex-1 h-11 px-4 rounded-xl bg-[#FFFDF9] border-2 border-[#2B180A] text-xs font-bold text-[#2B180A] focus:outline-none focus:ring-2 focus:ring-[#E59843]"
                      />

                      <label className="neo-morph-pill h-11 px-4 bg-[#F5E5CC] hover:bg-[#FCC68A] text-[#2B180A] text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer">
                        <UploadSimple weight="bold" className="w-4 h-4 shrink-0" />
                        <span>
                          {uploadingWallpaper ? "Uploading..." : "Upload Image"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleWallpaperUpload}
                          className="hidden"
                        />
                      </label>

                      {wallpaperInput && (
                        <button
                          type="button"
                          onClick={handleRemoveWallpaper}
                          className="neo-morph-pill h-11 px-3.5 bg-[#FFFDF9] hover:bg-[#FCE1BF] text-[#5A3821] text-xs font-extrabold shrink-0 whitespace-nowrap cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Controls: Sound, Full Screen, and Reset Pool */}
                  <div className="pt-4 border-t-2 border-[#2B180A]/15">
                    <span className="block text-xs font-extrabold uppercase tracking-wider text-[#5A3821] mb-2.5">
                      Controls & Actions
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className={`neo-morph-pill h-11 px-3 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                          state.settings.sound_enabled
                            ? "bg-[#FCC68A] text-[#2B180A]"
                            : "bg-[#FFFDF9] text-[#2B180A]"
                        }`}
                      >
                        {state.settings.sound_enabled ? (
                          <SpeakerHigh weight="bold" className="w-4 h-4 shrink-0 text-[#2B180A]" />
                        ) : (
                          <SpeakerSlash weight="bold" className="w-4 h-4 shrink-0 text-[#5A3821]" />
                        )}
                        <span>
                          {state.settings.sound_enabled ? "Sound: ON" : "Sound: OFF"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className={`neo-morph-pill h-11 px-3 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                          isFullscreen
                            ? "bg-[#FCC68A] text-[#2B180A]"
                            : "bg-[#FFFDF9] text-[#2B180A]"
                        }`}
                      >
                        {isFullscreen ? (
                          <CornersIn weight="bold" className="w-4 h-4 shrink-0 text-[#2B180A]" />
                        ) : (
                          <CornersOut weight="bold" className="w-4 h-4 shrink-0 text-[#5A3821]" />
                        )}
                        <span>
                          {isFullscreen ? "Windowed" : "Full Screen"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSettingsModal(false);
                          setShowResetModal(true);
                        }}
                        disabled={isSpinning || state.drawn_count === 0}
                        className="neo-morph-pill h-11 px-3 bg-[#FCE1BF] text-[#2B180A] font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-45 cursor-pointer"
                      >
                        <ArrowsClockwise weight="bold" className="w-4 h-4 shrink-0 text-[#5A3821]" />
                        <span>Reset Pool ({state.drawn_count})</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t-2 border-[#2B180A]/15 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="neo-morph-pill h-11 px-5 bg-[#FFFDF9] text-[#2B180A] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="neo-morph-pill h-11 px-6 bg-[#5A3821] text-[#FDF6EA] text-sm font-extrabold cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 4: WINNERS HISTORY BY ROUND */}
        <AnimatePresence>
          {showWinnersDrawer && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#051329]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-lg w-full p-6 max-h-[calc(82vh/var(--ui,1))] flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Trophy weight="fill" className="w-5 h-5 text-[#E59843]" />
                    <h3 className="text-xl font-extrabold text-[#2B180A]">
                      Winners ({state.winners.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWinnersDrawer(false)}
                    className="p-1.5 rounded-lg border-2 border-[#2B180A] bg-[#FFFDF9] cursor-pointer"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {state.winners.length === 0 ? (
                    <p className="py-12 text-center text-sm font-bold text-[#6E4F37]">
                      No winners drawn yet.
                    </p>
                  ) : (
                    state.winners.map((w) => (
                      <div
                        key={w.id}
                        className="px-4 py-3 rounded-xl bg-[#FCE1BF] border-2 border-[#2B180A] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#FFFDF9] border-2 border-[#2B180A]">
                            Round #{w.drawn_round}
                          </span>
                          <span className="font-extrabold text-sm text-[#2B180A]">
                            {w.name}
                          </span>
                        </div>
                        <Crown weight="fill" className="w-4 h-4 text-[#5A3821]" />
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between">
                  {state.winners.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowWinnersDrawer(false);
                        setShowResetModal(true);
                      }}
                      className="neo-morph-pill px-4 py-2 bg-[#FCC68A] text-[#2B180A] text-xs font-extrabold cursor-pointer"
                    >
                      Reset Pool
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWinnersDrawer(false)}
                    className="neo-morph-pill px-5 py-2 bg-[#FFFDF9] text-[#2B180A] text-xs font-extrabold ml-auto cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
