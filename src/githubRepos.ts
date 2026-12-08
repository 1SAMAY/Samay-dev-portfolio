import { githubConfig, type GitHubRepo, type RepoOverride } from "./githubConfig";
import { repoOverrides } from "./repoOverrides";
import { repoSnapshot } from "./repoSnapshot";

const root = document.querySelector<HTMLElement>("[data-repository-grid]");
const filtersRoot = document.querySelector<HTMLElement>("[data-repo-filters]");
const search = document.querySelector<HTMLInputElement>("[data-repo-search]");
const status = document.querySelector<HTMLElement>("[data-repo-status]");
const count = document.querySelector<HTMLElement>("[data-repo-count]");
const updated = document.querySelector<HTMLElement>("[data-repo-updated]");
const featuredNames = new Map(githubConfig.pinnedRepoNames.map((name, index) => [name.toLowerCase(), index]));
const languageRequests = new Map<string, Promise<Record<string, number> | null>>();

type RepoCache = { timestamp: number; repos: GitHubRepo[] };
let allRepos: GitHubRepo[] = [];
let activeCategory = "All";
let openCard: HTMLElement | null = null;
let openDetail: HTMLElement | null = null;
let hoverTimer = 0;
let positionFrame = 0;
let suppressFocusOpen = false;

const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]!));

const safeStorageGet = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};

const safeStorageSet = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* Caching is optional. */ }
};

const readCache = (): RepoCache | null => {
  const raw = safeStorageGet(githubConfig.cacheKey);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as RepoCache;
    if (!Array.isArray(parsed.repos) || !Number.isFinite(parsed.timestamp)) return null;
    return parsed;
  } catch { return null; }
};

const overrideFor = (name: string): RepoOverride => {
  const key = Object.keys(repoOverrides).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  return key ? repoOverrides[key] : {};
};

const repoTitle = (repo: GitHubRepo) => overrideFor(repo.name).title || repo.name;
const repoDescription = (repo: GitHubRepo) => overrideFor(repo.name).description || repo.description || "No description has been added yet.";
const repoTags = (repo: GitHubRepo) => overrideFor(repo.name).tags || repo.topics || [];
const repoCategory = (repo: GitHubRepo) => overrideFor(repo.name).category || "";
const repoDemo = (repo: GitHubRepo) => overrideFor(repo.name).liveDemo || repo.homepage || "";
const repoPreview = (repo: GitHubRepo) => overrideFor(repo.name).previewImage || "";

const safeUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch { return ""; }
};

const repoCategories = (repo: GitHubRepo) => [
  repoCategory(repo), repo.language || "", ...repoTags(repo),
].filter(Boolean);

const isExcluded = (repo: GitHubRepo) => {
  const name = repo.name.toLowerCase();
  return githubConfig.excludeRepoNames.some((excluded) => excluded.toLowerCase() === name)
    || (githubConfig.excludeForks && repo.fork)
    || (githubConfig.excludeArchived && repo.archived);
};

const sortedRepos = (repos: GitHubRepo[]) => repos.filter((repo) => !isExcluded(repo)).sort((a, b) => {
  const aPin = featuredNames.get(a.name.toLowerCase());
  const bPin = featuredNames.get(b.name.toLowerCase());
  if (aPin !== undefined || bPin !== undefined) {
    if (aPin === undefined) return 1;
    if (bPin === undefined) return -1;
    return aPin - bPin;
  }
  return Date.parse(b.updated_at || "") - Date.parse(a.updated_at || "");
});

const formatAge = (dateValue?: string) => {
  if (!dateValue) return "date unavailable";
  const days = Math.max(0, Math.floor((Date.now() - Date.parse(dateValue)) / 86_400_000));
  if (days === 0) return "updated today";
  if (days === 1) return "updated 1 day ago";
  return `updated ${days} days ago`;
};

const formatCount = (value?: number) => value === undefined ? "—" : new Intl.NumberFormat().format(value);

const cacheLanguages = (repo: GitHubRepo, languages: Record<string, number>) => {
  const key = `portfolio:languages:${repo.full_name.toLowerCase()}`;
  safeStorageSet(key, JSON.stringify({ timestamp: Date.now(), languages }));
};

