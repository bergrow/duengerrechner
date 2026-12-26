#!/usr/bin/env bash
# Prints the version for a release branch: major.minor.fix, without the fix part if it is 0.
# Usage: next-version.sh <branch> <version on main>
#   releases/2.12, main at 2.11.1         -> 2.12
#   releases/2.12, main already at 2.12   -> 2.12.1
#   releases/2.12, main already at 2.12.1 -> 2.12.2
set -euo pipefail

release="${1#releases/}"
current="${2:-}"

if [[ ! "$release" =~ ^[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid release branch: '$1', expected releases/x.y" >&2
  exit 1
elif [[ ! "$current" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]; then
  echo "Invalid version on main: '$current'" >&2
  exit 1
elif [[ "$current" == "$release" ]]; then
  echo "$release.1"
elif [[ "$current" == "$release".* ]]; then
  echo "$release.$((${current##*.} + 1))"
else
  echo "$release"
fi
