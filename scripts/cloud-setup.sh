#!/usr/bin/env bash
# Installs this repo's dependencies in Claude Code cloud sessions (claude.ai/code) only; does nothing locally.
# Run by the SessionStart hook in .claude/settings.json. Multi-repo cloud sessions skip repo hooks: run it by hand there.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
set -euo pipefail
cd "$(dirname "$0")/.."
sum=$(cat package-lock.json scripts/cloud-setup.sh | sha256sum | cut -c1-16)
stamp=node_modules/.cloud-setup-stamp
if [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$sum" ]; then exit 0; fi
npm ci --no-audit --no-fund
echo "$sum" > "$stamp"
