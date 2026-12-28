# Windows Environment — Preflight

Date: 2026-12-28
Host: Windows 10, user `shisi`, shell bash/MSYS.

## Checks

| Check | Result | Evidence |
|---|---|---|
| Terminal access | PASS | bash via Hermes terminal tool; POSIX commands run (ls, node, ssh) |
| Node.js + npm/npx | PASS | node v26.15.0 at `/c/Program Files/nodejs/node`; npx works |
| Strix CLI Windows | PARTIAL | `strix.exe` exists in `C:/Users/shisi/tools/strix-venv/Scripts/` (venv Python 3.11.15, strix-agent 1.8.1) but local run blocked: missing `pydantic_core` build (import ArgsKwargs fails). CLI usable on VPS instead |
| Strix MCP Windows | NOT AVAILABLE | See strix-mcp-status.md — strix 1.8.1 exposes no MCP server mode |
| REA | PASS | `node C:\Users\shisi\tools\rea\scripts\rea.mjs --help` runs, rea@7.2.0; MCP registered in Hermes config (`mcp_servers.rea`, enabled: true) |
| Cloudflare security-audit skill | PASS | Installed at `C:\Users\shisi\AppData\Local\hermes\skills\security\security-audit\`; SKILL.md + supporting files present; advise.cjs runs (33 units, 288 files detected on repo) |
| Project access | PASS | `C:\Users\shisi\roh` exists: backend (Laravel), frontend (Vite/React), git repo on branch main |
| Docker local | FAIL (not needed) | `docker info` exit 3; no Docker Desktop. Strix OSS uses subprocess, not containers; not a blocker on VPS |

## Notes

- Local strix venv kept for reference; the working CLI is on the VPS (`strix 1.8.1` via uv tool install).
- Windows is the approved source-editing location per OPERATING_RULES.md §3.
