#!/usr/bin/env bash
# Configure this git repository to use versioned hooks in .githooks/.
# Run once after `git init` or cloning:
#     .githooks/install.sh
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(git -C "${HERE}" rev-parse --show-toplevel)"

chmod +x "${HERE}/pre-commit" "${HERE}/install.sh"
git -C "${ROOT}" config core.hooksPath .githooks
echo "core.hooksPath -> .githooks"

if command -v gitleaks >/dev/null 2>&1; then
    echo "gitleaks: $(gitleaks version) at $(command -v gitleaks)"
else
    cat >&2 <<'MSG'

gitleaks is not on PATH. The pre-commit hook requires gitleaks (or Docker fallback):
  Arch:    sudo pacman -S gitleaks
  macOS:   brew install gitleaks
  Go:      go install github.com/zricethezav/gitleaks/v8@latest
  Binary:  https://github.com/gitleaks/gitleaks/releases
MSG
fi
