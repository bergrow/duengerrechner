#!/usr/bin/env bash
# Sets the version (header and footer) and the release date in index.html.
# Usage: bump-version.sh <major.minor[.fix]> <YYYY-MM-DD>
set -euo pipefail

version="${1:-}"
date="${2:-}"
file="index.html"

[[ "$version" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]] || { echo "Invalid version: '$version'" >&2; exit 1; }
[[ "$date" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo "Invalid date: '$date'" >&2; exit 1; }

header='Version [0-9.]+ <small>\([0-9-]+\)<\/small>'
footer='(<b>bergrows Düngerrechner<\/b>) v[0-9.]+'

for pattern in "$header" "$footer"; do
  count=$(grep -cE "$pattern" "$file" || true)
  [[ "$count" == 1 ]] || { echo "Expected one match for '$pattern' in $file, found $count" >&2; exit 1; }
done

# Already at this version: keep the date, so that a rerun changes nothing
if grep -qF "Version $version <small>" "$file" && grep -qF "</b> v$version<" "$file"; then
  echo "Already at version $version"
  exit 0
fi

sed -E -i.bak \
  -e "s/$header/Version $version <small>($date)<\/small>/" \
  -e "s/$footer/\1 v$version/" \
  "$file"
rm "$file.bak"
echo "Bumped to version $version ($date)"
