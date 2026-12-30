"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowsClockwise,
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
  ListPlus,
  CornersOut,
  CornersIn,
} from "@phosphor-icons/react";
import { createSoundEngine, getReelTimes } from "./sound";

/* ============================================================================
   BESPOKE "AROUND THE WORLD" TRAVEL JOURNAL SVG ASSETS
   Hand-crafted origami paper airplane, vintage passport stamp, compass rose,
   luggage tag, globe emblem, and wax seal badges.
   ============================================================================ */

function PaperAirplaneSvg({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Drop shadow under paper plane */}
      <path
        d="M59 13L7 33L24 39L31 55L40 44L51 49L59 13Z"
        fill="rgba(43, 27, 16, 0.2)"
        transform="translate(2, 3)"
      />
      {/* Left / Upper Wing — Warm Parchment Paper */}
      <path
        d="M58 10L6 31L24 37L58 10Z"
        fill="#FFFDF7"
        stroke="#2B1B10"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Center Deep Fold Valley — Aged Kraft Shade */}
      <path
        d="M58 10L24 37L30 53L39 41L58 10Z"
        fill="#DFB986"
        stroke="#2B1B10"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Inner Shadow Fold Triangle */}
      <path
        d="M39 41L30 53L33 39L58 10L39 41Z"
        fill="#B68B56"
        stroke="#2B1B10"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Right / Lower Wing — Soft Cream Paper */}
      <path
        d="M58 10L33 39L50 47L58 10Z"
        fill="#F6EAD4"
        stroke="#2B1B10"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Vintage Airmail Wing Stripe */}
      <path
        d="M15 29L27 24"
        stroke="#A63A2B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M44 39L51 35"
        stroke="#102845"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CompassRoseSvg({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="19"
        fill="#FCF7EB"
        stroke="#2B1B10"
        strokeWidth="2.5"
      />
      <circle
        cx="24"
        cy="24"
        r="15"
        stroke="#8C653E"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />
      {/* 4 Main Compass Points */}
      <path
        d="M24 5L28 20L24 24L20 20L24 5Z"
        fill="#A63A2B"
        stroke="#2B1B10"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M24 43L28 28L24 24L20 28L24 43Z"
        fill="#102845"
        stroke="#2B1B10"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M43 24L28 28L24 24L28 20L43 24Z"
        fill="#DFB986"
        stroke="#2B1B10"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M5 24L20 28L24 24L20 20L5 24Z"
        fill="#DFB986"
        stroke="#2B1B10"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle
        cx="24"
        cy="24"
        r="3.2"
        fill="#FCF7EB"
        stroke="#2B1B10"
        strokeWidth="2"
      />
    </svg>
  );
}

function PassportGlobeSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="16"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="8.5"
        ry="16"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M5 15H35" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 25H35" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 4V36" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function LuggageTagSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 14L17 6H33C34.1 6 35 6.9 35 8V32C35 33.1 34.1 34 33 34H8C6.9 34 6 33.1 6 32V16L8 14Z"
        fill="#F3DAB8"
        stroke="#2B1B10"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle
        cx="14"
        cy="13"
        r="2.6"
        fill="#FCF7EB"
        stroke="#2B1B10"
        strokeWidth="2"
      />
      <path
        d="M13 22H29M13 27H25"
        stroke="#2B1B10"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TravelPhotoScrapSvg({
  scene,
}: {
  scene: "paris" | "alps" | "tokyo";
}) {
  return (
    <svg
      viewBox="0 0 100 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="96" height="68" rx="3" fill="#FFF9EA" stroke="#725234" strokeWidth="2" />
      <rect x="8" y="8" width="84" height="48" fill={scene === "tokyo" ? "#D7DFD9" : "#D9E0DC"} />
      <circle cx="73" cy="19" r="7" fill="#D6A66A" opacity=".9" />
      {scene === "paris" && (
        <g stroke="#67503A" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 55h76M31 55l13-30 5-5 5 5 13 30M39 39h21M42 30h14M44 25h10" strokeWidth="2.5" />
          <path d="M15 55V42h12v13m48 0V36h11v19" fill="#B68E62" strokeWidth="2" />
          <path d="M17 46h8m52-5h7" strokeWidth="1.5" />
        </g>
      )}
      {scene === "alps" && (
        <g stroke="#67503A" strokeLinejoin="round">
          <path d="m8 54 21-25 10 12 16-23 28 36H8Z" fill="#A6B5A8" strokeWidth="2" />
          <path d="m31 30 5 7 5 4m13-23 8 12 6 3" stroke="#FFF9EA" strokeWidth="3" />
          <path d="M8 50q18-8 35 0t49 0v6H8Z" fill="#9AB0A5" strokeWidth="1.5" />
        </g>
      )}
      {scene === "tokyo" && (
        <g stroke="#67503A" strokeLinecap="round" strokeLinejoin="round">
          <path d="m10 53 25-28 19 17 13-12 23 24H10Z" fill="#E8E0D1" strokeWidth="2" />
          <path d="M61 54V36l13-7 13 7v18M59 37h30m-26-4 11-6 13 6m-23 9h23" strokeWidth="2" />
          <path d="M8 55h84" strokeWidth="2" />
        </g>
      )}
      <path d="M8 60h84" stroke="#BFA77F" strokeWidth="1" strokeDasharray="2 3" />
    </svg>
  );
}

function WaxSealStampSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="#A63A2B"
        stroke="#2B1B10"
        strokeWidth="2.3"
      />
      <circle
        cx="20"
        cy="20"
        r="12"
        stroke="#F6EAD4"
        strokeWidth="1.4"
        strokeDasharray="2.5 2"
      />
      <path
        d="M20 11L22.4 16.2L28 16.9L23.9 20.8L25 26.4L20 23.6L15 26.4L16.1 20.8L12 16.9L17.6 16.2L20 11Z"
        fill="#F3DAB8"
        stroke="#2B1B10"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WorldMapWatermarkSvg() {
  return (
    <svg
      viewBox="0 0 800 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.14]"
      aria-hidden="true"
    >
      {/* Stylized Vintage Continents Silhouette */}
      <path
        d="M75 68C98 55 135 58 162 74C185 88 175 118 158 136C140 154 152 178 178 196C198 210 195 252 172 278C155 296 138 278 134 252C129 220 112 195 96 172C75 142 52 82 75 68Z"
        fill="#8A5A2E"
      />
      <path
        d="M250 42C278 36 312 45 322 68C330 88 302 104 278 96C255 88 232 48 250 42Z"
        fill="#8A5A2E"
      />
      <path
        d="M365 72C405 56 468 58 525 66C585 74 648 68 692 88C722 102 718 144 686 168C652 194 608 188 574 202C542 215 515 186 485 178C452 170 448 218 424 252C402 284 366 266 358 232C348 192 332 152 346 118C354 96 346 80 365 72Z"
        fill="#8A5A2E"
      />
      <path
        d="M645 224C674 214 712 222 724 246C734 268 708 292 678 288C648 284 624 232 645 224Z"
        fill="#8A5A2E"
      />
      {/* Vintage Navigation Latitude / Longitude Arcs */}
      <path
        d="M20 160H780M400 15V305"
        stroke="#5A3821"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />
      <circle
        cx="220"
        cy="160"
        r="125"
        stroke="#5A3821"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle
        cx="580"
        cy="160"
        r="125"
        stroke="#5A3821"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
    </svg>
  );
}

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
  const shouldReduceMotion = useReducedMotion();

  // Pre-render Loading Gate state
  const [appReady, setAppReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(20);
  const [loadingStage, setLoadingStage] = useState(
    "Preparing Travel Journal..."
  );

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

  // Spin roller & Paper Airplane Flight state
  const [isSpinning, setIsSpinning] = useState(false);
  const [planeFlightPhase, setPlaneFlightPhase] = useState<
    "docked" | "flying" | "landing"
  >("docked");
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
  const planeLandingTimerRef = useRef<number | null>(null);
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
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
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
        setLoadingStage("Loading passenger manifest...");
        const res = await fetch(`${API_BASE}/api/state`, { cache: "no-store" });
        if (!res.ok) throw new Error("Backend not reachable");
        const data: AppState = await res.json();
        if (cancelled) return;

        setState(data);
        syncSettingsDraft(data.settings);

        setLoadingProgress(75);
        setLoadingStage("Stamping travel journal assets...");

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
        setLoadingStage("Ready for Departure");
        window.setTimeout(() => {
          if (!cancelled) setAppReady(true);
        }, 360);
      } catch {
        if (cancelled) return;
        setLoadingProgress(100);
        setLoadingStage("Ready for Departure");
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
      "#102845",
      "#A63A2B",
      "#DFB986",
      "#C88A3B",
      "#4A321F",
      "#FCF7EB",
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
      disableForReducedMotion: true,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 60,
        angle: 60,
        spread: 65,
        scalar: size,
        origin: { x: 0.05, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 60,
        angle: 120,
        spread: 65,
        scalar: size,
        origin: { x: 0.95, y: 0.65 },
        colors,
        disableForReducedMotion: true,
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
            disableForReducedMotion: true,
          });
        }, at)
      );
    });
  }, []);

  // Execute Spin + Paper Airplane Around-the-World Flight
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
      setPlaneFlightPhase("flying");
      setCurrentWinner(null);
      soundRef.current?.stop();
      confettiTimersRef.current.forEach((t) => window.clearTimeout(t));
      confettiTimersRef.current = [];

      const res = await fetch(`${API_BASE}/api/spin`, { method: "POST" });
      const payload = await res.json();
      if (!res.ok) {
        setIsSpinning(false);
        setPlaneFlightPhase("docked");
        notify("err", payload.error || "Unable to spin right now.");
        return;
      }

      const spinData: SpinResponse = payload;
      const items = spinData.reel_names;
      setReelItems(items);
      setReelIndex(0);

      let step = 0;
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
          // Winner found! Paper airplane glides back to the button dock
          setCurrentWinner(spinData.winner);
          setState(spinData.state);
          setIsSpinning(false);
          setPlaneFlightPhase("landing");
          if (planeLandingTimerRef.current) {
            window.clearTimeout(planeLandingTimerRef.current);
          }
          planeLandingTimerRef.current = window.setTimeout(() => {
            setPlaneFlightPhase("docked");
          }, 680);

          if (soundOnRef.current) soundRef.current?.playWin();
          fireCelebrationConfetti();
        }
      };

      spinTimerRef.current = window.setTimeout(advanceReel, waitFor(1));
    } catch {
      setIsSpinning(false);
      setPlaneFlightPhase("docked");
      notify("err", "Network error while spinning.");
    }
  };

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      if (planeLandingTimerRef.current)
        window.clearTimeout(planeLandingTimerRef.current);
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
    return remaining.length > 0
      ? remaining.map((p) => p.name)
      : state.names.map((p) => p.name);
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
      {/* PRE-RENDER LOADING SCREEN GATE — TRAVEL JOURNAL EDITION */}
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
                animate={{ y: [0, -6, 0], rotate: [-2, 3, -2] }}
                transition={{ duration: 1.8, repeat: Infinity }}
                className="w-20 h-20 mb-4 flex items-center justify-center"
              >
                <PaperAirplaneSvg className="w-18 h-18" />
              </motion.div>

              <span className="font-mono text-[10px] font-extrabold tracking-[0.22em] uppercase px-3 py-0.5 rounded-full bg-[#F3DAB8] border border-[#2B1B10] text-[#4A321F] mb-2">
                WORLD EXPEDITION JOURNAL
              </span>
              <h1 className="font-journal text-3xl font-black tracking-tight text-[#2B1B10] mb-1.5">
                JomSpin
              </h1>
              <p className="text-sm font-semibold text-[#6E5239] mb-6">
                {loadingStage}
              </p>

              <div className="w-full h-4 bg-[#EBD8BA] border-2 border-[#2B1B10] rounded-full overflow-hidden p-0.5 shadow-[3px_3px_0px_#2B1B10]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#102845] via-[#A63A2B] to-[#C88A3B]"
                  initial={{ width: "15%" }}
                  animate={{ width: `${loadingProgress}%` }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 100% FULL-BLEED APPLICATION SHELL (RESPECTS USER WALLPAPER IF SET) */}
      <div
        className="ui-scale app-shell w-full relative flex flex-col mint-grid-bg transition-all duration-300"
        style={
          resolvedWallpaperUrl
            ? {
                backgroundImage: `linear-gradient(180deg, rgba(246, 239, 226, 0.72) 0%, rgba(246, 239, 226, 0.84) 100%), url("${resolvedWallpaperUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
              }
            : undefined
        }
      >
        {/* TOP NAVIGATION BAR — 100% FULL WIDTH */}
        <header className="travel-journal-header w-full px-6 lg:px-10 pt-5 pb-3 flex items-center justify-between gap-4 z-20">
          <button
            type="button"
            onClick={() => setActiveView("spin")}
            className="flex items-center gap-3.5 group text-left focus:outline-none cursor-pointer"
          >
            <div className="relative">
              <img
                src="/logo.svg"
                alt="JomSpin"
                className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl border-2 border-[#2B1B10] shadow-[3px_3px_0px_#2B1B10] transition-transform group-hover:scale-105"
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#FCF7EB] border border-[#2B1B10] flex items-center justify-center">
                <CompassRoseSvg className="w-4 h-4" />
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-journal text-2xl sm:text-3xl font-black tracking-tight text-[#2B1B10] leading-none">
                JomSpin
              </span>
              <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase text-[#6E5239] mt-0.5">
                WORLD JOURNAL EDITION
              </span>
            </div>
          </button>

          {/* Top Right Action Controls */}
          <div className="flex items-center gap-2.5">
            {activeView === "names" && (
              <button
                type="button"
                onClick={() => setActiveView("spin")}
                className="neo-morph-pill px-4 py-2.5 bg-[#F3DAB8] text-[#2B1B10] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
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
              className="neo-morph-pill px-4 py-2.5 bg-[#FCF7EB] text-[#2B1B10] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              title="Settings"
              aria-label="Settings"
            >
              <CompassRoseSvg className="w-5 h-5" />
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
                    ? "bg-[#F3DAB8] text-[#2B1B10]"
                    : "bg-[#102845] text-[#FCF7EB]"
                }`}
              >
                {toast.type === "ok" ? (
                  <CheckCircle weight="fill" className="w-5 h-5 text-[#4A321F]" />
                ) : (
                  <WarningCircle weight="fill" className="w-5 h-5 text-[#F3DAB8]" />
                )}
                <span>{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* VIEW 1: MAIN SPIN STAGE — JOURNAL PAPER AROUND THE WORLD EDITION */}
        {activeView === "spin" && (
          <main className="flex-1 w-full px-6 lg:px-10 pb-6 pt-2 flex flex-col justify-between z-10 min-h-0">
            {/* Centered Main Stage: Event Title + 3 Journal Counter Cards + Slot Machine Card */}
            <div className="flex-1 @container/stage w-[88%] sm:w-[82%] lg:w-[76%] max-w-6xl mx-auto flex flex-col items-center justify-center gap-4 sm:gap-5 min-h-0">
              {/* Editable Event Title */}
              <div className="journal-title-scrap w-full flex flex-col items-center justify-center text-center mb-4 sm:mb-6 lg:mb-7 relative">
                <h1
                  style={nameLength(state.settings.event_title || "JomSpin")}
                  className="event-title font-journal font-black tracking-tight text-[#4A321F] leading-none">
                  {state.settings.event_title || "JomSpin"}
                </h1>
              </div>

              {/* 3 TRAVEL JOURNAL COUNTER CARDS */}
              <div className="w-full grid grid-cols-3 gap-4 sm:gap-5">
                {/* Card 1: Parchment Log Card */}
                <div className="neo-morph-card journal-ticket journal-ticket-manifest px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center overflow-hidden">
                  <div className="washi-tape absolute -top-1.5 left-1/2 -translate-x-1/2 w-16 h-3 rotate-[-1.5deg]" />
                  <div className="journal-photo-mat journal-photo-paris" aria-hidden="true">
                    <TravelPhotoScrapSvg scene="paris" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-widest uppercase text-[#6E5239] mb-0.5">
                    <span>MANIFEST</span>
                  </div>
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2B1B10]">
                    {state.total_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#6E5239] mt-0.5">
                    Total Names
                  </span>
                </div>

                {/* Card 2: Kraft Boarding Pass Card */}
                <div className="neo-morph-matcha journal-ticket journal-ticket-boarding px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center overflow-hidden">
                  <div className="washi-tape absolute -top-1.5 left-1/2 -translate-x-1/2 w-16 h-3 rotate-[1.5deg]" />
                  <div className="journal-photo-mat journal-photo-alps" aria-hidden="true">
                    <TravelPhotoScrapSvg scene="alps" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-widest uppercase text-[#4A321F] mb-0.5">
                    <span>BOARDING</span>
                  </div>
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2B1B10]">
                    {state.remaining_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#4A321F] mt-0.5">
                    Remaining
                  </span>
                </div>

                {/* Card 3: Deep Passport Navy & Gold Foil Card */}
                <div className="neo-morph-pink journal-ticket journal-ticket-stamped px-4 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center overflow-hidden">
                  <div className="journal-photo-mat journal-photo-tokyo" aria-hidden="true">
                    <TravelPhotoScrapSvg scene="tokyo" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-widest uppercase text-[#E6C18D]/85 mb-0.5">
                    <PassportGlobeSvg className="w-3.5 h-3.5 text-[#E6C18D]" />
                    <span>PASSPORT STAMPED</span>
                  </div>
                  <span className="font-mono text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#FCF7EB]">
                    {state.drawn_count}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#E6C18D] mt-0.5">
                    Drawn Out
                  </span>
                </div>
              </div>

              {/* SLOT MACHINE JOURNAL STAGE CARD */}
              <div className="journal-page-card w-full flex flex-col justify-center neo-morph-card p-6 sm:p-7 lg:p-8 relative overflow-visible">
                {/* Vintage Airmail Top Strip inside card */}
                <div className="airmail-strip h-2 w-full rounded-full border border-[#2B1B10]/60 mb-4 opacity-85" />

                {/* Corner Postmark Badge */}
                <div className="hidden sm:flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-widest text-[#6E5239] mb-2 px-1">
                  <span>FLIGHT LOG // PAR AVION — AIRMAIL</span>
                  <span>ROUND #{state.current_round + (isSpinning ? 1 : 0)}</span>
                </div>

                {/* 3-Row Vertical Slot Window with World Map Watermark & Flying Paper Airplane */}
                <div className="neo-morph-well journal-reel-window relative h-48 sm:h-52 lg:h-56 w-full overflow-hidden grid grid-rows-[1fr_auto_1fr] items-center px-8 py-3 select-none">
                  {/* Subtle Vintage World Map & Navigation Grid inside Slot Well */}
                  <WorldMapWatermarkSvg />

                  {/* Animated Flight Route Trail & Soaring Paper Airplane during Spin! */}
                  <AnimatePresence>
                    {planeFlightPhase === "flying" && (
                      <motion.div
                        key="soaring-paper-plane-layer"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
                      >
                        {/* Dashed flight path arc */}
                        <svg viewBox="0 0 800 220" fill="none" className="w-full h-full opacity-35">
                          <path d="M 48 164 Q 220 28, 395 104 T 750 72" stroke="#A63A2B" strokeWidth="2" strokeDasharray="3 10" strokeLinecap="round" />
                        </svg>

                        {/* Paper Airplane soaring across the world map while names spin */}
                        <motion.div
                          initial={{ x: "-8%", y: "66%", rotate: -8, scale: 0.9, opacity: 0 }}
                          animate={{
                            x: ["-8%", "18%", "46%", "74%", "108%"],
                            y: ["66%", "43%", "26%", "32%", "58%"],
                            rotate: [-8, -4, 1, 7, 12],
                            scale: [0.9, 0.96, 1, 0.96, 0.9],
                            opacity: [0, 1, 1, 1, 0],
                          }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 3.2,
                            repeat: Infinity,
                            ease: "easeInOut",
                            repeatDelay: 0.2,
                          }}
                          className="absolute top-0 left-0 w-full h-full"
                        >
                          <PaperAirplaneSvg className="w-8 h-8 sm:w-9 sm:h-9 filter drop-shadow-[2px_3px_2px_rgba(43,27,16,0.24)]" />
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Left & Right Vintage Compass / Ticket Pointers */}
                  <div className="pointer-events-none absolute inset-y-0 left-2.5 sm:left-4 flex items-center z-20">
                    <CompassRoseSvg className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[2px_2px_0px_#2B1B10]" />
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 right-2.5 sm:right-4 flex items-center z-20">
                    <CompassRoseSvg className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[2px_2px_0px_#2B1B10]" />
                  </div>

                  {/* Center Boarding Pass / Journal Highlight Frame */}
                  <div className="pointer-events-none absolute inset-x-5 top-1/2 -translate-y-1/2 h-16 sm:h-20 rounded-2xl bg-[#FFFDF7]/96 border-2.5 border-[#2B1B10] shadow-[0_4px_14px_rgba(43,27,16,0.12)] flex items-center justify-between px-3">
                    <div className="w-full h-full border border-dashed border-[#8C653E]/45 rounded-xl" />
                  </div>

                  {/* Top ghost row */}
                  <div className="z-10 h-full w-full flex items-center justify-center min-w-0 text-base sm:text-lg font-bold text-[#6E5239]/55 px-6 sm:px-10">
                    <span className="truncate">{prevReelName || "\u00A0"}</span>
                  </div>

                  {/* Center Active Winner / Rolling Row */}
                  <div className="z-10 h-16 sm:h-20 w-full flex items-center justify-center px-6 sm:px-12 overflow-hidden">
                    <motion.div
                      key={
                        isSpinning
                          ? `spin-${reelIndex}`
                          : `win-${activeReelName}`
                      }
                      initial={{
                        y: isSpinning ? 16 : 8,
                        opacity: isSpinning ? 0.7 : 0,
                      }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{
                        duration: isSpinning ? 0.045 : 0.22,
                        ease: "easeOut",
                      }}
                      style={nameLength(activeReelName)}
                      className={`reel-name w-full text-center font-extrabold tracking-tight ${
                        currentWinner && !isSpinning
                          ? "font-journal reel-name-lg text-[#4A321F]"
                          : isSpinning
                          ? "text-[#102845]"
                          : "font-journal text-[#2B1B10]"
                      }`}
                    >
                      {activeReelName}
                    </motion.div>
                  </div>

                  {/* Bottom ghost row */}
                  <div className="z-10 h-full w-full flex items-center justify-center min-w-0 text-base sm:text-lg font-bold text-[#6E5239]/55 px-6 sm:px-10">
                    <span className="truncate">{nextReelName || "\u00A0"}</span>
                  </div>
                </div>

                {/* Primary CTA Button Row — Paper Airplane Takeoff & Return Button */}
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3 relative">
                  {state.total_count === 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveView("names")}
                      className="neo-morph-btn-lg w-full sm:w-auto px-10 py-3.5 bg-[#F3DAB8] text-[#2B1B10] text-lg sm:text-xl font-extrabold tracking-wide flex items-center justify-center gap-3 cursor-pointer"
                    >
                      <LuggageTagSvg className="w-6 h-6" />
                      <span>ADD NAMES TO START</span>
                    </button>
                  ) : state.remaining_count === 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowResetModal(true)}
                      className="neo-morph-btn-lg w-full sm:w-auto px-10 py-3.5 bg-[#F3DAB8] text-[#2B1B10] text-lg sm:text-xl font-extrabold tracking-wide flex items-center justify-center gap-3 cursor-pointer"
                    >
                      <ArrowsClockwise weight="bold" className="w-5 h-5" />
                      <span>RESET POOL</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSpin}
                      disabled={isSpinning}
                      className="neo-morph-btn-lg group w-full sm:w-auto sm:min-w-[310px] px-6 sm:px-11 py-4 bg-gradient-to-r from-[#F6E3C5] via-[#E8C594] to-[#D8A462] text-[#2B1B10] text-xl sm:text-2xl font-black tracking-wide flex items-center justify-center gap-3.5 disabled:opacity-85 cursor-pointer overflow-visible"
                    >
                      {/* Animated Paper Airplane Icon inside the Button */}
                      <div className="relative w-8 h-8 flex items-center justify-center">
                        <AnimatePresence initial={false}>
                          {planeFlightPhase === "docked" && (
                            <motion.div
                              key="plane-docked"
                              className="absolute inset-0 flex items-center justify-center"
                              initial={{ opacity: 0, scale: 0.86, rotate: -12 }}
                              animate={{ opacity: 1, scale: 1, rotate: 0 }}
                              exit={{ opacity: 0, scale: 0.92 }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
                            >
                              <PaperAirplaneSvg className="w-8 h-8 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </motion.div>
                          )}

                          {planeFlightPhase === "flying" && (
                            <motion.div
                              key="plane-in-flight-compass"
                              className="absolute inset-0 flex items-center justify-center"
                              initial={{ scale: 0.82, opacity: 0, rotate: -10 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.92, opacity: 0 }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
                            >
                              <CompassRoseSvg className="w-7 h-7" />
                            </motion.div>
                          )}

                          {planeFlightPhase === "landing" && (
                            <motion.div
                              key="plane-landing"
                              className="absolute inset-0 flex items-center justify-center"
                              initial={{ scale: 0.7, opacity: 0, rotate: -14 }}
                              animate={{ scale: 1, opacity: 1, rotate: 0 }}
                              exit={{ scale: 0.92, opacity: 0 }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: "easeOut" }}
                            >
                              <PaperAirplaneSvg className="w-8 h-8" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <span className="font-journal tracking-wider">
                        {isSpinning
                          ? "FLYING AROUND..."
                          : planeFlightPhase === "landing"
                          ? "LANDED! SPIN AGAIN"
                          : "SPIN NOW"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Action Bar: Add Name (Luggage Tag Left) & Winners (Wax Seal Right) */}
            <div className="journal-bottom-actions w-full mt-4 flex items-center justify-between gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setActiveView("names")}
                disabled={isSpinning}
                className="neo-morph-pill px-3 sm:px-5 py-3 whitespace-nowrap bg-[#F3DAB8] text-[#2B1B10] font-extrabold text-[13px] sm:text-base flex items-center gap-1.5 sm:gap-2.5 disabled:opacity-50 cursor-pointer"
              >
                <LuggageTagSvg className="w-5 h-5" />
                <span>Add Name</span>
                <span className="px-2.5 py-0.5 text-xs font-mono bg-[#FCF7EB] border-2 border-[#2B1B10] rounded-full">
                  {state.total_count}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowWinnersDrawer(true)}
                className="neo-morph-pill px-3 sm:px-5 py-3 whitespace-nowrap bg-[#FCF7EB] text-[#2B1B10] font-extrabold text-[13px] sm:text-base flex items-center gap-1.5 sm:gap-2.5 cursor-pointer"
                title="Winners List"
              >
                <WaxSealStampSvg className="w-5 h-5" />
                <span>Winners</span>
                <span className="px-2.5 py-0.5 text-xs font-mono font-extrabold bg-[#F3DAB8] border-2 border-[#2B1B10] rounded-full">
                  {state.drawn_count}
                </span>
              </button>
            </div>
          </main>
        )}

        {/* VIEW 2: PARTICIPANT NAMES MENU — TRAVEL MANIFEST & LOGBOOK */}
        {activeView === "names" && (
          <main className="flex-1 w-full px-6 lg:px-10 pb-6 pt-2 flex flex-col z-10 min-h-0">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
              {/* Left Column: Add Single or Bulk Names */}
              <div className="lg:col-span-5 flex flex-col gap-6 min-h-0">
                <form
                  onSubmit={handleAddSingleName}
                  className="neo-morph-card journal-paper-form p-6 shrink-0"
                >
                  <div className="flex items-center gap-2.5 mb-3">
                    <LuggageTagSvg className="w-5 h-5" />
                    <h2 className="font-journal text-lg font-black text-[#2B1B10]">
                      Add Name
                    </h2>
                  </div>
                  <label
                    htmlFor="single-name-input"
                    className="block text-xs font-bold uppercase tracking-wider text-[#6E5239] mb-2"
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
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFFDF7] border-2 border-[#2B1B10] text-sm font-bold text-[#2B1B10] placeholder:text-[#6E5239]/55 focus:outline-none focus:ring-2 focus:ring-[#C88A3B]"
                    />
                    <button
                      type="submit"
                      className="neo-morph-pill px-6 py-2.5 bg-[#F3DAB8] text-[#2B1B10] font-extrabold text-sm cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div className="neo-morph-card journal-paper-stack p-6 flex-1 flex flex-col min-h-[300px]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <ListPlus
                        weight="bold"
                        className="w-5 h-5 text-[#4A321F]"
                      />
                      <h2 className="font-journal text-lg font-black text-[#2B1B10]">
                        Bulk Add Names
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadSampleNames}
                      className="text-xs font-extrabold text-[#A63A2B] underline cursor-pointer"
                    >
                      + Load Sample Names
                    </button>
                  </div>
                  <label
                    htmlFor="bulk-names-textarea"
                    className="block text-xs font-bold text-[#6E5239] mb-2"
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
                    className="w-full flex-1 min-h-[160px] resize-none p-3.5 rounded-xl bg-[#FFFDF7] border-2 border-[#2B1B10] text-sm font-semibold text-[#2B1B10] placeholder:text-[#6E5239]/50 focus:outline-none focus:ring-2 focus:ring-[#C88A3B]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBulkNames}
                    className="mt-3 w-full neo-morph-pill py-3 bg-[#102845] text-[#FCF7EB] font-extrabold text-sm cursor-pointer shrink-0 flex items-center justify-center gap-2"
                  >
                    <PaperAirplaneSvg className="w-5 h-5" />
                    <span>Add All Names</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Participant List */}
              <div className="lg:col-span-7 neo-morph-card journal-paper-stack journal-guestbook p-6 flex flex-col min-h-[420px]">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0">
                  <div>
                    <h2 className="font-journal text-lg font-black text-[#2B1B10]">
                      Name List ({state.total_count})
                    </h2>
                    <p className="text-xs font-semibold text-[#6E5239]">
                      {state.remaining_count} remaining · {state.drawn_count}{" "}
                      drawn
                    </p>
                  </div>

                  {state.total_count > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowClearAllModal(true)}
                      className="neo-morph-pill px-3.5 py-1.5 bg-[#F3DEC0] text-[#2B1B10] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash
                        weight="bold"
                        className="w-3.5 h-3.5 text-[#A63A2B]"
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
                      className="w-4 h-4 text-[#6E5239] absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name..."
                      aria-label="Search name"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FFFDF7] border-2 border-[#2B1B10] text-xs font-bold text-[#2B1B10] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(["all", "remaining", "drawn"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFilterMode(mode)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase border-2 border-[#2B1B10] cursor-pointer ${
                          filterMode === mode
                            ? "bg-[#F3DAB8] text-[#2B1B10]"
                            : "bg-[#FFFDF7] text-[#6E5239]"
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
                    <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center border-2 border-dashed border-[#2B1B10]/30 rounded-2xl p-6">
                      <CompassRoseSvg className="w-8 h-8 mb-2 opacity-60" />
                      <p className="text-sm font-bold text-[#6E5239]">
                        {state.total_count === 0
                          ? "No names added yet."
                          : "No names match your search."}
                      </p>
                    </div>
                  ) : (
                    filteredNames.map((p, idx) => (
                      <div
                        key={p.id}
                        className={`px-4 py-2.5 rounded-xl border-2 border-[#2B1B10] flex items-center justify-between gap-3 shrink-0 ${
                          p.drawn_round === null
                            ? "bg-[#FFFDF7]"
                            : "bg-[#F3DEC0]/75"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#EBD8BA] border border-[#2B1B10]">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-sm text-[#2B1B10] truncate">
                            {p.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {p.drawn_round === null ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#F3DAB8] text-[#2B1B10] border border-[#2B1B10]">
                              Boarding
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#102845] text-[#FCF7EB] border border-[#2B1B10]">
                              Stamped #{p.drawn_round}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteName(p.id, p.name)}
                            className="p-1.5 rounded-lg bg-[#FFFDF7] hover:bg-[#F3DEC0] border border-[#2B1B10] text-[#2B1B10] cursor-pointer"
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
              className="fixed inset-0 z-50 bg-[#09182B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-md w-full p-6"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#F3DEC0] border-2 border-[#2B1B10]">
                    Confirm Reset
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="p-1.5 rounded-lg border-2 border-[#2B1B10] bg-[#FFFDF7] cursor-pointer"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-journal text-xl font-black text-[#2B1B10] mb-2">
                  Restore All Drawn Names?
                </h3>
                <p className="text-sm font-medium text-[#6E5239] mb-6">
                  Return all{" "}
                  <strong className="text-[#2B1B10]">{state.drawn_count}</strong>{" "}
                  drawn winners back into the pool so all {state.total_count}{" "}
                  names are ready to spin again.
                </p>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="neo-morph-pill px-4 py-2 bg-[#FFFDF7] text-[#2B1B10] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="neo-morph-pill px-5 py-2 bg-[#F3DAB8] text-[#2B1B10] text-sm font-extrabold cursor-pointer"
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
              className="fixed inset-0 z-50 bg-[#09182B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-md w-full p-6"
              >
                <h3 className="font-journal text-xl font-black text-[#2B1B10] mb-2">
                  Delete All {state.total_count} Names?
                </h3>
                <p className="text-sm font-medium text-[#6E5239] mb-6">
                  This removes every name from the list. To return drawn winners
                  to the pool without deleting them, use <strong>Reset</strong>{" "}
                  instead.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowClearAllModal(false)}
                    className="neo-morph-pill px-4 py-2 bg-[#FFFDF7] text-[#2B1B10] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllNames}
                    className="neo-morph-pill px-5 py-2 bg-[#A63A2B] text-[#FCF7EB] text-sm font-extrabold cursor-pointer"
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
              className="fixed inset-0 z-50 bg-[#09182B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.form
                onSubmit={handleSaveSettings}
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-xl w-full p-6 sm:p-7 max-h-[calc(96dvh/var(--ui,1))] overflow-y-auto"
              >
                <div className="flex items-center justify-between pb-4 mb-5 border-b-2 border-[#2B1B10]/15">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#F3DAB8] border-2 border-[#2B1B10] flex items-center justify-center shadow-[2px_2px_0px_#2B1B10]">
                      <CompassRoseSvg className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-journal text-xl font-black text-[#2B1B10] leading-tight">
                        Settings
                      </h3>
                      <p className="text-xs font-semibold text-[#6E5239]">
                        Customize event appearance & quick controls
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="w-9 h-9 rounded-xl border-2 border-[#2B1B10] bg-[#FFFDF7] hover:bg-[#F3DEC0] flex items-center justify-center shadow-[2px_2px_0px_#2B1B10] cursor-pointer transition-colors"
                  >
                    <X weight="bold" className="w-4 h-4 text-[#2B1B10]" />
                  </button>
                </div>

                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="event-title-input"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#4A321F] mb-2"
                    >
                      Event Title
                    </label>
                    <input
                      id="event-title-input"
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="JomSpin"
                      className="w-full h-11 px-4 rounded-xl bg-[#FFFDF7] border-2 border-[#2B1B10] text-sm font-bold text-[#2B1B10] focus:outline-none focus:ring-2 focus:ring-[#C88A3B]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wallpaper-url-input"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#4A321F] mb-2"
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
                        className="shrink-0 sm:shrink sm:flex-1 h-11 px-4 rounded-xl bg-[#FFFDF7] border-2 border-[#2B1B10] text-xs font-bold text-[#2B1B10] focus:outline-none focus:ring-2 focus:ring-[#C88A3B]"
                      />

                      <label className="neo-morph-pill h-11 px-4 bg-[#EBD8BA] hover:bg-[#F3DAB8] text-[#2B1B10] text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer">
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
                          className="neo-morph-pill h-11 px-3.5 bg-[#FFFDF7] hover:bg-[#F3DEC0] text-[#4A321F] text-xs font-extrabold shrink-0 whitespace-nowrap cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Controls: Sound, Full Screen, and Reset Pool */}
                  <div className="pt-4 border-t-2 border-[#2B1B10]/15">
                    <span className="block text-xs font-extrabold uppercase tracking-wider text-[#4A321F] mb-2.5">
                      Controls & Actions
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className={`neo-morph-pill h-11 px-3 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                          state.settings.sound_enabled
                            ? "bg-[#F3DAB8] text-[#2B1B10]"
                            : "bg-[#FFFDF7] text-[#2B1B10]"
                        }`}
                      >
                        {state.settings.sound_enabled ? (
                          <SpeakerHigh
                            weight="bold"
                            className="w-4 h-4 shrink-0 text-[#2B1B10]"
                          />
                        ) : (
                          <SpeakerSlash
                            weight="bold"
                            className="w-4 h-4 shrink-0 text-[#4A321F]"
                          />
                        )}
                        <span>
                          {state.settings.sound_enabled
                            ? "Sound: ON"
                            : "Sound: OFF"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className={`neo-morph-pill h-11 px-3 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                          isFullscreen
                            ? "bg-[#F3DAB8] text-[#2B1B10]"
                            : "bg-[#FFFDF7] text-[#2B1B10]"
                        }`}
                      >
                        {isFullscreen ? (
                          <CornersIn
                            weight="bold"
                            className="w-4 h-4 shrink-0 text-[#2B1B10]"
                          />
                        ) : (
                          <CornersOut
                            weight="bold"
                            className="w-4 h-4 shrink-0 text-[#4A321F]"
                          />
                        )}
                        <span>{isFullscreen ? "Windowed" : "Full Screen"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSettingsModal(false);
                          setShowResetModal(true);
                        }}
                        disabled={isSpinning || state.drawn_count === 0}
                        className="neo-morph-pill h-11 px-3 bg-[#F3DEC0] text-[#2B1B10] font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-45 cursor-pointer"
                      >
                        <ArrowsClockwise
                          weight="bold"
                          className="w-4 h-4 shrink-0 text-[#4A321F]"
                        />
                        <span>Reset Pool ({state.drawn_count})</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t-2 border-[#2B1B10]/15 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="neo-morph-pill h-11 px-5 bg-[#FFFDF7] text-[#2B1B10] text-sm font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="neo-morph-pill h-11 px-6 bg-[#102845] text-[#FCF7EB] text-sm font-extrabold cursor-pointer"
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
              className="fixed inset-0 z-50 bg-[#09182B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 12 }}
                className="neo-morph-card max-w-lg w-full p-6 max-h-[calc(82vh/var(--ui,1))] flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <WaxSealStampSvg className="w-6 h-6" />
                    <h3 className="font-journal text-xl font-black text-[#2B1B10]">
                      Winners ({state.winners.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWinnersDrawer(false)}
                    aria-label="Close Winners"
                    className="p-1.5 rounded-lg border-2 border-[#2B1B10] bg-[#FFFDF7] cursor-pointer"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {state.winners.length === 0 ? (
                    <p className="py-12 text-center text-sm font-bold text-[#6E5239]">
                      No winners drawn yet.
                    </p>
                  ) : (
                    state.winners.map((w) => (
                      <div
                        key={w.id}
                        className="px-4 py-3 rounded-xl bg-[#F3DEC0] border-2 border-[#2B1B10] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#FFFDF7] border-2 border-[#2B1B10]">
                            Round #{w.drawn_round}
                          </span>
                          <span className="font-journal font-black text-base text-[#2B1B10]">
                            {w.name}
                          </span>
                        </div>
                        <WaxSealStampSvg className="w-5 h-5" />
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
                      className="neo-morph-pill px-4 py-2 bg-[#F3DAB8] text-[#2B1B10] text-xs font-extrabold cursor-pointer"
                    >
                      Reset Pool
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWinnersDrawer(false)}
                    className="neo-morph-pill px-5 py-2 bg-[#FFFDF7] text-[#2B1B10] text-xs font-extrabold ml-auto cursor-pointer"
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
