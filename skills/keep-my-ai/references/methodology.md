# KeepMyAI — Complete 3-Layer Methodology

KeepMyAI solves two conflicting developer goals at once:
1. **Zero AI traces** inside every public, client, or team Git repository (no `Co-Authored-By`, no `.agents`, `.claude`, `.codex`, `.cursor`, `.gemini`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.mcp.json` committed by mistake).
2. **Zero data loss** across machines (**Linux, macOS, and Windows**) so your global rules, skills, and per-project context stay backed up, versioned, and restorable in under 30 seconds.

---

## Layer 1 — The Global Git Shield (`~/.gitignore_global`)

Instead of polluting every repository's tracked `.gitignore` (especially on open-source or team repos you do not own), configure a machine-wide exclude file once:

```bash
git config --global core.excludesFile ~/.gitignore_global
```

Use [`templates/gitignore_global`](./templates/gitignore_global) — crucially **omitting trailing `/` on folder names** (`.agents` instead of `.agents/`) so Git ignores **both** real directories and symlinks/junctions pointing into your private vault.

### Per-Clone Fallback (`.git/info/exclude`)
When working inside a shared repository where you want an extra custom local file ignored (e.g., `local-notes.md`) without touching `.gitignore`:
```bash
echo "local-notes.md" >> .git/info/exclude
```
`.git/info/exclude` is local to that clone and never pushed.

---

## Layer 2 — Universal Global Rules (Zero Authorship & Zero Tracking)

Install [`templates/zero-ai-traces.md`](./templates/zero-ai-traces.md) as your single source of truth and link it into every coding assistant's global instruction path:

| Tool | Global Rule File |
| :--- | :--- |
| **Google Antigravity** | `~/.gemini/config/GEMINI.md` |
| **Claude Code** | `~/.claude/CLAUDE.md` |
| **OpenAI Codex** | `~/.codex/AGENTS.md` |
| **Cursor / OpenCode / Windsurf** | User Rules UI or workspace-linked rules + `vault-cli.mjs audit` |

Because all three files symlink to the same file in your private vault (`global/rules/zero-ai-traces.md`), updating the rule once updates every tool simultaneously.

---

## Layer 3 — Cross-Machine Backup & Sync (Choose Your Method)

### Method 1 — Private Git Vault + `vault-cli.mjs` *(Recommended Default)*

Maintain **one dedicated PRIVATE Git repository** (e.g. `https://github.com/<user>/ai-dotfiles.git` — **Visibility: Private**):

```text
ai-dotfiles/ (PRIVATE)
├── .gitignore                     # Blocks secrets + negates !projects/**
├── .gitattributes                 # Cross-OS LF/CRLF guarantees
├── global/
│   ├── gitignore_global           # Linked -> ~/.gitignore_global
│   └── rules/
│       └── zero-ai-traces.md      # Linked -> GEMINI.md, CLAUDE.md, AGENTS.md
└── projects/
    ├── AppAlpha/                  # Linked -> <repos>/AppAlpha/
    │   ├── AGENTS.md
    │   └── .agents/
    └── AppBeta/                   # Linked -> <repos>/AppBeta/
        └── CLAUDE.md
```

**Workflow:**
1. **Bootstrap once**: `node vault-cli.mjs init ~/Developments/repos/ai-dotfiles`
2. **Capture any project's local AI files**: `node vault-cli.mjs snapshot ~/Developments/repos/AppAlpha --vault ~/Developments/repos/ai-dotfiles`
3. **Commit & push privately**: `cd ~/Developments/repos/ai-dotfiles && git add -A && git commit -m "chore: snapshot AppAlpha" && git push`
4. **Restore on a brand-new Linux, macOS, or Windows PC**:
   ```bash
   git clone https://github.com/<user>/ai-dotfiles.git
   node vault-cli.mjs restore --vault ./ai-dotfiles --repos-dir ~/Developments/repos
   ```

**Why Method 1 wins**: full Git version history, diffable changes, zero third-party daemon, native Linux/macOS/Windows support via Node.js + NTFS junctions, and easy PR/branch experiments on your own prompts.

---

### Method 2 — Real-Time Folder Sync (Syncthing / Nextcloud / OneDrive / iCloud)

Best when switching between two active machines multiple times per day without remembering to `git push`:
1. Place the same `ai-dotfiles/` directory inside a synced folder (e.g. `~/Sync/ai-dotfiles` via **Syncthing** for encrypted peer-to-peer sync with zero cloud provider, or Nextcloud/iCloud/OneDrive).
2. Run `node vault-cli.mjs restore --vault ~/Sync/ai-dotfiles --repos-dir ~/Developments/repos` once per machine.
3. Edits to `AGENTS.md` or `.agents/` inside a project write straight through the symlink/junction into the synced vault in real time.

> **Caution**: Avoid putting active `.git/` databases inside OneDrive/iCloud/Dropbox (can corrupt Git packfiles). If using Method 2, sync the plain vault folder *without* `.git`, or pair Method 1 (Git) with explicit `push/pull`.

---

### Method 3 — `chezmoi` (by Tom Payne) + `age` Encryption (Maximum Security / Full Dotfiles)

If you already manage your entire shell/editor environment (`~/.zshrc`, `~/.gitconfig`, SSH config) across OSes and want encrypted storage for sensitive local templates:
- Use **[`chezmoi`](https://github.com/twpayne/chezmoi)** by **[Tom Payne (`@twpayne`)](https://github.com/twpayne)** (single Go binary, native Linux/macOS/Windows) backed by a private Git repo + `age` encryption for sensitive files.
- Keep the exact same `~/.gitignore_global` symlink-safe pattern and run `vault-cli.mjs audit` before pushing any project repo.

---

## Pre-Push Hygiene Gate (For Every Project)

Before pushing any repository to GitHub/GitLab:
```bash
node <skill-dir>/scripts/vault-cli.mjs audit . --history
```
Verifies:
- `0` AI working files tracked in `git ls-files` or staged/untracked in `git status`.
- `0` AI authorship trailers (`Co-Authored-By: Claude/Copilot/Gemini/...`, `Generated with`) in commit history.
- Global `core.excludesFile` is active and free of trailing-slash symlink bugs.
