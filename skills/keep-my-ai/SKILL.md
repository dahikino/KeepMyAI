---
name: keep-my-ai
description: >-
  Keep local AI rules, skills, and per-project context files (.agents, .claude,
  .codex, .cursor, .gemini, AGENTS.md, CLAUDE.md, GEMINI.md) backed up across
  Linux, macOS, and Windows in a single private vault while guaranteeing zero AI
  traces, zero Co-Authored-By trailers, and zero tracked agent files in public
  or team Git repositories. Use when setting up a private AI dotfiles vault,
  configuring ~/.gitignore_global, snapshotting or restoring local agent configs
  across machines, or auditing a Git repository for accidental AI traces.
---

# KeepMyAI — Zero-Trace Repos + Cross-PC Private AI Vault

KeepMyAI enforces two complementary invariants on every machine (**Linux, macOS, Windows**):
1. **Zero AI traces in project repos**: never commit `.agents`, `.claude`, `.codex`, `.cursor`, `.gemini`, `.windsurf`, `.opencode`, `.mcp.json`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or `Co-Authored-By` AI trailers into public/team Git repositories.
2. **Zero context loss across machines**: archive all global rules, `~/.gitignore_global`, and per-project local AI files into **one dedicated PRIVATE Git vault**, linked back via symlinks (Linux/macOS) or NTFS directory junctions (Windows, no Admin required).

---

## Reference Map (Load On Demand)

| Topic | Reference | Load When |
| :--- | :--- | :--- |
| **3-Layer Architecture** | [`references/methodology.md`](./references/methodology.md) | Choosing between Private Git Vault, Syncthing/Drive, or `chezmoi` + `age` |
| **Git & OS Pitfalls** | [`references/git-and-os-gotchas.md`](./references/git-and-os-gotchas.md) | Debugging trailing-slash symlink bugs, vault negation, Windows junctions, or scrubbing local commits |
| **Secret Hygiene** | [`references/secret-hygiene.md`](./references/secret-hygiene.md) | Verifying no API keys, `.env`, OAuth tokens, or live `mcp_config.json` enter the vault |
| **Ready Templates** | [`references/templates/`](./references/templates/) | Bootstrapping `gitignore_global`, `vault-gitignore`, or `zero-ai-traces.md` |

---

## Standard Workflow

### 1. Diagnose Machine Hygiene First
```bash
node <skill-dir>/scripts/vault-cli.mjs doctor
```
Checks `git config --global core.excludesFile`, flags the trailing-slash symlink bug in `~/.gitignore_global`, and verifies global zero-trace rules across detected tools.

### 2. Initialize a Private Vault (Once)
```bash
node <skill-dir>/scripts/vault-cli.mjs init ~/Developments/repos/ai-dotfiles --remote https://github.com/<user>/ai-dotfiles.git
```
Creates `global/gitignore_global`, `global/rules/zero-ai-traces.md`, a secret-blocking + `!projects/**` `.gitignore`, `.gitattributes`, and initializes Git on `main`. **Ensure the remote repository is set to PRIVATE before pushing.**

### 3. Activate Global Shield & Rules on Any PC (Linux, macOS, Windows)
```bash
node <skill-dir>/scripts/vault-cli.mjs restore --vault ~/Developments/repos/ai-dotfiles --repos-dir ~/Developments/repos
```
- Links `~/.gitignore_global` and configures `git config --global core.excludesFile`.
- Links `zero-ai-traces.md` to `~/.gemini/config/GEMINI.md`, `~/.claude/CLAUDE.md`, and `~/.codex/AGENTS.md` (where present).
- Restores every backed-up `projects/<repo>/*` into matching local clones via symlinks / Windows NTFS junctions (with automatic copy fallback).

### 4. Snapshot Local AI Files from Any Project
```bash
node <skill-dir>/scripts/vault-cli.mjs snapshot /path/to/MyProject --vault ~/Developments/repos/ai-dotfiles
```
Copies non-secret local AI files into `projects/MyProject/`, refuses any secret filenames (`.env`, `*.key`, `*token*`, `auth.json`), and links them back into `MyProject/` so they remain active locally while completely invisible to `git status`.

### 5. Audit Before Every Push (Mandatory Gate)
```bash
node <skill-dir>/scripts/vault-cli.mjs audit /path/to/MyProject --history
```
Exits `0` (`CLEAN`) only when:
- `0` AI working files are tracked (`git ls-files`) or visible (`git status --porcelain`).
- `0` commits contain AI `Co-Authored-By` trailers or AI authorship mentions.
- Global `core.excludesFile` is active and symlink-safe.

---

## Non-Negotiable Rules

- **Never include trailing `/` on folder names** in `~/.gitignore_global` (`.agents`, not `.agents/`) — trailing slashes fail to ignore directory symlinks.
- **Never commit plaintext secrets** (`.env`, API keys, OAuth tokens, live `mcp_config.json`) even inside a private vault.
- **Never commit Git symlinks** inside public cross-OS repositories (breaks Windows clones without `core.symlinks=true`).
- **Always confirm the vault remote is Private** before the first `git push`.
