#!/usr/bin/env node
// KeepMyAI — Cross-Platform Private Vault & Zero-AI-Trace Auditor (Zero Dependencies)
// Works identically on Linux, macOS, and Windows (Node.js 18+).
// Commands: init, snapshot, restore, status, audit, doctor

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = path.resolve(__dirname, '../references/templates');
const HOME = os.homedir();
const IS_WIN = process.platform === 'win32';

const AGENT_ITEMS = [
  '.agents',
  '.agent',
  '_agents',
  '_agent',
  '.claude',
  '.codex',
  '.cursor',
  '.gemini',
  '.windsurf',
  '.opencode',
  '.mcp.json',
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
];

const AGENT_AUDIT_PATTERNS = [
  /^(?:.*\/)?\.(?:agents|agent|claude|codex|cursor|gemini|windsurf|opencode)(?:\/|$)/i,
  /^(?:.*\/)?_(?:agents|agent)(?:\/|$)/i,
  /^(?:.*\/)?\.mcp\.json$/i,
  /^(?:.*\/)?(?:AGENTS|CLAUDE|GEMINI)\.md$/,
  /^(?:.*\/)?\.ergo-qa(?:\/|$)/i,
];

const SECRET_NAME_RE = /(?:^\.env(?:\.|$)|\.(?:key|pem|p12|pfx)$|secret|token|credential|^auth\.json$|^mcp_config\.json$)/i;

const AI_COMMIT_TRAILER_RE = [
  /co-authored-by:\s*.*(?:claude|anthropic|copilot|gemini|antigravity|cursor|codex|openai|chatgpt|windsurf|codeium|ai\s+assistant|noreply@anthropic\.com)/i,
  /\b(?:generated\s+(?:by|with)\s+(?:claude|chatgpt|gpt|gemini|copilot|cursor|antigravity|ai\b)|created\s+with\s+(?:claude|cursor|copilot|antigravity))/i,
];

function printHelp() {
  console.log(`KeepMyAI Vault & Repository Hygiene CLI (Linux, macOS, Windows)

Usage:
  node vault-cli.mjs init <vault-dir> [--remote <url>]
      Scaffold a new PRIVATE vault repo (global gitignore, zero-AI rules, secret-blocking .gitignore).

  node vault-cli.mjs snapshot <project-dir> --vault <vault-dir> [--dry-run]
      Archive local AI config files from <project-dir> into <vault-dir>/projects/<name>/
      and link them back via symlink / Windows NTFS junction (refuses secret files).

  node vault-cli.mjs restore --vault <vault-dir> [--repos-dir <dir>] [--copy] [--dry-run]
      Configure git core.excludesFile, link global rules (Antigravity/Claude/Codex),
      and restore backed-up project links into matching repos under <repos-dir>.

  node vault-cli.mjs audit [repo-dir] [--history] [--json]
      Audit a Git repo for tracked/staged/untracked AI files and AI commit trailers.
      Exits non-zero if any blocking AI trace is detected.

  node vault-cli.mjs status --vault <vault-dir> [--repos-dir <dir>]
      Inspect global gitignore, global rules, and backed-up project links.

  node vault-cli.mjs doctor [--json]
      Diagnose local Git hygiene, trailing-slash symlink bugs, and global rule setup.`);
}