const getCachedLanguages = (repo: GitHubRepo): Record<string, number> | null => {
  const raw = safeStorageGet(`portfolio:languages:${repo.full_name.toLowerCase()}`);
  if (!raw) return null;
  try {
    const cache = JSON.parse(raw) as { timestamp: number; languages: Record<string, number> };
    return Date.now() - cache.timestamp < githubConfig.languageCacheTtlMs ? cache.languages : null;
  } catch { return null; }
};

const fetchLanguages = (repo: GitHubRepo): Promise<Record<string, number> | null> => {
  const cached = getCachedLanguages(repo);
  if (cached) return Promise.resolve(cached);
  const key = repo.full_name.toLowerCase();
  const pending = languageRequests.get(key);
  if (pending) return pending;
  const url = `https://api.github.com/repos/${repo.full_name.split("/").map(encodeURIComponent).join("/")}/languages`;
  const request = fetch(url, { headers: { Accept: "application/vnd.github+json" } })
    .then((response) => response.ok ? response.json() as Promise<Record<string, number>> : null)
    .then((languages) => {
      if (languages) cacheLanguages(repo, languages);
      return languages;
    })
    .catch(() => null)
    .finally(() => languageRequests.delete(key));
  languageRequests.set(key, request);
  return request;
};

const cardMarkup = (repo: GitHubRepo, index: number) => {
  const title = repoTitle(repo);
  const description = repoDescription(repo);
  const id = `repo-detail-${repo.id}-${index}`;
  const featured = featuredNames.has(repo.name.toLowerCase());
  const image = safeUrl(repoPreview(repo));
  const stars = repo.stargazers_count === undefined ? "—" : formatCount(repo.stargazers_count);
  return `<article class="repo-card" aria-label="${escapeHtml(title)} repository" data-repo-name="${escapeHtml(repo.name)}">
    <button class="repo-card__summary" type="button" aria-label="Show ${escapeHtml(title)} details" aria-expanded="false" aria-controls="${id}">
      <div class="repo-card__title-row"><h3>${escapeHtml(title)}</h3>${featured ? '<span class="featured-badge">Featured</span>' : ""}</div>
      <p>${escapeHtml(description)}</p>
      <div class="repo-card__meta"><span class="repo-language"><i style="--language-color:${escapeHtml(languageColor(repo.language))}" aria-hidden="true"></i>${escapeHtml(repo.language || "Other")}</span><span aria-label="${stars} stars">★ ${stars}</span></div>
    </button>
    <section class="repo-detail" id="${id}" role="region" aria-label="${escapeHtml(title)} details" hidden>
      <button class="repo-detail__close" type="button" data-close-repo aria-label="Close ${escapeHtml(title)} details">×</button>
      <div class="repo-detail__content" data-detail-content></div>
    </section>
  </article>`;
};

const languageColor = (language: string | null) => ({
  Python: "#3776ab", JavaScript: "#d4b830", TypeScript: "#3178c6", PHP: "#777bb4", HTML: "#e34f26", CSS: "#663399", C: "#555555", "C++": "#f34b7d", Java: "#b07219", Go: "#00add8", Rust: "#dea584",
}[language || ""] || "var(--accent)");

const availableCategories = () => {
  const frequencies = new Map<string, number>();
  allRepos.forEach((repo) => new Set(repoCategories(repo)).forEach((category) => frequencies.set(category, (frequencies.get(category) || 0) + 1)));
  return Array.from(frequencies).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([category]) => category);
};

const renderFilters = () => {
  if (!filtersRoot) return;
  const categories = ["All", ...availableCategories()];
  if (!categories.includes(activeCategory)) activeCategory = "All";
  filtersRoot.innerHTML = categories.map((category) => `<button class="filter-chip${category === activeCategory ? " is-active" : ""}" type="button" data-repo-filter="${escapeHtml(category)}" aria-pressed="${category === activeCategory}">${escapeHtml(category)}</button>`).join("");
};

