<div align="center">

# KeepMyAI

### Keep Your AI Rules & Project Context Across Every PC — With Zero Traces in Your Git Repos

**A standalone, cross-platform Agent Skill & zero-dependency CLI for clean Git hygiene and private cross-machine AI config vaults.**

[![License: MIT](https://img.shields.io/badge/License-MIT-0f172a.svg?style=flat-square)](./LICENSE)
[![Zero MCP Servers](https://img.shields.io/badge/MCP%20Servers-0%20Required-1d4ed8.svg?style=flat-square)](#why-keepmyai)
[![Zero Dependencies](https://img.shields.io/badge/npm%20Dependencies-0-166534.svg?style=flat-square)](#cli-reference)
[![Node 18+](https://img.shields.io/badge/Node.js-18%2B-334155.svg?style=flat-square)](#quick-install-linux-macos--windows)
[![Platforms](https://img.shields.io/badge/OS-Linux%20%7C%20macOS%20%7C%20Windows-0f766e.svg?style=flat-square)](#quick-install-linux-macos--windows)
[![Zero AI Traces](https://img.shields.io/badge/Git%20Hygiene-Zero%20AI%20Traces-15803d.svg?style=flat-square)](#pre-push-repository-audit)

[How It Works](#how-it-works) · [The 5 Pitfalls It Solves](#the-5-real-world-pitfalls-keepmyai-solves) · [Quick Install](#quick-install-linux-macos--windows) · [CLI Reference](#cli-reference) · [Sync Methods](#choosing-your-sync-method) · [Security](#secret-hygiene)

<br />

<img src="./assets/social-preview.png" alt="KeepMyAI — Zero AI Traces in Public Repos, Private Cross-PC Vault" width="100%" />

</div>

---

## Why KeepMyAI?

If you code with **Antigravity, Claude Code, OpenAI Codex, Cursor, OpenCode, or Windsurf**, you immediately hit a contradiction:

1. You want **zero AI traces** in your public, client, or team repositories — no `.agents/`, `.claude/`, `.codex/`, `.cursor/`, `.gemini/`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.mcp.json`, and no `Co-Authored-By:` AI commit trailers.
2. Yet if you add all of those files to `.gitignore`, **you lose all your carefully crafted global rules and per-project instructions the moment you switch PCs** (or rebuild your workstation).

**KeepMyAI** resolves that contradiction cleanly with **zero MCP servers**, **zero npm dependencies**, and full **Linux, macOS, and Windows** parity.

---

## How It Works

KeepMyAI separates **what belongs in your project repos** (clean code) from **what belongs to you** (global rules, skills, and local per-project AI instructions) using a 3-layer architecture:

```mermaid
flowchart LR
    subgraph PC["Your Machine (Linux / macOS / Windows)"]
        SHIELD["Layer 1: Global Git Shield\n~/.gitignore_global\n(symlink-safe, no trailing /)"]
        RULES["Layer 2: Global Zero-Trace Rules\n~/.gemini/config/GEMINI.md\n~/.claude/CLAUDE.md\n~/.codex/AGENTS.md"]
        REPOS["Public & Team Git Repos\nMyApp / ClientAPI / OSS\n0 tracked AI files\n0 AI commit trailers"]
    end

    VAULT["Layer 3: ONE Private Git Vault\n(e.g. dahikino/ai-dotfiles — PRIVATE)\nglobal/ + projects/<repo>/\nSecret-blocking .gitignore"]

    VAULT -->|"symlinks (Linux/macOS)\nNTFS junctions (Windows)"| RULES
    VAULT -->|"symlinks / junctions\n(invisible to repo Git)"| REPOS
    SHIELD -.->|"shields EVERY repo\nautomatically"| REPOS
    VAULT -->|"git push (Private)\nclone + restore on new PC"| NEWPC["New PC in 30s\nLinux / macOS / Windows"]
```

---

## The 5 Real-World Pitfalls KeepMyAI Solves

Naive `.gitignore` + symlink setups break in subtle ways. KeepMyAI prevents every one of them:

| # | Real-World Pitfall | How KeepMyAI Fixes It Automatically |
| :-: | :--- | :--- |
| **1** | **Trailing `/` in `.gitignore` fails on symlinks** — `.agents/` matches real directories ONLY, leaving symlinked `.agents -> ../vault/...` untracked in `git status`! | Omits trailing `/` (`.agents`, `.claude`, `.codex`, etc.) in `~/.gitignore_global` and detects the bug automatically in `vault-cli.mjs doctor`. |
| **2** | **`~/.gitignore_global` hides files inside your own private vault** — `git add -A` inside `ai-dotfiles` silently ignores `projects/MyApp/AGENTS.md`! | Ships a vault `.gitignore` with explicit `!projects/**` negations so archived configs are tracked inside your private vault *only*. |
| **3** | **Windows symlinks fail with `EPERM`** without Administrator rights or Developer Mode. | Uses **NTFS directory junctions** (`'junction'`) on Windows (works for standard users) with graceful copy fallback for single files. |
| **4** | **CRLF / LF corruption** breaks `.sh` scripts or gitignore rules across OSes. | Enforces explicit line endings via `.gitattributes` (`LF` for `.mjs`/`.sh`/`.md`, `CRLF` for `.ps1`). |
| **5** | **Accidental secret leaks & `Co-Authored-By` trailers** sneak into repos. | Refuses `.env`, `*.key`, `*token*`, `*secret*`, `auth.json`, and `mcp_config.json` during `snapshot`, and scans index + `git log` in `audit`. |

---

## Quick Install (Linux, macOS & Windows)

### Requirements
- **Node.js `18+`** (zero `npm install` required)
- **Git**

### Install the Skill Globally (All Detected Coding Tools)

```bash
git clone https://github.com/dahikino/KeepMyAI.git
cd KeepMyAI
node install.mjs --all
```

Native shell wrappers are also available:

```bash
# Linux / macOS / WSL
./install.sh --all
```

```powershell
# Windows PowerShell
.\install.ps1 --all
```

### Targeted or Project-Local Install

```bash
node install.mjs --antigravity           # ~/.gemini/config/skills/keep-my-ai
node install.mjs --agents                # ~/.agents/skills/keep-my-ai (Open Agents Standard)
node install.mjs --claude                # ~/.claude/skills/keep-my-ai
node install.mjs --codex                 # ~/.codex/skills/keep-my-ai
node install.mjs --cursor                # ~/.cursor/skills/keep-my-ai
node install.mjs --opencode              # ~/.config/opencode/skills/keep-my-ai (or %APPDATA%\opencode\skills)
node install.mjs --windsurf              # ~/.codeium/windsurf/skills/keep-my-ai
node install.mjs --project /path/to/app  # Project-local install (add --copy to vendor)
node install.mjs --uninstall --all       # Remove all global installations
```

---

## 60-Second Walkthrough

```bash
# 1. Create your PRIVATE vault repository locally
node skills/keep-my-ai/scripts/vault-cli.mjs init ~/Developments/repos/ai-dotfiles \
  --remote https://github.com/<your-user>/ai-dotfiles.git

# 2. Activate ~/.gitignore_global + global zero-AI-trace rules on this PC
node skills/keep-my-ai/scripts/vault-cli.mjs restore --vault ~/Developments/repos/ai-dotfiles

# 3. Archive local AI files from any project (symlinks them back automatically)
node skills/keep-my-ai/scripts/vault-cli.mjs snapshot ~/Developments/repos/MyApp \
  --vault ~/Developments/repos/ai-dotfiles

# 4. Push your vault to a PRIVATE GitHub repository
cd ~/Developments/repos/ai-dotfiles
git add -A && git commit -m "chore: initial private vault" && git push -u origin main

# 5. On a brand-new PC (Linux, macOS, or Windows), restore everything in 1 command:
git clone https://github.com/<your-user>/ai-dotfiles.git
node skills/keep-my-ai/scripts/vault-cli.mjs restore --vault ./ai-dotfiles --repos-dir ~/Developments/repos
```

---

## Pre-Push Repository Audit

Run `audit` on any repository (or wire it into a local pre-push check) to guarantee zero AI traces before pushing:

```bash
node skills/keep-my-ai/scripts/vault-cli.mjs audit /path/to/MyApp --history
```

Checks performed:
- **Git Index (`git ls-files`)**: flags any tracked `.agents`, `.claude`, `.codex`, `.cursor`, `.gemini`, `.windsurf`, `.opencode`, `.mcp.json`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or `.ergo-qa`.
- **Working Tree (`git status --porcelain`)**: flags any unignored staged or untracked AI files.
- **Commit History (`git log`)**: flags AI-like commit authors or `Co-Authored-By:` / `Generated by` AI trailers.
- **Global Shield**: verifies `core.excludesFile` is active and free of trailing-slash symlink bugs.

Exits with status `0` (`CLEAN`) or `1` (`TRACES_FOUND`) — supports `--json` for CI/automation.

---

## CLI Reference

All operations live in a single zero-dependency script: [`skills/keep-my-ai/scripts/vault-cli.mjs`](./skills/keep-my-ai/scripts/vault-cli.mjs).

| Command | Purpose |
| :--- | :--- |
| `init <vault-dir> [--remote <url>]` | Scaffolds a ready-to-use private vault with symlink-safe `gitignore_global`, `zero-ai-traces.md`, secret-blocking + `!projects/**` `.gitignore`, and `.gitattributes` |
| `snapshot <project-dir> --vault <dir>` | Archives local AI files into `projects/<name>/`, skips secrets, and links them back into `<project-dir>` |
| `restore --vault <dir> [--repos-dir <dir>] [--copy]` | Activates `core.excludesFile`, installs global rules across detected tools, and links backed-up project configs |
| `audit [repo-dir] [--history] [--json]` | Scans tracked files, working tree, and commit history for AI traces (exits `1` on findings) |
| `status --vault <dir> [--repos-dir <dir>]` | Displays active `core.excludesFile`, global rule links, and backed-up project status |
| `doctor [--json]` | Diagnoses machine hygiene, trailing-slash gitignore bugs, and missing global rules |

---

## Choosing Your Sync Method

See [`skills/keep-my-ai/references/methodology.md`](./skills/keep-my-ai/references/methodology.md) for full details on all three supported patterns:

| Method | Best For | Trade-off |
| :--- | :--- | :--- |
| **1. Private Git Vault + `vault-cli.mjs`** *(Default)* | Full version history, zero daemons, native Linux/macOS/Windows | Manual `git commit && git push` after major changes |
| **2. Syncthing / Nextcloud / OneDrive** | Real-time sync when alternating between 2 PCs daily | Sync plain vault folder without `.git` to avoid packfile conflicts |
| **3. [`chezmoi`](https://github.com/twpayne/chezmoi) + `age` Encryption** *(by Tom Payne)* | Full workstation dotfiles + encrypted secret templates across OSes | Requires installing `chezmoi` & `age` binaries |

---

## Universal AI Tool Compatibility

| Tool | Integration | Discovery Path |
| :--- | :--- | :--- |
| **Google Antigravity** | `node install.mjs --antigravity` or `--agents` | `~/.gemini/config/skills/keep-my-ai` & `~/.gemini/config/GEMINI.md` |
| **Claude Code** | `node install.mjs --claude` | `~/.claude/skills/keep-my-ai` & `~/.claude/CLAUDE.md` |
| **OpenAI Codex** | `node install.mjs --codex` or `--agents` | `~/.codex/skills/keep-my-ai` & `~/.codex/AGENTS.md` |
| **Cursor / OpenCode / Windsurf** | `node install.mjs --cursor` / `--opencode` / `--windsurf` | Native tool skills directories |
| **Grok, DeepSeek, ChatGPT, Claude Web, Gemini Web** | Copy [`PORTABLE_PROMPT.md`](./PORTABLE_PROMPT.md) into System / Project Instructions | Prompt-only |

---

## Secret Hygiene

Never store API keys, `.env` files, OAuth tokens (`auth.json`), private keys (`*.pem`, `*.key`), or live `mcp_config.json` containing credentials inside your vault — even when **Private**. KeepMyAI enforces defense in depth:
- Vault `.gitignore` blocks secret patterns by default.
- `vault-cli.mjs snapshot` refuses matching secret filenames automatically.
- Full checklist in [`skills/keep-my-ai/references/secret-hygiene.md`](./skills/keep-my-ai/references/secret-hygiene.md).

---

## Repository Structure

```text
KeepMyAI/
├── README.md                                  # Project guide & architecture overview
├── PORTABLE_PROMPT.md                         # Copy-paste rules for Grok, DeepSeek, ChatGPT, Web LLMs
├── install.mjs                                # Cross-platform installer (Linux, macOS, Windows)
├── install.sh                                 # Linux / macOS wrapper
├── install.ps1                                # Windows PowerShell wrapper
├── .gitattributes                             # Cross-OS line endings (LF / CRLF)
├── .gitignore                                 # Zero local agent traces
├── LICENSE                                    # MIT License
└── skills/
    └── keep-my-ai/
        ├── SKILL.md                           # Progressive-disclosure skill orchestrator
        ├── references/
        │   ├── methodology.md                 # 3-layer methodology & sync comparison
        │   ├── git-and-os-gotchas.md          # 5 Git/Windows pitfalls & fixes
        │   ├── secret-hygiene.md              # Security guardrails for private vaults
        │   └── templates/
        │       ├── gitignore_global           # Symlink-safe global gitignore
        │       ├── vault-gitignore            # Secret-blocking + !projects/** vault gitignore
        │       └── zero-ai-traces.md          # Universal global hygiene rule
        └── scripts/
            └── vault-cli.mjs                  # Zero-dep CLI: init, snapshot, restore, audit, status, doctor
```

---

## Credits & Ecosystem

- **[chezmoi](https://github.com/twpayne/chezmoi)** by **[Tom Payne (`@twpayne`)](https://github.com/twpayne)** — inspiration for cross-platform, template-driven dotfile management and optional `age`/GPG encryption across Linux, macOS, and Windows. If you want full workstation dotfile management beyond AI configs, `chezmoi` pairs seamlessly with KeepMyAI's `~/.gitignore_global` shield and `audit` checks.

---

## License

Released under the **[MIT License](./LICENSE)**.
