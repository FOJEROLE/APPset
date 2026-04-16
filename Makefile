.DEFAULT_GOAL := help
.PHONY: help install dev up down logs ps clean lint typecheck test format deps-check check prereqs

help:  ## Affiche cette aide
	@awk 'BEGIN {FS = ":.*##"; printf "\nCommandes disponibles :\n\n"} /^[a-zA-Z_-]+:.*?##/ { printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

install:  ## Installe les dépendances
	pnpm install

dev:  ## Démarre l'infra locale (docker-compose)
	docker compose up -d
	@echo "Infra locale démarrée. Services :"
	@echo "  PostgreSQL : localhost:5432 (faro_dev / faro_dev_password)"
	@echo "  NATS       : localhost:4222 (monitoring: http://localhost:8222)"
	@echo "  Redis      : localhost:6379"
	@echo "  MinIO      : http://localhost:9000 (console: http://localhost:9001)"

up: dev  ## Alias pour dev

down:  ## Arrête l'infra locale
	docker compose down

logs:  ## Affiche les logs de l'infra locale
	docker compose logs -f

ps:  ## Affiche l'état de l'infra locale
	docker compose ps

clean:  ## Nettoie builds, caches et node_modules
	pnpm clean

lint:  ## Lint tout le code
	pnpm lint
	pnpm format:check

typecheck:  ## Typecheck tout le code
	pnpm typecheck

test:  ## Exécute tous les tests
	pnpm test

format:  ## Formate tout le code
	pnpm format

deps-check:  ## Vérifie les règles d'architecture (dependency-cruiser)
	pnpm deps:check

check:  ## Lance tous les checks (lint, typecheck, deps-check, tests)
	pnpm lint
	pnpm format:check
	pnpm typecheck
	pnpm deps:check
	pnpm test

prereqs:  ## Vérifie que les prérequis sont installés
	@bash scripts/check-prereqs.sh
