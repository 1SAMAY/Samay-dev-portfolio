import "../styles.css";
import { initGitHubRepos } from "./githubRepos";
import { initParticles } from "./particles";

type Theme = "light" | "dark";
const body = document.body;
const themeToggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
const navToggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
const topbar = document.querySelector<HTMLElement>(".topbar");
const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const storageGet = (key: string) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const storageSet = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* Preference storage is optional. */ }
};
const sessionGet = (key: string) => {
  try { return sessionStorage.getItem(key); } catch { return null; }
};
const sessionSet = (key: string, value: string) => {
  try { sessionStorage.setItem(key, value); } catch { /* Intro state is optional. */ }
};

const setTheme = (theme: Theme) => {
  body.dataset.theme = theme;
  storageSet("theme", theme);
  if (themeToggle) themeToggle.textContent = theme === "light" ? "Dark" : "Light";
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f7fafc" : "#050a0f");
  body.dispatchEvent(new Event("themechange"));
};

const initTheme = () => {
  const saved = storageGet("theme");
  const theme = saved === "light" || saved === "dark"
    ? saved
    : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  setTheme(theme);
  themeToggle?.addEventListener("click", () => setTheme(body.dataset.theme === "light" ? "dark" : "light"));
};

const initMobileNav = () => {
  if (!navToggle || !topbar) return;
  const nav = document.querySelector<HTMLElement>("#primary-nav");
  const mobile = matchMedia("(max-width: 720px)");
  const close = (restoreFocus = false) => {
    topbar.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open navigation");
    if (restoreFocus) navToggle.focus();
  };
  navToggle.addEventListener("click", () => {
    const opening = navToggle.getAttribute("aria-expanded") !== "true";
    topbar.classList.toggle("nav-open", opening);
    navToggle.setAttribute("aria-expanded", String(opening));
    navToggle.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
    if (opening) nav?.querySelector<HTMLAnchorElement>("a")?.focus();
  });
  nav?.addEventListener("click", (event) => { if ((event.target as HTMLElement).closest("a")) close(); });
  topbar.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && topbar.classList.contains("nav-open")) { event.preventDefault(); close(true); return; }
    if (event.key !== "Tab" || !topbar.classList.contains("nav-open")) return;
    const focusable = Array.from(topbar.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])'));
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
    else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0]?.focus(); }
  });
  document.addEventListener("pointerdown", (event) => { if (!topbar.contains(event.target as Node)) close(); }, { passive: true });
  mobile.addEventListener("change", () => close());
};

const initIntro = () => {
  const card = document.querySelector<HTMLElement>("[data-boot-card]");
  const skip = document.querySelector<HTMLButtonElement>("[data-skip-intro]");
  if (!card) return;
  if (sessionGet("portfolio-intro-seen") === "true") { card.hidden = true; return; }
  const finish = () => { sessionSet("portfolio-intro-seen", "true"); card.hidden = true; };
  const timeout = window.setTimeout(finish, prefersReducedMotion.matches ? 0 : 1100);
  skip?.addEventListener("click", () => { window.clearTimeout(timeout); finish(); }, { once: true });
};

const initCopyEmail = () => {
  const button = document.querySelector<HTMLButtonElement>("[data-copy-email]");
  const feedback = document.querySelector<HTMLElement>("[data-copy-feedback]");
  button?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("samay4932@gmail.com");
      if (feedback) feedback.textContent = "Copied";
      window.setTimeout(() => { if (feedback) feedback.textContent = ""; }, 1800);
    } catch { if (feedback) feedback.textContent = "Copy unavailable; use the email link."; }
  });
};

const initScrollReveal = () => {
  const targets = document.querySelectorAll<HTMLElement>(".section-head, .hero-copy, .terminal-card, .stack-groups, .about-copy, .about-card, .contact-card");
  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) { targets.forEach((target) => target.classList.add("is-visible")); return; }
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    observer.unobserve(entry.target);
  }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  targets.forEach((target) => { target.classList.add("reveal"); observer.observe(target); });
};

initTheme();
initMobileNav();
initIntro();
initCopyEmail();
initScrollReveal();
initGitHubRepos();
initParticles();