function runGit(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function removePath(target) {
  try {
    const st = fs.lstatSync(target);
    if (st.isSymbolicLink()) fs.unlinkSync(target);
    else fs.rmSync(target, { recursive: true, force: true });
  } catch {}
}

function linkOrCopy(src, dest, { copy = false, dryRun = false } = {}) {
  const isDir = fs.statSync(src).isDirectory();
  if (dryRun) {
    console.log(`  [dry-run]   ${copy ? 'copy' : isDir && IS_WIN ? 'junction' : 'link'} ${dest} -> ${src}`);
    return 'dry-run';
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  removePath(dest);
  if (copy) {
    fs.cpSync(src, dest, { recursive: true });
    console.log(`  [copied]    ${dest}`);
    return 'copied';
  }
  try {
    if (isDir) {
      fs.symlinkSync(src, dest, IS_WIN ? 'junction' : 'dir');
      console.log(`  [${IS_WIN ? 'junction' : 'symlink'}]  ${dest} -> ${src}`);
      return IS_WIN ? 'junction' : 'symlink';
    }
    fs.symlinkSync(src, dest, 'file');
    console.log(`  [symlink]   ${dest} -> ${src}`);
    return 'symlink';
  } catch (err) {
    fs.cpSync(src, dest, { recursive: true });
    console.log(`  [copied]    ${dest} (fallback: ${err.code || err.message})`);
    return 'copied-fallback';
  }
}

function getGlobalRuleTargets() {
  const targets = [];
  if (fs.existsSync(path.join(HOME, '.gemini'))) targets.push(path.join(HOME, '.gemini', 'config', 'GEMINI.md'));
  if (fs.existsSync(path.join(HOME, '.claude'))) targets.push(path.join(HOME, '.claude', 'CLAUDE.md'));
  if (fs.existsSync(path.join(HOME, '.codex'))) targets.push(path.join(HOME, '.codex', 'AGENTS.md'));
  return targets;
}

function copySafeTree(src, dest, skippedSecrets) {
  const st = fs.statSync(src);
  const base = path.basename(src);
  if (SECRET_NAME_RE.test(base)) {
    skippedSecrets.push(src);
    return false;
  }
  if (!st.isDirectory()) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    return true;
  }
  fs.mkdirSync(dest, { recursive: true });
  let copiedAny = false;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const childSrc = path.join(src, entry.name);
    const childDest = path.join(dest, entry.name);
    if (copySafeTree(childSrc, childDest, skippedSecrets)) copiedAny = true;
  }
  return copiedAny;
}

function cmdInit(vaultDir, flags) {
  if (!vaultDir) {
    console.error('Usage: vault-cli.mjs init <vault-dir> [--remote <url>]');
    process.exit(1);
  }
  const absVault = path.resolve(vaultDir);
  fs.mkdirSync(path.join(absVault, 'global', 'rules'), { recursive: true });
  fs.mkdirSync(path.join(absVault, 'projects'), { recursive: true });

  const copyTpl = (tplName, relDest) => {
    const dest = path.join(absVault, relDest);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(path.join(TEMPLATES_DIR, tplName), dest);
      console.log(`  [created]   ${relDest}`);
    } else {
      console.log(`  [exists]    ${relDest}`);
    }
  };

  console.log(`Initializing private KeepMyAI vault at ${absVault}`);
  copyTpl('gitignore_global', path.join('global', 'gitignore_global'));
  copyTpl('zero-ai-traces.md', path.join('global', 'rules', 'zero-ai-traces.md'));
  copyTpl('vault-gitignore', '.gitignore');

  const attrPath = path.join(absVault, '.gitattributes');
  if (!fs.existsSync(attrPath)) {
    fs.writeFileSync(attrPath, '* text=auto\n*.mjs text eol=lf\n*.md text eol=lf\n*.json text eol=lf\ngitignore_global text eol=lf\n');
    console.log('  [created]   .gitattributes');
  }

  const readmePath = path.join(absVault, 'README.md');
  if (!fs.existsSync(readmePath)) {
    fs.writeFileSync(
      readmePath,
      `# Private AI Config Vault\n\n> Keep this repository **PRIVATE** on GitHub/GitLab.\n\nManaged with [KeepMyAI](https://github.com/dahikino/KeepMyAI).\n\n- Restore on a new PC: \`node <keepmyai>/scripts/vault-cli.mjs restore --vault . --repos-dir ..\`\n- Snapshot a project:  \`node <keepmyai>/scripts/vault-cli.mjs snapshot ../MyProject --vault .\`\n`
    );
    console.log('  [created]   README.md');
  }

  if (!fs.existsSync(path.join(absVault, '.git'))) {
    runGit(['init', '-b', 'main'], absVault);
    if (flags.remote) runGit(['remote', 'add', 'origin', flags.remote], absVault);
    console.log('  [git]       initialized repository on branch main');
  }

  console.log('\nNext steps:');
  console.log(`  1. Run: node "${path.join(__dirname, 'vault-cli.mjs')}" restore --vault "${absVault}"`);
  console.log('  2. Create a PRIVATE repository on GitHub before pushing.');
}

