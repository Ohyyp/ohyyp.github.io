# ohyyp.github.io

Personal website of [Ohyyp](https://github.com/Ohyyp), available at [https://ohyyp.github.io](https://ohyyp.github.io).

Built with [Astro](https://astro.build) and the [Fuwari](https://github.com/saicaca/fuwari) theme.

## Features

- Simplified Chinese (`/`) and English (`/en/`), each with its own posts and RSS feed
- Full-text search, light and dark modes, and adjustable theme colors
- Code highlighting, KaTeX math, and Mermaid diagrams
- Archive, projects, timeline, moments, and about pages
- `robots.txt` that disallows crawlers by default, except for selected search engines and AI crawlers

## Development

Requires Node.js 22.23.4 or later and [pnpm](https://pnpm.io).

```bash
pnpm install --frozen-lockfile   # Install dependencies
pnpm dev                         # Start the dev server at http://localhost:4321
pnpm build                       # Build the site and search index to ./dist/
pnpm preview                     # Preview the production build
pnpm lint:ci                     # Check linting and formatting
pnpm check                       # Run Astro and TypeScript checks
pnpm test                        # Run unit tests
pnpm test:components             # Run component tests
pnpm test:integration            # Test the built site
```

Pushes to `main` are tested and deployed to GitHub Pages by GitHub Actions.

## License

- Code: [GNU General Public License v3.0](./LICENSE) or later (`GPL-3.0-or-later`)
- Original posts and page text: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- Third-party code, images, and data: see [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)