const detailMarkup = (repo: GitHubRepo, languages: Record<string, number> | null, loading: boolean) => {
  const title = repoTitle(repo);
  const tags = repoTags(repo);
  const githubUrl = safeUrl(repo.html_url);
  const demoUrl = safeUrl(repoDemo(repo));
  const imageUrl = safeUrl(repoPreview(repo));
  const languageText = loading ? "Loading language breakdown…" : languages
    ? Object.entries(languages).sort((a, b) => b[1] - a[1]).map(([name, bytes]) => `${escapeHtml(name)} (${formatCount(bytes)} bytes)`).join(" · ") || "No language data"
    : "Language breakdown is unavailable right now.";
  return `${imageUrl ? `<img class="repo-detail__image" src="${escapeHtml(imageUrl)}" width="640" height="360" alt="${escapeHtml(title)} preview" loading="lazy">` : ""}
    <h4>${escapeHtml(title)}</h4><p class="repo-detail__description">${escapeHtml(repoDescription(repo))}</p>
    <p class="repo-detail__languages"><b>Languages:</b> ${languageText}</p>
    <div class="repo-detail__tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
    <dl class="repo-detail__stats"><div><dt>Stars</dt><dd>${formatCount(repo.stargazers_count)}</dd></div><div><dt>Forks</dt><dd>${formatCount(repo.forks_count)}</dd></div><div><dt>Updated</dt><dd>${escapeHtml(formatAge(repo.updated_at))}</dd></div><div><dt>License</dt><dd>${escapeHtml(repo.license?.spdx_id || repo.license?.name || "Not specified")}</dd></div></dl>
    <div class="repo-detail__actions">${githubUrl ? `<a class="button secondary" href="${escapeHtml(githubUrl)}" target="_blank" rel="noreferrer">GitHub</a><a class="repo-detail__text-link" href="${escapeHtml(githubUrl)}" target="_blank" rel="noreferrer">View on GitHub ↗</a>` : ""}${demoUrl ? `<a class="button primary" href="${escapeHtml(demoUrl)}" target="_blank" rel="noreferrer">Live Demo</a>` : ""}</div>`;
};

const closeCard = (card = openCard, restoreFocus = false) => {
  if (!card) return;
  window.clearTimeout(hoverTimer);
  card.classList.remove("is-open");
  card.querySelector<HTMLButtonElement>(".repo-card__summary")?.setAttribute("aria-expanded", "false");
  const detail = openDetail?.dataset.repoOwner === card.dataset.repoName
    ? openDetail
    : card.querySelector<HTMLElement>(".repo-detail");
  if (detail) {
    detail.classList.remove("is-open");
    window.setTimeout(() => {
      if (!detail.classList.contains("is-open")) {
        detail.hidden = true;
        card.append(detail);
        detail.style.left = "";
        detail.style.top = "";
      }
    }, 180);
  }
  if (openCard === card) openCard = null;
  if (openDetail === detail) openDetail = null;
  if (restoreFocus) {
    suppressFocusOpen = true;
    card.querySelector<HTMLButtonElement>(".repo-card__summary")?.focus();
    queueMicrotask(() => { suppressFocusOpen = false; });
  }
};

const positionCard = (card: HTMLElement) => {
  const detail = openDetail?.dataset.repoOwner === card.dataset.repoName
    ? openDetail
    : card.querySelector<HTMLElement>(".repo-detail");
  if (!detail || detail.hidden) return;
  const cardRect = card.getBoundingClientRect();
  const detailRect = detail.getBoundingClientRect();
  const margin = 12;
  const centeredLeft = cardRect.left + (cardRect.width - detailRect.width) / 2;
  const left = Math.max(margin, Math.min(centeredLeft, window.innerWidth - detailRect.width - margin));
  const top = Math.max(margin, Math.min(cardRect.top + (cardRect.height - detailRect.height) / 2, window.innerHeight - detailRect.height - margin));
  detail.style.left = `${left}px`;
  detail.style.top = `${top}px`;
};

