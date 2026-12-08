# Samay Dudharejiya — Developer Portfolio

A responsive portfolio for full-stack, security, OCR, browser extension, and desktop software projects.

## Features

- Public GitHub repositories load automatically, with a bundled snapshot for offline or API failure states.
- Repository data uses a one-hour local cache; language breakdowns load when a detail card opens and use a separate cache.
- Search and category filters are generated from repository topics, languages, and optional overrides.
- Featured repositories stay pinned, and repo cards open compact detail overlays without shifting the grid.
- Theme toggle, optional particle background, reduced-motion support, and a short session intro.
- SEO metadata, structured person data, robots.txt, sitemap.xml, and social preview image.

## Repository configuration

Edit `src/githubConfig.ts` to change the GitHub username, excluded repositories, fork/archive policy, pinned repositories, and cache lifetimes. Edit `src/repoOverrides.ts` to customize titles, descriptions, categories, tags, demo links, and preview images by repository name. `src/repoSnapshot.ts` is the static fallback used when GitHub cannot be reached and no cached data is available.

## Development

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

Preview the production build locally with:

```bash
npm run preview
```

Press `F8` during development to show or hide the particle FPS monitor. The control is absent from production builds.

## Project preview

Replace `public/og-preview.png` with a 1200 × 630 social preview image when the final artwork is ready. The homepage metadata already points to that file.

## License

This project is open-source and available under the MIT License.
