# GitRice

**Rice your Git profile.** GitRice renders Linux-ricing-inspired widgets — a waybar status
header, a terminal neofetch card and a bento repository grid — as plain, self-contained SVG files
you drop into a profile README. No screenshots, no image hosting, no JavaScript at display time.

<p align="center">
  <img src="dist-rice/waybar.svg" alt="GitRice waybar header widget" width="1000">
</p>

<p align="center">
  <img src="dist-rice/neofetch.svg" alt="GitRice neofetch card widget" width="1000">
</p>

<p align="center">
  <img src="dist-rice/repos.svg" alt="GitRice bento repository showcase" width="1000">
</p>

<sub>Live output for the <a href="https://github.com/M5Devs">M5Devs</a> organization, refreshed nightly
by <a href=".github/workflows/gitrice.yml"><code>.github/workflows/gitrice.yml</code></a>. Every
number above is read from the GitHub API. The widgets animate in a browser and render statically
under <code>prefers-reduced-motion</code>.</sub>

- **Pure SVG output** — Satori renders flexbox layouts into `<svg>`, with glyph outlines embedded,
  so the files look identical on GitHub, in a browser or in a README preview.
- **Theme-driven** — Catppuccin Mocha/Latte, Tokyo Night, Gruvbox Dark and Nord ship out of the
  box, typed end to end.
- **Data, not fake screenshots** — stars, repos, languages, uptime and pinned projects come from
  the GitHub GraphQL API on every run. Nothing is invented: no placeholder shell, host or bio.
- **Users and organizations** — one `repositoryOwner` query covers both; organizations relabel the
  audience as _members_ and the commit counter as _repos_.
- **Animated, still plain SVG** — the status dot pulse, XP bar fill-in, blinking prompt cursor,
  growing sparklines, travelling XP sheen and glowing active-window border are CSS keyframes inside
  the file. They honour `prefers-reduced-motion` and switch off with `animate = false`.
- **Every language, legible** — `maxLanguages = 0` (or `"all"`) draws everything the API returns,
  wrapping into two columns past eight rows. GitHub's darker language colours (C is `#555555`) are
  lifted with the WCAG `contrastRatio` helper until they read on the theme surface.
- **Your real avatar** — the provider downloads `avatarUrl`, asks GitHub's CDN for a 160px variant,
  and embeds the bytes as a `data:image/…;base64,…` URI, so the SVG stays self-contained and renders
  offline. Corrupt or unreachable avatars fall back to the geometric tile instead of breaking a run.
- **Rare SVG, no JavaScript** — a tiled `<pattern>` dot-matrix wallpaper, an `feGaussianBlur`
  `<filter>` glow with a `<linearGradient>` border sweep, and SMIL `<animate begin="click">` on the
  workspace chips. All of it is inert-but-valid inside GitHub's Camo `<img>` proxy.
- **Platform-agnostic core** — the renderer only knows a `GitDataProvider` interface. GitHub is
  implemented; GitLab and Codeberg plug in without touching a widget.

---

## Quick start

```bash
git clone https://github.com/M5Devs/GitRice.git
cd GitRice
pnpm install

pnpm demo    # renders every widget in every theme into ./demo-output
pnpm test    # 163 unit tests, including SVG validity for all 3 widgets
```

Open `demo-output/index.html` for the full theme gallery.

To render your own profile:

```bash
cp .gitricerc.toml .gitricerc.local.toml   # then set username
pnpm build
GITHUB_TOKEN=$(gh auth token) pnpm --filter @gitrice/action start -- \
  --config .gitricerc.local.toml --output dist-rice
```

That writes `waybar.svg`, `neofetch.svg`, `repos.svg` and a `manifest.json` into `dist-rice/`.

## Widgets

| Widget           | What it renders                                                                                                                                                                              | Default size |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| **WaybarHeader** | Workspace chips, `~username`, a status pill (`Grinding`, `Chilling`, …), account uptime, total stars and commits (`repos` for organizations)                                                 | 1000 × 72    |
| **NeofetchCard** | Terminal facts block — platform, website host, uptime, repos, stars, audience (followers or members) and company, all real — plus every language as RPG XP bars, two columns past eight rows | 1000 × 372+  |
| **RepoShowcase** | Bento grid of pinned/top repositories with description, language dot, stars, forks and an 8-week commit sparkline; the first repo spans two columns                                          | 1000 × 394   |

Heights are computed from the data: more languages grow the neofetch card, more repositories grow
the showcase. Every widget shares the same 1000px canvas so they stack cleanly.

The three images above are committed output from a real run against the M5Devs organization, so
they stay readable even if GitHub is down. `pnpm demo` renders the offline mock gallery across all
five themes.

### Embedding

```markdown
<img src="dist-rice/waybar.svg" alt="status bar" width="1000">
<img src="dist-rice/neofetch.svg" alt="neofetch card" width="1000">
<img src="dist-rice/repos.svg" alt="repository showcase" width="1000">
```

## Configuration

