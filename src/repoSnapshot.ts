import type { GitHubRepo } from "./githubConfig";

const snapshot: Array<[string, string, string | null, string[], string | null]> = [
  ["CodeGuard-OS-", "An offline code and dependency scanner with local reports.", "Python", ["security", "fastapi", "nextjs", "sqlite"], null],
  ["PDFShield-Pro", "A PDF security suite for local encryption and batch document workflows.", "TypeScript", ["security", "pdf", "fastapi", "docker"], null],
  ["VisionText-AI", "Extract editable text from images, camera captures, and scanned PDFs with OCR.", "JavaScript", ["ai", "ocr", "web"], "https://ai-photo-to-text-website-ocr.vercel.app"],
  ["-RepoGalaxy", "Explore public GitHub repositories through an interactive project graph.", "JavaScript", ["web", "visualization", "github-api"], null],
  ["Cookie-Sync", "A Manifest V3 extension for reviewing and managing browser cookies locally.", "JavaScript", ["security", "extension", "browser"], null],
  ["Personal-AI-Assistant", "A Python assistant project exploring practical productivity workflows.", "Python", ["ai", "automation"], null],
  ["DevDock", "A developer-focused workspace concept for organizing tools and daily work.", "JavaScript", ["web", "productivity"], null],
  ["AirTouch", "A Python webcam controller using hand gestures for cursor and system actions.", "Python", ["ai", "computer-vision", "desktop"], null],
  ["DontTrust", "A Windows-style Python desktop simulation with a command-prompt interface.", "Python", ["security", "desktop", "simulation"], null],
  ["media-downloader-extension", "A browser extension for supported media download workflows.", "JavaScript", ["extension", "browser"], null],
  ["Game_Store", "A game store concept for browsing titles, categories, and products.", "PHP", ["web", "game"], "https://game-store-1-8ibl.onrender.com"],
  ["Fun-Game", "A Whack-a-Mole browser game with a timer, scoring, and combo bonuses.", "JavaScript", ["game", "web"], null],
  ["SAMAY-PORTFOLIO", "A portfolio experience with animated sections and project cards.", "TypeScript", ["portfolio", "web", "react"], "https://project-goal-create-a-modern-futuri.vercel.app"],
  ["Samay-dev-portfolio", "Samay Dudharejiya’s full-stack developer portfolio.", "TypeScript", ["portfolio", "web", "vite"], "https://samay-dev-portfolio.vercel.app"],
];

export const repoSnapshot: GitHubRepo[] = snapshot.map(([name, description, language, topics, homepage], index) => ({
  id: index + 1,
  name,
  full_name: `1SAMAY/${name}`,
  html_url: `https://github.com/1SAMAY/${encodeURIComponent(name)}`,
  description,
  language,
  topics,
  homepage,
  license: null,
  fork: false,
  archived: false,
}));
