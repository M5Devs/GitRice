# Changelog

All notable changes to GitRice are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] — 2026-12-05

### Added

- The neofetch card renders the **real GitHub avatar**: `GitHubProvider` downloads `avatarUrl`
  (160px CDN variant), sniffs the image type from the magic bytes and embeds it as a base64 data
  URI, so the SVG is self-contained and needs no network at render or view time. The avatar is
  drawn with theme rounded corners and a tinted border.
- `sniffImageType` / `fetchAvatarDataUri` / `embedAvatar` exported from `@gitrice/core`; the
  provider accepts `embedAvatar: false` to skip the extra request.
- Platform labels (`platformLabel`) drive the `os` fact and the waybar suffix, so GitLab/Codeberg
  adapters will not print "GitHub".

### Changed

- Repository language dots use the same WCAG `legibleAccent` lift as the neofetch bars.
- Marketplace listing name is **GitRice Widgets**: `GitRice` is rejected because it matches the
  `github.com/gitrice` account. `gitrice-widgets`, `gitricewidgets` and the profile variants are
  unregistered logins (verified with the GitHub API).

### Fixed

- A corrupt or mislabelled avatar payload is rejected before rendering instead of throwing inside
  Satori, which parses image headers to size the element.

## [0.3.0] — 2026-12-05

### Added

- `neofetch.maxLanguages = 0` (or `"all"`) renders every language the provider returns; long lists
  wrap into two computed columns past eight rows instead of stretching the card into a poster.
  The provider now keeps up to 16 languages (12 per repository) instead of truncating at eight.
- WCAG contrast lift for language colours: `ensureContrast` and `legibleAccent` in
  `@gitrice/themes` mix a colour towards the theme ink until it clears `4.5:1` on the card surface.
  GitHub's `#555555` for C becomes a readable `#80838e` on Catppuccin Mocha.
- Dot-matrix `<pattern>` wallpaper behind the neofetch panel and the repo cards.
- `feGaussianBlur` glow `<filter>` plus a `<linearGradient>` border sweep on the featured repo card,
  with a travelling `stroke-dashoffset` orbit that only exists under `prefers-reduced-motion`.
- A light sheen that travels across the language meters; it rests off-canvas, so a stalled animation
  never shows a frozen band.
- SMIL `<animate begin="click">` on the workspace chips — zero-JavaScript interactivity when the SVG
  is opened directly, inert but valid inside GitHub's Camo proxy.
- `CHANGELOG.md`, and a Marketplace section in the README covering the `branding` fields and the
  release flow.

### Changed

- The decoration pipeline now uses one sentinel colour per job (ordered paints, pattern, sheen,
  border) instead of a single ordered sentinel, so rewrites never depend on document order.
- The neofetch height calculation is derived from the rendered grid, keeping multi-column cards
  exactly as tall as their content.
- `action.yml` description trimmed under the Marketplace's 125-character limit.

### Fixed

- Satori's `opacity` handling wrapped the sheen in an invisible `<g>`; the overlay is now positioned
  off-canvas instead, which also removes an animation stall failure mode.

## [0.2.0] — 2026-11-30

### Added

- Organization support: `repositoryOwner` with `User`/`Organization` fragments in the profile and
  activity queries, so orgs render followers as members and show repos instead of commits.
- Real GitHub data end to end, including pinned repositories, activity sparklines and per-repo
  language breakdowns.
- CSS animations (status dot pulse, XP bar fill-in, prompt cursor blink, sparkline growth) that
  respect `prefers-reduced-motion` and can be disabled with `animate = false`.

## [0.1.0] — 2026-11-20

### Added

- Initial monorepo: `@gitrice/themes` (five ricing palettes), `@gitrice/core` (config parser,
  GitHub GraphQL provider, Satori renderer) and `@gitrice/action` (CLI + GitHub Action).
- WaybarHeader, NeofetchCard and RepoShowcase widgets, the `pnpm demo` gallery and the AGPL/CC0
  licensing split.

[0.4.0]: https://github.com/M5Devs/GitRice/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/M5Devs/GitRice/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/M5Devs/GitRice/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/M5Devs/GitRice/releases/tag/v0.1.0