const requestPosition = () => {
  if (!openCard || positionFrame) return;
  positionFrame = requestAnimationFrame(() => {
    positionFrame = 0;
    if (openCard) positionCard(openCard);
  });
};

const openCardDetails = (card: HTMLElement) => {
  if (openCard === card && card.querySelector(".repo-card__summary")?.getAttribute("aria-expanded") === "true") { requestPosition(); return; }
  if (openCard && openCard !== card) closeCard(openCard);
  window.clearTimeout(hoverTimer);
  openCard = card;
  card.classList.add("is-open");
  card.querySelector<HTMLButtonElement>(".repo-card__summary")?.setAttribute("aria-expanded", "true");
  const detail = card.querySelector<HTMLElement>(".repo-detail");
  const content = card.querySelector<HTMLElement>("[data-detail-content]");
  const repo = allRepos.find((item) => item.name.toLowerCase() === card.dataset.repoName?.toLowerCase());
  if (!detail || !content || !repo) return;
  detail.dataset.repoOwner = repo.name;
  openDetail = detail;
  document.body.append(detail);
  detail.hidden = false;
  detail.classList.add("is-open");
  requestPosition();
  const cached = getCachedLanguages(repo);
  content.innerHTML = detailMarkup(repo, cached, !cached);
  if (!cached) {
    void fetchLanguages(repo).then((languages) => {
      if (openCard === card && card.getAttribute("aria-expanded") === "true") content.innerHTML = detailMarkup(repo, languages, false);
      requestPosition();
    });
  }
};

const bindCards = () => {
  root?.querySelectorAll<HTMLElement>(".repo-card").forEach((card) => {
    const summary = card.querySelector<HTMLButtonElement>(".repo-card__summary");
    summary?.addEventListener("click", () => {
      if (summary.getAttribute("aria-expanded") === "true") closeCard(card);
      else openCardDetails(card);
    });
    card.addEventListener("focusin", (event) => {
      if (event.target === summary && !suppressFocusOpen) openCardDetails(card);
    });
    card.addEventListener("focusout", () => requestAnimationFrame(() => {
      if (openCard === card && !card.matches(":focus-within") && !card.matches(":hover") && !openDetail?.matches(":hover")) closeCard(card);
    }));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && openCard === card) { event.preventDefault(); closeCard(card, true); }
    });
    card.addEventListener("click", (event) => {
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      if ((event.target as HTMLElement).closest("a, button")) return;
      if (summary?.getAttribute("aria-expanded") === "true") closeCard(card);
      else openCardDetails(card);
    });
    card.querySelector<HTMLButtonElement>("[data-close-repo]")?.addEventListener("click", () => closeCard(card, true));
    const detail = card.querySelector<HTMLElement>(".repo-detail");
    detail?.addEventListener("pointerenter", () => window.clearTimeout(hoverTimer), { passive: true });
    detail?.addEventListener("pointerleave", (event) => {
      if (event.relatedTarget instanceof Node && openCard?.contains(event.relatedTarget)) return;
      hoverTimer = window.setTimeout(() => { if (openCard && !openCard.matches(":focus-within")) closeCard(openCard); }, 100);
    }, { passive: true });
  });
};

const renderRepos = () => {
  if (!root) return;
  const query = search?.value.trim().toLowerCase() || "";
  const repos = sortedRepos(allRepos).filter((repo) => {
    const categories = repoCategories(repo);
    const text = [repo.name, repoTitle(repo), repoDescription(repo), repo.language, ...repoTags(repo), repo.license?.name].join(" ").toLowerCase();
    return (!query || text.includes(query)) && (activeCategory === "All" || categories.some((category) => category.toLowerCase() === activeCategory.toLowerCase()));
  });
  closeCard();
  root.innerHTML = repos.map(cardMarkup).join("");
  root.setAttribute("aria-busy", "false");
  if (count) count.textContent = `${repos.length} / ${sortedRepos(allRepos).length} repositories`;
  const publicCount = document.querySelector<HTMLElement>("[data-public-repo-count]");
  if (publicCount) publicCount.textContent = String(sortedRepos(allRepos).length);
  bindCards();
};