function cmdSnapshot(projectDir, flags) {
  if (!projectDir || !flags.vault) {
    console.error('Usage: vault-cli.mjs snapshot <project-dir> --vault <vault-dir> [--dry-run]');
    process.exit(1);
  }
  const absProj = path.resolve(projectDir);
  const absVault = path.resolve(flags.vault);
  if (!fs.existsSync(absProj)) {
    console.error(`Project directory not found: ${absProj}`);
    process.exit(1);
  }
  if (!fs.existsSync(absVault)) {
    console.error(`Vault directory not found: ${absVault} (run \`init\` first)`);
    process.exit(1);
  }

  const projName = path.basename(absProj);
  const vaultProjDir = path.join(absVault, 'projects', projName);
  const skippedSecrets = [];
  let captured = 0;

  console.log(`Snapshotting local AI files from ${absProj} -> ${vaultProjDir}`);
  for (const item of AGENT_ITEMS) {
    const src = path.join(absProj, item);
    if (!fs.existsSync(src)) continue;

    try {
      const st = fs.lstatSync(src);
      if (st.isSymbolicLink() && fs.realpathSync(src).startsWith(vaultProjDir)) {
        console.log(`  [linked]    ${item} (already managed by vault)`);
        continue;
      }
    } catch {}

    if (SECRET_NAME_RE.test(item)) {
      skippedSecrets.push(src);
      continue;
    }

    const vaultDest = path.join(vaultProjDir, item);
    if (flags.dryRun) {
      console.log(`  [dry-run]   archive ${src} -> ${vaultDest} and link back`);
      captured++;
      continue;
    }

    fs.mkdirSync(vaultProjDir, { recursive: true });
    removePath(vaultDest);
    const itemSkipped = [];
    const copied = copySafeTree(src, vaultDest, itemSkipped);
    skippedSecrets.push(...itemSkipped);
    if (copied) {
      if (itemSkipped.length > 0 && fs.statSync(src).isDirectory()) {
        // Preserve untouched secret files in place; link only archived non-secret children
        for (const child of fs.readdirSync(vaultDest)) {
          linkOrCopy(path.join(vaultDest, child), path.join(src, child), { copy: false, dryRun: false });
        }
      } else {
        linkOrCopy(vaultDest, src, { copy: false, dryRun: false });
      }
      captured++;
    }
  }

  if (skippedSecrets.length) {
    console.log('\n[SECURITY] Skipped potential secret file(s) — NOT archived:');
    skippedSecrets.forEach(s => console.log(`  - ${s}`));
  }
  if (!captured) console.log('  No unmanaged local AI config files found.');
  else if (!flags.dryRun) console.log(`\nArchived ${captured} item(s). Commit & push inside your PRIVATE vault.`);
}

function cmdRestore(flags) {
  if (!flags.vault) {
    console.error('Usage: vault-cli.mjs restore --vault <vault-dir> [--repos-dir <dir>] [--copy] [--dry-run]');
    process.exit(1);
  }
  const absVault = path.resolve(flags.vault);
  const reposDir = path.resolve(flags.reposDir || path.dirname(absVault));
  if (!fs.existsSync(absVault)) {
    console.error(`Vault directory not found: ${absVault}`);
    process.exit(1);
  }

  console.log(`Restoring KeepMyAI vault (${process.platform} | vault: ${absVault} | repos: ${reposDir})`);

  // 1. Global gitignore
  const giSrc = path.join(absVault, 'global', 'gitignore_global');
  const giDest = path.join(HOME, '.gitignore_global');
  if (fs.existsSync(giSrc)) {
    linkOrCopy(giSrc, giDest, { copy: flags.copy, dryRun: flags.dryRun });
    if (flags.dryRun) {
      console.log(`  [dry-run]   git config --global core.excludesFile "${giDest}"`);
    } else {
      runGit(['config', '--global', 'core.excludesFile', giDest], HOME);
      console.log(`  [git]       core.excludesFile = ${giDest}`);
    }
  }

  // 2. Global rules
  const ruleSrc = path.join(absVault, 'global', 'rules', 'zero-ai-traces.md');
  if (fs.existsSync(ruleSrc)) {
    for (const dest of getGlobalRuleTargets()) {
      linkOrCopy(ruleSrc, dest, { copy: flags.copy, dryRun: flags.dryRun });
    }
  }

  // 3. Per-project links
  const projectsRoot = path.join(absVault, 'projects');
  if (fs.existsSync(projectsRoot)) {
    for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const projVaultDir = path.join(projectsRoot, entry.name);
      const repoDestDir = path.join(reposDir, entry.name);
      if (!fs.existsSync(repoDestDir)) {
        console.log(`  [skipped]   ${entry.name} (not cloned at ${repoDestDir})`);
        continue;
      }
      for (const item of fs.readdirSync(projVaultDir)) {
        linkOrCopy(path.join(projVaultDir, item), path.join(repoDestDir, item), { copy: flags.copy, dryRun: flags.dryRun });
      }
    }
  }
}

