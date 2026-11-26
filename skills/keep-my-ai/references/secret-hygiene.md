# Secret Hygiene for Private AI Vaults

Even a **private** Git repository should never store plaintext credentials. Treat your vault as **configuration & instructions only**, never as a password manager.

---

## Never Store in `ai-dotfiles` (Even Private)

| Category | Examples | Why |
| :--- | :--- | :--- |
| **API keys & tokens** | `.env`, `.env.local`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, GitHub PATs | Single leaked PAT compromises every repo & billing account |
| **OAuth / session files** | `auth.json`, `credentials.json`, browser cookies, CLI login caches | Grants live impersonation without MFA |
| **Live MCP configs with keys** | `mcp_config.json` containing `env: { API_KEY: "sk-..." }` | Hardcoded tokens trigger secret scanners and leak across clones |
| **Private keys & certs** | `*.pem`, `*.key`, `*.p12`, `id_ed25519` | Belongs in SSH agent / OS keychain / password manager only |
| **Raw conversation logs** | Session transcripts, `brain/` logs, local DB dumps | Often contain pasted customer data, SQL dumps, or tokens |

---

## Safe Patterns That Work Across PCs

1. **Template + Env Variable Expansion**:
   Store `mcp_config.example.json` using environment placeholders (`${GITHUB_TOKEN}`), and inject real secrets from your OS keychain, 1Password CLI (`op run`), `pass`, or local `.env` ignored by `.gitignore`.
2. **Defense in Depth**:
   - `templates/vault-gitignore` blocks `.env`, `*.key`, `*.pem`, `*secret*`, `*token*`, `*credentials*`, `auth.json`, `mcp_config.json` by default.
   - `vault-cli.mjs snapshot` explicitly skips matching secret filenames and warns you if a nested secret file is spotted inside a folder being snapshotted.
3. **Optional Encryption**:
   If you truly must sync a sensitive file between machines, encrypt it with [`age`](https://github.com/FiloSottile/age) (or use `chezmoi` + `age`) before committing — never commit plaintext secrets.
4. **Verify Repository Visibility**:
   Double-check that your vault repo on GitHub/GitLab is set to **Private** before your first `git push`.
