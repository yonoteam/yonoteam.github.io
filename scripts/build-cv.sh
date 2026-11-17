#!/usr/bin/env bash
# Rebuild static/cv.pdf from data/*.yaml.
# Hugo renders content/cv.md to LaTeX (layouts/cv.latex.tex); LuaLaTeX compiles it.
# Run from the website root:  scripts/build-cv.sh
set -euo pipefail
cd "$(dirname "$0")/.."

out=$(mktemp -d)
trap 'rm -rf -- "$out"' EXIT

hugo --quiet --destination "$out/site"
cp "$out/site/cv.tex" "$out/cv.tex"
(cd "$out" && latexmk -lualatex -interaction=nonstopmode -halt-on-error cv.tex >/dev/null) || {
  echo "LaTeX failed; log follows:" >&2
  tail -40 "$out/cv.log" >&2
  exit 1
}
cp "$out/cv.pdf" static/cv.pdf
echo "Wrote static/cv.pdf ($(pdfinfo static/cv.pdf | awk '/^Pages/{print $2}') pages)"