function cmdStatus(flags) {
  if (!flags.vault) {
    console.error('Usage: vault-cli.mjs status --vault <vault-dir> [--repos-dir <dir>]');
    process.exit(1);
  }
  const absVault = path.resolve(flags.vault);
  const reposDir = path.resolve(flags.reposDir || path.dirname(absVault));
  let excludes = '(not set)';
  try {
    excludes = runGit(['config', '--global', '--get', 'core.excludesFile'], HOME);
  } catch {}

  console.log(`KeepMyAI Vault Status (${absVault})`);
  console.log(`  Git global core.excludesFile : ${excludes}`);
  console.log(`  ~/.gitignore_global exists   : ${fs.existsSync(path.join(HOME, '.gitignore_global'))}`);
  console.log('\nGlobal Rules:');
  for (const p of getGlobalRuleTargets()) {
    const kind = fs.existsSync(p) ? (fs.lstatSync(p).isSymbolicLink() ? 'symlink' : 'file') : 'missing';
    console.log(`  - ${p} [${kind}]`);
  }
  console.log('\nBacked-up Projects:');
  const projectsRoot = path.join(absVault, 'projects');
  if (!fs.existsSync(projectsRoot)) return console.log('  (none)');
  for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const items = fs.readdirSync(path.join(projectsRoot, entry.name));
    const cloned = fs.existsSync(path.join(reposDir, entry.name));
    console.log(`  - ${entry.name} (${items.join(', ')}) -> ${cloned ? 'repo present' : 'repo not cloned'}`);
  }
}

function checkGlobalExcludes() {
  const findings = [];
  let excludesFile = null;
  try {
    excludesFile = runGit(['config', '--global', '--get', 'core.excludesFile'], HOME);
  } catch {}
  if (!excludesFile) {
    findings.push({ severity: 'warning', rule: 'global-excludes-unset', message: 'git config --global core.excludesFile is not configured.' });
    return { excludesFile: null, findings };
  }
  const resolved = excludesFile.startsWith('~/') ? path.join(HOME, excludesFile.slice(2)) : excludesFile;
  if (!fs.existsSync(resolved)) {
    findings.push({ severity: 'error', rule: 'global-excludes-missing', message: `Configured core.excludesFile does not exist: ${resolved}` });
    return { excludesFile: resolved, findings };
  }
  const lines = fs.readFileSync(resolved, 'utf8').split(/\r?\n/);
  const trailingSlashDirs = lines
    .map(l => l.trim())
    .filter(l => /^(\.agents|\.agent|_agents|_agent|\.claude|\.codex|\.cursor|\.gemini|\.windsurf|\.opencode)\/$/.test(l));
  if (trailingSlashDirs.length) {
    findings.push({
      severity: 'warning',
      rule: 'gitignore-trailing-slash',
      message: `Trailing "/" on ${trailingSlashDirs.join(', ')} in ${resolved} does NOT ignore directory symlinks; remove trailing "/".`,
    });
  }
  return { excludesFile: resolved, findings };
}

