#!/usr/bin/env bash
set -euo pipefail

# Vérifie que les outils nécessaires au développement sont installés et à la bonne version.

REQUIRED_NODE_MAJOR=22
REQUIRED_PNPM_MAJOR=9
REQUIRED_DOCKER_MAJOR=24

color_red='\033[0;31m'
color_green='\033[0;32m'
color_yellow='\033[0;33m'
color_reset='\033[0m'

missing=0

check_cmd() {
  local cmd="$1"
  local name="$2"
  if command -v "$cmd" >/dev/null 2>&1; then
    echo -e "${color_green}✓${color_reset} $name trouvé"
    return 0
  else
    echo -e "${color_red}✗${color_reset} $name non trouvé"
    missing=$((missing + 1))
    return 1
  fi
}

check_node_version() {
  local version
  version=$(node --version | sed 's/v//' | cut -d. -f1)
  if [ "$version" -ge "$REQUIRED_NODE_MAJOR" ]; then
    echo -e "${color_green}✓${color_reset} Node version $version OK (>= $REQUIRED_NODE_MAJOR)"
  else
    echo -e "${color_red}✗${color_reset} Node version $version trop ancienne (requis : >= $REQUIRED_NODE_MAJOR)"
    missing=$((missing + 1))
  fi
}

check_pnpm_version() {
  local version
  version=$(pnpm --version | cut -d. -f1)
  if [ "$version" -ge "$REQUIRED_PNPM_MAJOR" ]; then
    echo -e "${color_green}✓${color_reset} pnpm version $version OK (>= $REQUIRED_PNPM_MAJOR)"
  else
    echo -e "${color_red}✗${color_reset} pnpm version $version trop ancienne (requis : >= $REQUIRED_PNPM_MAJOR)"
    missing=$((missing + 1))
  fi
}

check_docker_version() {
  local version
  version=$(docker --version | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -n1 | cut -d. -f1)
  if [ "$version" -ge "$REQUIRED_DOCKER_MAJOR" ]; then
    echo -e "${color_green}✓${color_reset} Docker version $version OK (>= $REQUIRED_DOCKER_MAJOR)"
  else
    echo -e "${color_red}✗${color_reset} Docker version $version trop ancienne (requis : >= $REQUIRED_DOCKER_MAJOR)"
    missing=$((missing + 1))
  fi
}

echo "Vérification des prérequis Faro School..."
echo ""

check_cmd node "Node.js" && check_node_version
check_cmd pnpm "pnpm" && check_pnpm_version
check_cmd docker "Docker" && check_docker_version
check_cmd git "Git"

echo ""
if [ "$missing" -gt 0 ]; then
  echo -e "${color_red}$missing prérequis manquants.${color_reset}"
  exit 1
else
  echo -e "${color_green}Tous les prérequis sont satisfaits.${color_reset}"
fi
