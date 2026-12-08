import type { RepoOverride } from "./githubConfig";

// Optional values here take precedence over the matching GitHub repository fields.
export const repoOverrides: Record<string, RepoOverride> = {
  "CodeGuard-OS-": {
    title: "CodeGuard OS",
    description: "An offline code and dependency scanner with local HTML and PDF reports.",
    category: "Security",
    tags: ["Python", "FastAPI", "Next.js", "SQLite"],
  },
  "PDFShield-Pro": {
    title: "PDFShield Pro",
    description: "A PDF security suite for local encryption and batch document workflows.",
    category: "Security",
    tags: ["TypeScript", "FastAPI", "PDF", "Docker"],
  },
  "VisionText-AI": {
    title: "VisionText AI",
    description: "Extract editable text from images, camera captures, and scanned PDFs with OCR.",
    category: "AI",
    tags: ["JavaScript", "OCR", "AI"],
    liveDemo: "https://ai-photo-to-text-website-ocr.vercel.app",
  },
  "-RepoGalaxy": {
    title: "RepoGalaxy",
    description: "Explore public GitHub repositories through an interactive project graph.",
    category: "Web",
    tags: ["JavaScript", "GitHub API", "Visualization"],
  },
  "Cookie-Sync": {
    title: "Cookie Sync",
    description: "A Manifest V3 extension for reviewing, validating, exporting, and restoring cookies locally.",
    category: "Security",
    tags: ["JavaScript", "Manifest V3", "Browser Extension"],
  },
  "Personal-AI-Assistant": {
    title: "Personal AI Assistant",
    description: "A Python assistant project exploring practical productivity and task workflows.",
    category: "AI",
    tags: ["Python", "AI", "Automation"],
  },
  "Game_Store": {
    category: "Web",
    liveDemo: "https://game-store-1-8ibl.onrender.com",
  },
};
