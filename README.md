# ohyyp.github.io

Personal website of [Ohyyp](https://github.com/Ohyyp), hosted at [https://ohyyp.github.io](https://ohyyp.github.io).

Built with [Astro](https://astro.build) and the open-source [Fuwari](https://github.com/saicaca/fuwari) theme (MIT, baseline `6d39b0d`), with clean bilingual routing (`/` for Simplified Chinese, `/en/` for English), Pagefind search, Mermaid diagrams, and customizable theme colors.

## Features

- **Bilingual Static Routes**: `/` (default `zh_CN`) and `/en/` (`en`) with isolated post feeds (`src/content/posts/zh/` & `en/`), `hreflang` tags, per-locale RSS, and a `中 / EN` navbar switch.
- **Standalone Pages & Toggles**: Projects, Timeline, Moments, Archive, and About controlled centrally via `featurePagesConfig` in `src/config.ts`.
- **Reading & Writing**: Expressive Code, KaTeX math, Mermaid diagrams, reading progress bar, desktop focus/immersive mode, mobile TOC, last-updated/outdated banners, List/Grid post view toggle, and optional Giscus comments.
- **Crawler Policy**: `robots.txt` disallows all crawlers by default and allows only selected search engines and Chinese AI crawlers (`src/data/crawlers.ts`). This is a request that compliant crawlers honor, not access control.

## Repository Layout (Core vs Free Zone)

- **Core Zone (upstream `saicaca/fuwari@6d39b0d`, apart from the deviations listed in `AGENTS.md`)**: `src/styles/`, `src/plugins/`, `src/constants/`, `src/components/control/`, `src/components/misc/`, `scripts/`, `public/`, and root toolchain configs (`.npmrc`, `biome.json`, `frontmatter.json`, `pagefind.yml`, `postcss.config.mjs`, `svelte.config.js`, `tailwind.config.cjs`, `tsconfig.json`).
- **Free Zone (customized & extended)**: `src/components/custom/`, `src/data/`, `src/content/`, `src/pages/`, `src/layouts/`, `src/components/` (top-level & `widget/`), `src/i18n/`, `src/utils/`, `src/types/`, `src/config.ts`, `.github/workflows/deploy.yml`, and project docs.

## Local Development

Prerequisites: Node.js (`>=22.23.4`) and `pnpm` (enable via `corepack enable`, or use `pnpm.cmd` on Windows PowerShell).

```bash
pnpm install --frozen-lockfile   # Install dependencies
pnpm dev                         # Start local dev server (http://localhost:4321)
pnpm lint:ci                     # Check lint rules and formatting (pnpm lint fixes them)
pnpm check                       # Run Astro & TypeScript checks
pnpm test                        # Run unit tests
pnpm test:components             # Run Astro component tests
pnpm build                       # Build static site + Pagefind search index to ./dist/
pnpm test:integration            # Verify built ./dist/ outputs and internal links
pnpm refresh:mayhem-items        # Regenerate /mayhem-items/ data for the latest LoL patch
pnpm preview                     # Preview production build (required for Pagefind search)
```

## Deployment & CI/CD

Pull requests to `main` run `.github/workflows/ci.yml` (`lint:ci`, `check`, unit tests, component tests, build, and `dist/` integration tests). Pushes to `main` and a weekday post-close schedule (`deploy.yml`) trigger `.github/workflows/deploy.yml`, reusing `.github/workflows/ci.yml` before deploying to GitHub Pages. When `PORTFOLIO_CONFIG_TOML` (and `PORTFOLIO_HOLDINGS_TOML` in split-config mode) GitHub Actions Secrets are set on the repository, deploy runs temporarily refresh `src/data/portfolio.json` in memory using `Ohyyp/portfolio` (`portfolio-allocator --shareable --current`) without committing real holdings to git. Each deploy also refreshes `src/data/mayhem-items.json` and `src/data/mayhem-item-win-rates.json` for the latest LoL patch, falling back to the committed snapshots if that fails. Ensure **Settings → Pages → Source** is set to **GitHub Actions** on GitHub.

## License & Attribution

- Code is licensed under the [GNU General Public License v3.0](./LICENSE).
- Original posts and page text are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (`licenseConfig` in `src/config.ts`).
- Third-party code, images, and data keep their own terms, listed in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
- Built upon [Fuwari](https://github.com/saicaca/fuwari) by `saicaca` (MIT License).
