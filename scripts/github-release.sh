#!/usr/bin/env bash
set -euo pipefail

tag="v$VERSION"
package="[i18n-at@$VERSION on npm](https://www.npmjs.com/package/i18n-at/v/$VERSION)"
if git show-ref --verify --quiet "refs/tags/$tag"; then
  test "$(git rev-parse "refs/tags/$tag^{commit}")" = "$SOURCE" || {
    echo "::error::Tag $tag points to a different commit" >&2
    exit 1
  }
fi

# Distinguish a missing release from a failed GitHub API request.
existing=$(gh api --paginate "repos/$GITHUB_REPOSITORY/releases?per_page=100" \
  --jq ".[] | select(.tag_name == \"$tag\") | .id")
if [[ -z "$existing" ]]; then
  gh release create "$tag" --target "$SOURCE" --title "$tag" --notes "$package" --generate-notes
else
  # Preserve manually edited notes. Repair the original placeholder only.
  body=$(gh api "repos/$GITHUB_REPOSITORY/releases/$existing" --jq .body)
  if [[ "$tag" = v0.3.1 && "$body" = "Automated release for v0.3.1." ]]; then
    printf '%s\n\n%s\n\n' "$package" "Updates the usage guide and React examples. The core source is unchanged from v0.3.0." > "$RUNNER_TEMP/notes.md"
    gh api --method POST "repos/$GITHUB_REPOSITORY/releases/generate-notes" \
      -f tag_name="$tag" -f previous_tag_name=v0.3.0 --jq .body >> "$RUNNER_TEMP/notes.md"
    gh release edit "$tag" --notes-file "$RUNNER_TEMP/notes.md"
  fi
fi
url=$(gh release view "$tag" --json url --jq .url)
echo "[GitHub Release $tag]($url)" >> "$GITHUB_STEP_SUMMARY"