GitRice reads `.gitricerc.toml` from the working directory (or `--config <path>`). The schema is
strict: unknown keys and out-of-range values fail the run instead of being silently ignored.

```toml
username = "M5Devs"          # required
theme = "catppuccin-mocha"   # catppuccin-mocha | catppuccin-latte | tokyo-night | gruvbox-dark | nord
status = "Grinding"          # status pill text (max 24 chars)
outputDir = "dist-rice"
animate = true               # subtle CSS animations (respects prefers-reduced-motion)
widgets = ["waybar", "neofetch", "repos"]

[waybar]
showWorkspaces = true
workspaces = 3

[neofetch]
showXp = true
maxLanguages = 0             # 0 or "all" = every detected language (2 columns past 8)
# shell = "zsh 5.9"          # optional; shown only when you set it

[repos]
limit = 5
columns = 3
featured = true
```

| Key                     | Type          | Default              | Notes                                                                   |
| ----------------------- | ------------- | -------------------- | ----------------------------------------------------------------------- |
| `username`              | string        | —                    | Required. A user **or** an organization. Letters, digits, hyphens.      |
| `platform`              | `"github"`    | `"github"`           | More platforms land in phase 2.                                         |
| `theme`                 | theme name    | `"catppuccin-mocha"` | Validated against the themes package.                                   |
| `status`                | string        | `"Grinding"`         | Keywords map to palette colors (`grind`, `chill`, `debug`, `learn`, …). |
| `outputDir`             | string        | `"dist-rice"`        | Relative to the working directory.                                      |
| `animate`               | boolean       | `true`               | CSS animations, disabled automatically under reduced motion.            |
| `widgets`               | array         | all three            | Render order is preserved.                                              |
| `waybar.workspaces`     | 1–9           | `3`                  | Number of workspace chips.                                              |
| `waybar.showWorkspaces` | boolean       | `true`               | Hide the chips for a cleaner bar.                                       |
| `neofetch.maxLanguages` | 0–16, `"all"` | `4`                  | XP bars to draw. `0`/`"all"` shows everything; two columns past eight.  |
| `neofetch.showXp`       | boolean       | `true`               | Show `Lv 42` style levels.                                              |
| `neofetch.shell`        | string        | —                    | Optional shell line. Omitted when unset — never invented.               |
| `repos.limit`           | 1–9           | `5`                  | Five fills two bento rows with a featured card.                         |
| `repos.columns`         | 1–3           | `3`                  | Grid columns.                                                           |
| `repos.featured`        | boolean       | `true`               | First repository spans two columns.                                     |

### CLI

```
gitrice [options]

  -c, --config <path>    Config file to read (default: .gitricerc.toml)
  -o, --output <dir>     Output directory (default: from config)
      --theme <name>     Override the theme
      --username <name>  Override the Git username
      --status <text>    Override the status pill
  -h, --help             Show help
  -v, --version          Print the version

Environment:
  GITHUB_TOKEN           Token for the GitHub GraphQL API
```

## GitHub Action

```yaml
name: GitRice
on:
  schedule: [{ cron: "0 4 * * *" }]
  workflow_dispatch:
  push:
    branches: [main]
    paths: [".gitricerc.toml"]

permissions:
  contents: write

jobs:
  rice:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - id: rice
        uses: M5Devs/GitRice@main
        with:
          username: ${{ github.repository_owner }}
          token: ${{ secrets.GITHUB_TOKEN }}
          # config: .gitricerc.toml
          # theme: tokyo-night
          # output: dist-rice

      - name: Commit refreshed widgets
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add dist-rice
          git diff --cached --quiet || git commit -m "chore: refresh GitRice widgets"
          git push
```

The action exposes `output-dir`, `waybar-svg`, `neofetch-svg` and `repos-svg` outputs. A full
sample lives in [`examples/profile-README.yml`](examples/profile-README.yml).

### Publishing to the GitHub Marketplace

The listing is published as **GitRice Widgets**. `action.yml` carries the two fields the
Marketplace requires — a Feather `branding.icon` (`terminal`) and an allowed `branding.color`
(`purple`) — plus a description under the 125-character limit.

