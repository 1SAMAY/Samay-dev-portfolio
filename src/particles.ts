import { tsParticles, type Container } from "@tsparticles/engine";
import { loadSlim } from "@tsparticles/slim";

export const PARTICLE_SETTINGS = {
  desktopCount: 70,
  phoneCount: 36,
  lowPowerCount: 30,
  size: { min: 1, max: 2 },
  speed: 0.8,
  linkDistance: 180,
  linkWidth: 1,
  linkOpacity: 0.25,
  grabDistance: 260,
  grabOpacity: 0.7,
  adaptiveWindowMs: 2000,
  slowFrameBudgetMs: 12,
};

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const lowPower = (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
  || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
let container: Container | undefined;
let startPromise: Promise<void> | null = null;
let currentCount = PARTICLE_SETTINGS.desktopCount;
let refreshRate = 60;

const sampleRefreshRate = () => new Promise<number>((resolve) => {
  const samples: number[] = [];
  let previous = 0;
  const sample = (now: number) => {
    if (previous) samples.push(now - previous);
    previous = now;
    if (samples.length < 12) requestAnimationFrame(sample);
    else {
      const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      resolve(mean < 10 ? 120 : 60);
    }
  };
  requestAnimationFrame(sample);
});

const themeColors = () => {
  const light = document.body.dataset.theme === "light";
  const styles = getComputedStyle(document.body);
  return {
    background: styles.getPropertyValue("--bg").trim() || (light ? "#f7fafc" : "#050a0f"),
    accent: styles.getPropertyValue("--accent").trim() || (light ? "#14684f" : "#8ef0c8"),
    link: styles.getPropertyValue("--accent").trim() || (light ? "#14684f" : "#8ef0c8"),
  };
};

const makeOptions = () => {
  const colors = themeColors();
  currentCount = Math.min(window.innerWidth < 600 ? PARTICLE_SETTINGS.phoneCount : PARTICLE_SETTINGS.desktopCount,
    lowPower ? PARTICLE_SETTINGS.lowPowerCount : Number.POSITIVE_INFINITY);
  return {
    fpsLimit: refreshRate,
    detectRetina: true,
    pauseOnBlur: true,
    pauseOnOutsideViewport: true,
    background: { color: { value: colors.background }, opacity: 0 },
    interactivity: {
      detectsOn: "window",
      events: { onHover: { enable: true, mode: "grab" }, resize: true },
      modes: { grab: { distance: PARTICLE_SETTINGS.grabDistance, links: { opacity: PARTICLE_SETTINGS.grabOpacity } } },
    },
    particles: {
      color: { value: colors.accent },
      links: { enable: true, distance: PARTICLE_SETTINGS.linkDistance, color: colors.link, opacity: PARTICLE_SETTINGS.linkOpacity, width: PARTICLE_SETTINGS.linkWidth },
      move: { enable: !reducedMotion.matches, speed: PARTICLE_SETTINGS.speed, direction: "none", random: false, straight: false, outModes: { default: "out" } },
      number: { value: currentCount, density: { enable: true, width: 800, height: 800 } },
      opacity: { value: 0.58 },
      shape: { type: "circle" },
      size: { value: PARTICLE_SETTINGS.size },
    },
  };
};

const startParticles = () => {
  if (container || startPromise || document.body.classList.contains("effects-disabled")) return startPromise || Promise.resolve();
  startPromise = (async () => {
    await loadSlim(tsParticles);
    refreshRate = await sampleRefreshRate();
    container = await tsParticles.load({ id: "ambient-particles", options: makeOptions() });
    if (document.hidden || document.body.classList.contains("effects-disabled")) container.pause();
    else monitorFrames();
  })().finally(() => { startPromise = null; });
  return startPromise;
};

let monitorFrame = 0;
let lastFrame = 0;
let windowStart = 0;
let elapsedTotal = 0;
let elapsedFrames = 0;
let adaptationRunning = false;
let fpsPanel: HTMLElement | null = null;
let showFps = false;

const monitorFrames = () => {
  if (monitorFrame || document.hidden || !container) return;
  const frame = (now: number) => {
    monitorFrame = 0;
    if (document.hidden || !container) return;
    if (lastFrame) {
      const elapsed = now - lastFrame;
      elapsedTotal += elapsed;
      elapsedFrames += 1;
      if (showFps && fpsPanel) fpsPanel.textContent = `${Math.round(1000 / elapsed)} FPS · ${elapsed.toFixed(1)} ms`;
      if (!windowStart) windowStart = now;
      if (now - windowStart >= PARTICLE_SETTINGS.adaptiveWindowMs) {
        const average = elapsedTotal / Math.max(1, elapsedFrames);
        const frameBudget = Math.max(PARTICLE_SETTINGS.slowFrameBudgetMs, 1000 / refreshRate + 2);
        if (average > frameBudget && currentCount > PARTICLE_SETTINGS.lowPowerCount) {
          currentCount = Math.max(PARTICLE_SETTINGS.lowPowerCount, Math.floor(currentCount * 0.7));
          void container.reset({ particles: { number: { value: currentCount } } }).catch(() => {});
        }
        windowStart = now;
        elapsedTotal = 0;
        elapsedFrames = 0;
      }
    }
    lastFrame = now;
    monitorFrame = requestAnimationFrame(frame);
  };
  monitorFrame = requestAnimationFrame(frame);
};

const stopMonitor = () => {
  if (monitorFrame) cancelAnimationFrame(monitorFrame);
  monitorFrame = 0;
  lastFrame = 0;
  windowStart = 0;
  elapsedTotal = 0;
  elapsedFrames = 0;
};

const setEnabled = (enabled: boolean) => {
  document.body.classList.toggle("effects-disabled", !enabled);
  try { localStorage.setItem("background-effects", enabled ? "on" : "off"); } catch { /* Keep this choice for the page session. */ }
  if (enabled && !container) void startParticles();
  else if (enabled) { container?.play(); monitorFrames(); }
  else { container?.pause(); stopMonitor(); }
};

export const initParticles = () => {
  const toggle = document.querySelector<HTMLInputElement>("[data-background-toggle]");
  let enabled = true;
  try { enabled = localStorage.getItem("background-effects") !== "off"; } catch { /* Default to enabled. */ }
  if (toggle) toggle.checked = enabled;
  document.body.classList.toggle("effects-disabled", !enabled);
  toggle?.addEventListener("change", () => { enabled = toggle.checked; setEnabled(enabled); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { container?.pause(); stopMonitor(); }
    else if (enabled && container) { container.play(); monitorFrames(); }
  });
  document.body.addEventListener("themechange", () => {
    if (container) void container.reset(makeOptions()).catch(() => {});
  });
  if (import.meta.env.DEV) {
    fpsPanel = document.createElement("output");
    fpsPanel.className = "fps-panel";
    fpsPanel.hidden = true;
    fpsPanel.setAttribute("aria-live", "off");
    fpsPanel.textContent = "FPS monitor · F8";
    document.body.append(fpsPanel);
    document.addEventListener("keydown", (event) => {
      if (event.key === "F8") {
        showFps = !showFps;
        fpsPanel!.hidden = !showFps;
        if (showFps) monitorFrames();
      }
    });
  }
  if (enabled) void startParticles();
  window.addEventListener("pagehide", () => { stopMonitor(); void container?.destroy(); container = undefined; }, { once: true });
};
