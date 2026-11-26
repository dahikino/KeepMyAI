# Git & Cross-OS Pitfalls (Linux, macOS, Windows)

These five real-world edge cases break naive dotfile/gitignore setups. KeepMyAI prevents every one of them by design.

---

## 1. The Trailing-Slash Symlink Bug in `.gitignore`

**Symptom**: You add `.agents/` to `~/.gitignore_global`, symlink `.agents -> ../ai-dotfiles/projects/MyApp/.agents`, and `git status` STILL shows `.agents` as an untracked file!

**Root Cause**: In Git's pattern matcher, a trailing slash (`.agents/`) matches **only real directories**, NOT symbolic links pointing to a directory (`mode 120000`).

**Fix**: Omit the trailing slash:
```gitignore
# Matches real directories AND symlinks / junctions to directories
.agents
.claude
.codex
.cursor
.gemini
```
`vault-cli.mjs doctor` automatically inspects `~/.gitignore_global` and flags any trailing-slash entries on known agent dot-directories.

---

## 2. Global Ignore Hiding Files Inside Your Own Private Vault

**Symptom**: After activating `~/.gitignore_global`, running `git add -A` inside your private `ai-dotfiles` repo silently skips `projects/MyApp/AGENTS.md` and `projects/MyApp/.agents/skills.json`!

**Root Cause**: `core.excludesFile` applies globally to **every** Git repository on the machine — including your private vault itself.

**Fix**: In Git precedence rules, a repository's local `.gitignore` overrides `~/.gitignore_global`. Your private vault's `.gitignore` MUST explicitly negate archived paths under `projects/` (see [`templates/vault-gitignore`](./templates/vault-gitignore)):
```gitignore
!projects/
!projects/**
!projects/**/.agents
!projects/**/.agents/**
!projects/**/AGENTS.md
```

---

## 3. Windows Symlinks vs. NTFS Directory Junctions

**Symptom**: Calling `fs.symlinkSync(src, dest, 'dir')` or `mklink /D` fails with `EPERM` on standard Windows accounts without Administrator privileges or Developer Mode enabled.

**Fix**:
- For **directories** on Windows, always create an **NTFS Directory Junction** (`fs.symlinkSync(src, dest, 'junction')`) — works for standard non-admin users out of the box!
- For **individual files** (`AGENTS.md`, `GEMINI.md`, `.gitignore_global`) on Windows without Developer Mode, attempt `fs.symlinkSync(src, dest, 'file')` and fall back gracefully to `fs.cpSync` if `EPERM` occurs (re-run `vault-cli.mjs restore` after pulling updates, or enable Windows Developer Mode once for live file symlinks).
- **Zero Git symlinks inside public repos**: Never commit symlinks into cross-OS repositories — on Windows without `core.symlinks=true`, Git checks them out as broken 1-line text files.

---

## 4. Line-Ending Corruption (CRLF vs. LF) Across OSes

**Symptom**: Cloning a vault or skill repo on Windows turns `.sh` scripts or `.gitignore` into CRLF, breaking Bash execution on Linux/macOS/WSL.

**Fix**: Commit a `.gitattributes` enforcing explicit line endings:
```gitattributes
* text=auto
*.sh text eol=lf
*.mjs text eol=lf
*.md text eol=lf
*.json text eol=lf
gitignore_global text eol=lf
*.ps1 text eol=crlf
```

---

## 5. Removing Accidental AI Traces from Local Unpushed Commits

If `vault-cli.mjs audit . --history` flags an accidental `Co-Authored-By` trailer or tracked `.agents/` file on a **local, unpushed** repository:

- **Fix the latest commit message**:
  ```bash
  git commit --amend -m "feat: clean commit message"
  ```
- **Untrack an accidentally staged/committed agent file without deleting it from disk**:
  ```bash
  git rm -r --cached .agents AGENTS.md
  git commit --amend --no-edit
  ```
- **Reset a brand-new unpushed repo to a spotless single root commit**:
  ```bash
  git checkout --orphan clean-main
  git rm -rf --cached .
  git add -A
  git commit -m "feat: initial commit"
  git branch -D main && git branch -m main
  ```
  *(Never force-rewrite shared history on a team branch without coordinating first.)*