function cmdAudit(repoDir, flags) {
  const absRepo = path.resolve(repoDir || '.');
  if (!fs.existsSync(path.join(absRepo, '.git'))) {
    console.error(`Not a Git repository root: ${absRepo}`);
    process.exit(1);
  }

  const errors = [];
  const warnings = [];

  // 1. Tracked files in index
  const tracked = runGit(['ls-files'], absRepo).split(/\r?\n/).filter(Boolean);
  for (const f of tracked) {
    if (AGENT_AUDIT_PATTERNS.some(re => re.test(f))) {
      errors.push({ rule: 'tracked-agent-file', message: `AI working/config file is tracked in Git: ${f}` });
    }
  }

  // 2. Working tree (staged / untracked)
  const statusOut = runGit(['status', '--porcelain'], absRepo);
  for (const line of statusOut.split(/\r?\n/).filter(Boolean)) {
    const file = line.slice(3).trim();
    if (AGENT_AUDIT_PATTERNS.some(re => re.test(file))) {
      errors.push({ rule: 'unignored-agent-file', message: `AI working/config file visible to Git (${line.slice(0, 2).trim()}): ${file}` });
    }
  }

  // 3. Commit history check (AI authorship / Co-Authored-By trailers)
  if (flags.history !== false) {
    try {
      const logRaw = runGit(['log', '--format=%H%x1f%an <%ae>%x1f%B%x1e', '-n', '200'], absRepo);
      for (const entry of logRaw.split('\x1e').filter(e => e.trim())) {
        const [hash, author, body = ''] = entry.split('\x1f');
        if (/(?:claude|anthropic|copilot|gemini|antigravity|cursor|openai|bot\b)/i.test(author || '')) {
          errors.push({ rule: 'ai-commit-author', message: `Commit ${hash.slice(0, 7)} has AI-like author: ${author}` });
        }
        for (const re of AI_COMMIT_TRAILER_RE) {
          if (re.test(body)) {
            errors.push({ rule: 'ai-commit-trailer', message: `Commit ${hash.slice(0, 7)} contains an AI authorship mention/trailer.` });
            break;
          }
        }
      }
    } catch {
      // Empty repo with 0 commits yet
    }
  }

  // 4. Global excludes sanity check
  const { findings } = checkGlobalExcludes();
  for (const f of findings) (f.severity === 'error' ? errors : warnings).push({ rule: f.rule, message: f.message });

  const report = {
    repository: absRepo,
    status: errors.length === 0 ? 'CLEAN' : 'TRACES_FOUND',
    error_count: errors.length,
    warning_count: warnings.length,
    errors,
    warnings,
  };

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`KeepMyAI Repository Audit: ${absRepo} -> ${report.status}`);
    console.log(`  Blocking traces: ${errors.length} | Warnings: ${warnings.length}`);
    errors.forEach(e => console.log(`  [ERROR] (${e.rule}) ${e.message}`));
    warnings.forEach(w => console.log(`  [WARN]  (${w.rule}) ${w.message}`));
  }

  if (errors.length > 0) process.exit(1);
}

function cmdDoctor(flags) {
  const { excludesFile, findings } = checkGlobalExcludes();
  const ruleTargets = getGlobalRuleTargets().map(p => ({
    path: p,
    exists: fs.existsSync(p),
    type: fs.existsSync(p) ? (fs.lstatSync(p).isSymbolicLink() ? 'symlink' : 'file') : 'missing',
  }));
  const missingRules = ruleTargets.filter(r => !r.exists);
  for (const m of missingRules) {
    findings.push({ severity: 'warning', rule: 'global-rule-missing', message: `Global zero-trace rule missing at ${m.path}` });
  }

  const report = {
    platform: process.platform,
    node: process.version,
    core_excludes_file: excludesFile,
    global_rules: ruleTargets,
    healthy: findings.length === 0,
    findings,
  };

  if (flags.json) return console.log(JSON.stringify(report, null, 2));
  console.log(`KeepMyAI Doctor (${report.platform} | Node ${report.node}) -> ${report.healthy ? 'HEALTHY' : 'NEEDS ATTENTION'}`);
  console.log(`  core.excludesFile : ${excludesFile || '(not configured)'}`);
  for (const r of ruleTargets) console.log(`  Rule ${r.path}: [${r.type}]`);
  if (findings.length) {
    console.log('\nFindings:');
    findings.forEach(f => console.log(`  [${f.severity.toUpperCase()}] (${f.rule}) ${f.message}`));
  }
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) return printHelp();
  const cmd = argv[0];
  const flags = { history: true };
  const pos = [];

  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--copy') flags.copy = true;
    else if (a === '--dry-run') flags.dryRun = true;
    else if (a === '--json') flags.json = true;
    else if (a === '--history') flags.history = true;
    else if (a === '--no-history') flags.history = false;
    else if (a === '--vault') flags.vault = argv[++i];
    else if (a === '--repos-dir') flags.reposDir = argv[++i];
    else if (a === '--remote') flags.remote = argv[++i];
    else if (!a.startsWith('-')) pos.push(a);
  }

  if (cmd === 'init') cmdInit(pos[0], flags);
  else if (cmd === 'snapshot') cmdSnapshot(pos[0], flags);
  else if (cmd === 'restore') cmdRestore(flags);
  else if (cmd === 'status') cmdStatus(flags);
  else if (cmd === 'audit') cmdAudit(pos[0], flags);
  else if (cmd === 'doctor') cmdDoctor(flags);
  else {
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
  }
}

main();
