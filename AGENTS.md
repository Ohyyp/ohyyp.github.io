# Repository Guide

`ohyyp.github.io` is an Astro v7 + Fuwari bilingual static site (`/` zh-CN, `/en/` en), managed with `pnpm`, deployed to GitHub Pages via `.github/workflows/deploy.yml`, and licensed under GNU GPL-3.0.

## Architecture & Zones

- **Core Zone** (default upstream-verbatim `saicaca/fuwari@6d39b0d`): `src/styles/`, `src/plugins/`, `src/constants/`, `src/components/control/`, `src/components/misc/`, `scripts/`, `public/`, and root toolchain configs (`.npmrc`, `biome.json`, `frontmatter.json`, `pagefind.yml`, `postcss.config.mjs`, `svelte.config.js`, `tailwind.config.cjs`, `tsconfig.json`). Confirm before modifying or moving a directory out of Core Zone. Approved deviations: `tsconfig.json` (no `baseUrl`), `biome.json`, and the image-only glob in `ImageWrapper.astro`.
- **Free Zone** (customize freely): `src/components/custom/`, `src/components/` (top-level & `widget/`), `src/layouts/`, `src/pages/`, `src/content/`, `src/data/`, `src/assets/`, `src/i18n/`, `src/utils/`, `src/types/`, `src/config.ts`, and root project/CI/doc files.
- **Unlisted `/portfolio/`**: Controlled by `featurePagesConfig.portfolio`; uses `StandaloneLayout.astro` + `PortfolioDashboard.svelte` (`noindex, nofollow`, `data-pagefind-ignore`, excluded from sitemap/blog). Git keeps sample data only (`src/data/portfolio.json`); `deploy.yml` (push + weekday post-close cron) passes `secrets: inherit` to `ci.yml` to refresh it via `Ohyyp/portfolio` (`portfolio-allocator --shareable --current`) when `PORTFOLIO_CONFIG_TOML` / `PORTFOLIO_HOLDINGS_TOML` secrets exist.
- **Unlisted `/mayhem-items/`**: LoL ARAM: Mayhem (海斗) item browser, toggled by `featurePagesConfig.mayhemItems`; `MayhemItemBrowser.svelte` reads the generated `src/data/mayhem-items.json`. It also reads `src/data/mayhem-item-win-rates.json` (AramHex, CC BY-NC 4.0, attribution required; never use Tencent data or voluntary uploads). Never edit either JSON by hand; `pnpm run refresh:mayhem-items` regenerates both (Data Dragon + CommunityDragon, parsed in `src/utils/lol-items/`), and every deploy refreshes it in CI without committing, falling back to the committed snapshot on failure. Mayhem (`Kiwi`) values do not inherit `ARAM` overrides. Legendary items are grouped by role in `classify.ts` (outdated list, assigned roles, then stat rules in order); `OUTDATED_ITEMS` is the only source for the 不出 list and has no per-champion exceptions. Owner decisions for the series filter: keep 盈能 and 重伤 even though those items can be built together, and do not add 沃格勒特的巫师帽 pairs (with 中娅沙漏 or 灭世者的死亡之帽).

## Workflow, Privacy & Style

- Global styles load explicitly from `src/layouts/tailwind.css`, `src/layouts/global.css`, and the two Stylus imports in `Layout.astro`; keep that order.
- Crawler policy lives in `src/data/crawlers.ts` (served by `robots.txt.ts`): everything is disallowed by default except the listed search engines (search only, no training) and Chinese AI crawlers (training allowed). Both base layouts add the `tdm-reservation` meta tag.
- Verify changes sequentially with `pnpm run lint:ci`, `pnpm run check`, `pnpm test`, `pnpm run test:components`, `pnpm run build`, and `pnpm run test:integration` (do not run `check` and `build` concurrently; both touch `.astro/`). Keep `README.md <= 300` lines and `AGENTS.md <= 30` lines.
- Public anti-doxxing rule: expose only public GitHub `Ohyyp` identity; never commit personal details, real holdings, private URLs, or local OS paths.
- Apply the comment-free rule strictly in the Free Zone (excluding required compiler directives like `/// <reference>`), without stripping upstream Core Zone comments.
- Keep third-party dependencies and vendored code compatible with GPL-3.0, and record vendored upstream notices in `THIRD_PARTY_LICENSES.md`.