const renderSkeletons = () => {
  if (!root) return;
  root.innerHTML = Array.from({ length: 8 }, () => '<div class="repo-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>').join("");
};

const loadFromCache = () => {
  const cache = readCache();
  if (!cache) return false;
  allRepos = cache.repos;
  renderFilters();
  renderRepos();
  if (updated) updated.textContent = `Cached GitHub data from ${formatAge(new Date(cache.timestamp).toISOString()).replace("updated ", "").replace(" today", "today")}`;
  return Date.now() - cache.timestamp < githubConfig.cacheTtlMs;
};

const showError = (message: string) => {
  if (!status) return;
  status.innerHTML = `${escapeHtml(message)} <button class="repo-retry" type="button" data-retry-repos>Retry</button>`;
  status.querySelector<HTMLButtonElement>("[data-retry-repos]")?.addEventListener("click", () => { void refreshRepos(true); });
};

async function refreshRepos(force = false) {
  if (!root || !status) return;
  const cacheFresh = !force && loadFromCache();
  if (cacheFresh) {
    status.textContent = "Repository list refreshed from the local cache.";
  } else {
    if (!allRepos.length) renderSkeletons();
    status.textContent = navigator.onLine ? "Refreshing public repositories from GitHub…" : "You are offline. Showing saved repository data.";
  }
  if (!navigator.onLine) {
    if (!allRepos.length) { allRepos = repoSnapshot; renderFilters(); renderRepos(); }
    showError("GitHub is offline. Showing saved data.");
    return;
  }
  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(githubConfig.username)}/repos?per_page=100&sort=updated`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) {
      const reset = response.headers.get("X-RateLimit-Reset");
      const resetHint = response.status === 403 && reset ? ` Try again after ${new Date(Number(reset) * 1000).toLocaleTimeString()}.` : "";
      throw new Error(`GitHub returned ${response.status}.${resetHint}`);
    }
    const repos = await response.json() as GitHubRepo[];
    if (!Array.isArray(repos)) throw new Error("GitHub returned an unexpected repository list.");
    allRepos = repos;
    safeStorageSet(githubConfig.cacheKey, JSON.stringify({ timestamp: Date.now(), repos } satisfies RepoCache));
    renderFilters();
    renderRepos();
    if (updated) updated.textContent = `GitHub data updated just now · ${repos.length} public repos`;
    status.textContent = "Repository list is up to date.";
  } catch (error) {
    if (!allRepos.length) { allRepos = repoSnapshot; renderFilters(); renderRepos(); }
    showError(`${error instanceof Error ? error.message : "Could not reach GitHub."} Showing cached or bundled data.`);
  }
}

export const initGitHubRepos = () => {
  if (!root || !status) return;
  const cache = readCache();
  if (cache) {
    allRepos = cache.repos;
    renderFilters();
    renderRepos();
    if (updated) updated.textContent = `Cached data ${formatAge(new Date(cache.timestamp).toISOString())}`;
  } else {
    allRepos = [];
    renderSkeletons();
    if (count) count.textContent = "Loading repositories";
    if (updated) updated.textContent = "Loading public repository data";
  }
  filtersRoot?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-repo-filter]");
    if (!button) return;
    activeCategory = button.dataset.repoFilter || "All";
    renderFilters();
    renderRepos();
  });
  root.addEventListener("pointerover", (event) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>(".repo-card");
    if (!card || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => openCardDetails(card), 130);
  }, { passive: true });
  root.addEventListener("pointerout", (event) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>(".repo-card");
    if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => {
      if (openCard === card && !card.matches(":focus-within") && !openDetail?.matches(":hover")) closeCard(card);
    }, 100);
  }, { passive: true });
  search?.addEventListener("input", renderRepos, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    if (openCard && !openCard.contains(event.target as Node) && !openDetail?.contains(event.target as Node)) closeCard();
  }, { passive: true });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openCard) closeCard(openCard, true);
  });
  window.addEventListener("scroll", requestPosition, { passive: true });
  window.addEventListener("resize", requestPosition, { passive: true });
  void refreshRepos(false);
};
