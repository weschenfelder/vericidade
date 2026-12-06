#!/usr/bin/env bash
# Gera o site para https://weschenfelder.github.io/vericidade/ e envia para a
# branch gh-pages. Usa o .env.local (Supabase), se existir.
set -euo pipefail
cd "$(dirname "$0")/.."
# No Git Bash do Windows, impede que "/vericidade" vire um caminho do Windows.
export MSYS_NO_PATHCONV=1 MSYS2_ENV_CONV_EXCL='*'
NEXT_PUBLIC_BASE_PATH=/vericidade npm run build
touch out/.nojekyll
cd out
rm -rf .git
git init -q -b gh-pages
git add -A
git -c core.autocrlf=false commit -q -m "Publicar $(date '+%d/%m/%Y %H:%M')"
git push -f -q https://github.com/weschenfelder/vericidade.git gh-pages
rm -rf .git
echo "Publicado. O GitHub Pages leva cerca de 1 minuto para atualizar."
