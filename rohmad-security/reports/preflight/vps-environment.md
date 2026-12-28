# VPS Environment — Preflight

Date: 2026-12-28
VPS: root@68.183.183.232 (Ubuntu, authorized, deployment host for masgib.rohmad.my.id)

## Checks

| Check | Result | Evidence |
|---|---|---|
| SSH access | PASS | `ssh root@68.183.183.232` works with key `~/.ssh/id_ed25519` |
| Terminal access | PASS | commands execute over SSH |
| Python | PASS | /usr/bin/python3 3.14.4; pip installed via get-pip --break-system-packages |
| uv | PASS | uv 0.9.x installed via astral.sh install.sh (`/root/.local/bin/uv`) |
| Strix CLI | PASS | `strix 1.8.1` installed via `uv tool install strix-agent`; `strix --version` returns `strix 1.8.1` |
| Strix CLI execution | PASS | scan initiated: run `masgib-rohmad-my-id_0386`, target https://masgib.rohmad.my.id, log /root/strix_full.log |
| Strix MCP | NOT AVAILABLE | no `mcp` subcommand in strix 1.8.1; flags `--mcp-config/--mcp-server/--mcp-exclude` make strix an MCP CLIENT only. See strix-mcp-status.md |
| Docker | PASS | Docker 29.1.3 active |
| Domain connectivity | PASS | curl from VPS: https://masgib.rohmad.my.id → 200; https://masgib2.rohmad.my.id → 200 |
| Deployment env | PASS | nginx vhosts in /www/server/panel/vhost/nginx/; frontend /var/www/html/frontend/dist; backend /var/www/html/backend (Laravel, PHP-FPM /tmp/php-cgi-84.sock) |
| Provider LLM | PASS | https://oao.ai.id/v1/models with Bearer key → 200 (model deepseek-v4.1-flash-uncensored available) |