The `name` field is deliberately not plain `GitRice`: the Marketplace rejects names that match an
existing GitHub user or organisation login, and [`github.com/gitrice`](https://github.com/gitrice)
exists. Check a candidate before renaming with
`gh api users/gitrice-widgets` — a 404 means the login is free.

To cut a release:

```bash
git tag -a v0.4.0 -m "GitRice v0.4.0"
git push origin v0.4.0
gh release create v0.4.0 --title "GitRice v0.4.0" --notes-file CHANGELOG.md
```

Tick **Publish this Action to the GitHub Marketplace** on the release; GitHub validates `name`,
`description` and `branding` at that point. `action.yml` lives at the repository root, which the
Marketplace requires.

## Architecture

```
.
├── apps/
│   └── action/                 CLI + GitHub Action entrypoint
│       ├── src/cli.ts          argument parsing, render pipeline, manifest
│       ├── src/index.ts        Action glue (INPUT_* env → CLI, GITHUB_OUTPUT)
│       └── src/demo.ts         `pnpm demo` theme gallery
├── packages/
│   ├── core/
│   │   ├── src/config.ts       .gitricerc.toml parsing (smol-toml + zod)
│   │   ├── src/providers/      GitDataProvider contract + GitHub GraphQL adapter
│   │   ├── src/render/         Satori engine, bundled fonts, widget orchestration
│   │   ├── src/widgets/        WaybarHeader, NeofetchCard, RepoShowcase (JSX)
│   │   └── assets/fonts/       JetBrains Mono + GitRice icon subset (offline rendering)
│   └── themes/                 typed palettes, WCAG contrast helpers
├── .github/workflows/          renders dist-rice/ for this README nightly
├── dist-rice/                  committed live widgets used by this README
├── examples/profile-README.yml copy-paste workflow for a profile repo
├── action.yml                  composite GitHub Action
├── biome.json                  lint + format
├── turbo.json                  build/test/typecheck/demo pipeline
└── tsconfig.base.json          strict TypeScript baseline
```

**How a render works**

1. `loadConfig()` parses `.gitricerc.toml` with `smol-toml` and validates it with `zod`.
2. `GitHubProvider` issues two GraphQL requests: one profile query (owner, stats, pinned repos,
   per-repo language bytes, `avatarUrl`) and one aliased activity query that buckets commit history
   into eight weekly sparkline slots. Organizations get a third, best-effort request for the member
   count — org member lists need permissions many tokens lack, so a denial renders as "unknown"
   rather than failing the run. The avatar is then downloaded once and embedded as base64
   (`embedAvatar`), which keeps the render free of network calls; pass `embedAvatar: false` to the
   provider to skip it.
3. Each widget is a Satori element tree (`display: flex` only — Satori has no CSS grid). Heights
   are derived from the data so nothing is clipped.
4. `renderSvg()` writes the SVG with `embedFont: true`: every glyph becomes a vector outline and
   the avatar is already inline, so the output needs no web fonts and no network access.
5. Decorated elements are painted with a sentinel colour, then rewritten: the sentinel is swapped
   for the real colour plus a class, and a `<style>` block of keyframes and a `<defs>` block
   (pattern, gradient, filter) are injected. Satori itself drops `id`/`class` and cannot emit
   `<pattern>`, `<filter>`, gradients or SMIL, so this post-processing step is what makes the
   decorations possible. Each sentinel has exactly one job, so the rewrites never depend on
   document order.

### Adding a theme

Add one object to `packages/themes/src/palettes.ts` and one name to `themeNames` in
`types.ts`. The `satisfies Theme` clause forces every color token to be present, and the test
suite checks WCAG contrast for body text on the canvas.

### Adding a platform

Implement `GitDataProvider` (`packages/core/src/providers/types.ts`) and map your API onto
`GitProfileData`. The renderer, CLI and Action stay untouched. `ProviderError` gives you
consistent error reporting.

## Development

| Command          | Description                                        |
| ---------------- | -------------------------------------------------- |
| `pnpm install`   | Install the workspace                              |
| `pnpm build`     | `tsc` builds every package through Turborepo       |
| `pnpm typecheck` | Strict typecheck (depends on upstream builds)      |
| `pnpm lint`      | Biome lint + format check                          |
| `pnpm lint:fix`  | Apply Biome fixes                                  |
| `pnpm test`      | Vitest across all packages                         |
| `pnpm demo`      | Render the full theme gallery into `./demo-output` |

Requirements: Node ≥ 20 and pnpm 9.

## Licensing

**Code: AGPL-3.0-only.** GitRice itself is free software under the GNU Affero General Public
License v3. See [`LICENSE`](LICENSE).

**Your generated SVGs: CC0-1.0, no copyleft.** Widgets produced by GitRice are _your_ output.
We dedicate that output to the public domain (CC0-1.0): you may embed, modify, redistribute and
sell it with no attribution requirement, and the AGPL's copyleft does **not** propagate to your
profile README, your repository or your website. The AGPL covers the GitRice codebase — the
renderer, config parser, providers and CLI — not the images it generates for you. (This is the
same split projects like compilers and font tools use: the tool is licensed, its output belongs to
the person running it.)

Bundled assets keep their own licenses:

- **JetBrains Mono** — SIL Open Font License 1.1, see
  [`packages/core/assets/fonts/OFL.txt`](packages/core/assets/fonts/OFL.txt).
- **GitRice Icons** — a ~14 kB DejaVu Sans subset (Bitstream Vera / public-domain additions)
  containing only the glyphs JetBrains Mono lacks (`★ ⋔ ⚡ ⌂ …`).

## Roadmap

- Phase 2: GitLab and Codeberg providers, `language` and `activity` widgets, per-widget config.
- Phase 3: hosted renderer (Cloudflare Worker), theme authoring CLI, animated status pills.

---

Built by [M5Devs](https://github.com/M5Devs). Contributions welcome — run `pnpm lint && pnpm test`
before opening a pull request.
