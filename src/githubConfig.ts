export const githubConfig = {
  username: "1SAMAY",
  pinnedRepoNames: [
    "CodeGuard-OS-",
    "PDFShield-Pro",
    "VisionText-AI",
    "-RepoGalaxy",
    "Cookie-Sync",
    "Personal-AI-Assistant",
  ],
  excludeRepoNames: ["1SAMAY", "SAMAY", "Samay.github.io"],
  excludeForks: true,
  excludeArchived: true,
  cacheKey: "portfolio:github-repos:v1",
  cacheTtlMs: 60 * 60 * 1000,
  languageCacheTtlMs: 24 * 60 * 60 * 1000,
};

export type GitHubRepo = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stargazers_count?: number;
  forks_count?: number;
  updated_at?: string;
  homepage: string | null;
  license: { name: string; spdx_id?: string | null } | null;
  fork: boolean;
  archived: boolean;
};

export type RepoOverride = {
  title?: string;
  description?: string;
  category?: string;
  tags?: string[];
  liveDemo?: string;
  previewImage?: string;
};
