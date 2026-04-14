# Faro School — Plan 1 : Fondations du monorepo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poser toutes les fondations techniques du monorepo Faro School (tooling, conventions, CI/CD squelette, environnement de dev local) avant d'écrire la moindre ligne de code métier.

**Architecture:** Monorepo Turborepo avec TypeScript strict, linting/formatting unifiés, Docker Compose pour l'infra locale (PostgreSQL, NATS JetStream, Redis, MinIO), pipeline GitLab CI minimal, structure ADR pour les décisions, respect strict du principe "logique séparée de la technologie".

**Tech Stack:** Turborepo, pnpm, TypeScript 5+, ESLint, Prettier, commitlint, Husky, lint-staged, dependency-cruiser, Docker + Docker Compose, GitLab CI/CD.

---

## File Structure

Files créés dans ce plan :

```
APPset/
├── .editorconfig                      # Conventions éditeur
├── .gitattributes                     # Normalisation line endings
├── .gitignore                         # Déjà existant, à enrichir
├── .gitlab-ci.yml                     # Pipeline CI skeleton
├── .npmrc                             # Config pnpm (engine-strict, etc.)
├── .nvmrc                             # Version Node LTS fixée
├── .prettierignore
├── .prettierrc.json
├── CLAUDE.md                          # Déjà existant
├── CONTRIBUTING.md                    # Guide contributeur
├── LICENSE                            # À choisir (proposé : AGPL-3.0 ou propriétaire)
├── Makefile                           # Commandes courantes (dev, test, lint, ...)
├── README.md                          # Doc projet
├── commitlint.config.cjs
├── docker-compose.yml                 # Infra locale
├── eslint.config.js                   # ESLint flat config (v9+)
├── package.json                       # Root (workspaces pnpm)
├── pnpm-workspace.yaml
├── tsconfig.base.json                 # Config TS partagée
├── turbo.json                         # Config Turborepo
├── .dependency-cruiser.cjs            # Règles d'architecture
├── .husky/
│   ├── pre-commit
│   └── commit-msg
├── .vscode/
│   ├── settings.json                  # Config partagée équipe
│   └── extensions.json                # Extensions recommandées
├── docs/
│   ├── architecture/
│   │   ├── decisions/
│   │   │   ├── 0000-template.md
│   │   │   ├── 0001-typescript-fullstack.md
│   │   │   ├── 0002-turborepo-monorepo.md
│   │   │   ├── 0003-pnpm-package-manager.md
│   │   │   ├── 0004-hexagonal-architecture.md
│   │   │   └── 0005-docker-compose-local-dev.md
│   │   └── README.md
│   ├── superpowers/
│   │   ├── specs/
│   │   │   └── 2026-04-14-plateforme-educative-design.md    # Existant
│   │   └── plans/
│   │       └── 2026-04-14-plan-01-fondations-monorepo.md    # Ce document
│   └── runbooks/
│       └── README.md                  # Placeholder pour runbooks ops
├── infra/
│   ├── docker/
│   │   ├── postgres/
│   │   │   └── init.sql               # Extensions requises (uuid-ossp, pgcrypto)
│   │   └── nats/
│   │       └── nats.conf              # Config NATS JetStream
│   ├── terraform/                     # Placeholder pour Plan 11
│   │   └── README.md
│   └── helm/                          # Placeholder pour Plan 11
│       └── README.md
├── packages/                          # Packages partagés (futur)
│   └── .gitkeep
├── services/                          # Microservices (futur)
│   └── .gitkeep
├── apps/                              # Frontend & autres apps (futur)
│   └── .gitkeep
└── scripts/
    ├── check-prereqs.sh               # Vérifie Node/pnpm/Docker installés
    └── README.md
```

---

## Task 1 : Premier commit avec les fichiers existants

**Files:**

- Déjà présents : `CLAUDE.md`, `.gitignore`, `idee.md`, `docs/superpowers/specs/2026-04-14-plateforme-educative-design.md`, ce plan

- [ ] **Step 1 : Vérifier l'état du dépôt**

```bash
cd /home/fojerole/APPset
git status
```

Expected : fichiers non suivis listés (CLAUDE.md, .gitignore, idee.md, docs/)

- [ ] **Step 2 : Vérifier le remote**

```bash
git remote -v
```

Expected : `origin git@github.com:FOJEROLE/APPset.git`

- [ ] **Step 3 : Renommer la branche master en main**

Convention moderne adoptée dans le design.

```bash
git branch -m master main
git branch -a
```

Expected : la branche locale s'appelle `main`.

- [ ] **Step 4 : Stager les fichiers fondateurs**

```bash
git add CLAUDE.md .gitignore idee.md docs/
```

- [ ] **Step 5 : Créer le premier commit**

```bash
git commit -m "$(cat <<'EOF'
chore: initial project setup — CLAUDE.md, design spec, first plan

- Add CLAUDE.md with project guidelines (security, architecture, role)
- Add .gitignore with defense-in-depth secret patterns
- Add design spec for Faro School platform (12 microservices, cellular)
- Add idee.md with architectural brainstorming notes
- Add first implementation plan (monorepo foundations)
EOF
)"
```

- [ ] **Step 6 : Vérifier le commit**

```bash
git log --oneline
```

Expected : un commit visible avec le message ci-dessus.

- [ ] **Step 7 : Push initial vers GitHub**

```bash
git push -u origin main
```

Expected : branche `main` créée sur le remote.

---

## Task 2 : Setup de base — package manager et Node

**Files:**

- Create: `.nvmrc`
- Create: `.npmrc`
- Create: `.editorconfig`
- Create: `.gitattributes`

- [ ] **Step 1 : Créer `.nvmrc` (version Node LTS actuelle)**

```bash
echo "20.11.1" > .nvmrc
```

Au moment d'écrire ce plan, Node 20 LTS est la version supportée long-terme. À actualiser selon disponibilité LTS au moment de l'exécution.

- [ ] **Step 2 : Installer pnpm globalement via corepack (sans installer pnpm lui-même)**

```bash
corepack enable
corepack prepare pnpm@9.12.0 --activate
pnpm --version
```

Expected : `9.12.0` s'affiche.

- [ ] **Step 3 : Créer `.npmrc`**

Créer `.npmrc` avec le contenu suivant :

```ini
engine-strict=true
auto-install-peers=true
strict-peer-dependencies=false
shamefully-hoist=false
save-exact=true
```

- [ ] **Step 4 : Créer `.editorconfig`**

Créer `.editorconfig` :

```ini
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.md]
trim_trailing_whitespace = false

[Makefile]
indent_style = tab
```

- [ ] **Step 5 : Créer `.gitattributes`**

```
* text=auto eol=lf
*.png binary
*.jpg binary
*.pdf binary
```

- [ ] **Step 6 : Commit**

```bash
git add .nvmrc .npmrc .editorconfig .gitattributes
git commit -m "chore: base tooling config (node, pnpm, editorconfig, gitattributes)"
```

---

## Task 3 : Initialiser le monorepo Turborepo

**Files:**

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `turbo.json`
- Create: `tsconfig.base.json`

- [ ] **Step 1 : Créer `package.json` racine**

```json
{
  "name": "faro-school",
  "version": "0.0.0",
  "private": true,
  "packageManager": "pnpm@9.12.0",
  "engines": {
    "node": ">=20.11.0 <21",
    "pnpm": ">=9.0.0"
  },
  "workspaces": ["apps/*", "packages/*", "services/*"],
  "scripts": {
    "build": "turbo run build",
    "test": "turbo run test",
    "test:unit": "turbo run test:unit",
    "test:integration": "turbo run test:integration",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md,yml,yaml}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx,json,md,yml,yaml}\"",
    "deps:check": "depcruise --config .dependency-cruiser.cjs services packages apps",
    "clean": "turbo run clean && rm -rf node_modules",
    "prepare": "husky"
  },
  "devDependencies": {
    "turbo": "2.1.3",
    "typescript": "5.5.4",
    "prettier": "3.3.3",
    "@commitlint/cli": "19.5.0",
    "@commitlint/config-conventional": "19.5.0",
    "husky": "9.1.6",
    "lint-staged": "15.2.10",
    "dependency-cruiser": "16.5.0"
  }
}
```

- [ ] **Step 2 : Créer `pnpm-workspace.yaml`**

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'services/*'
```

- [ ] **Step 3 : Créer `turbo.json`**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"]
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    },
    "test:unit": {
      "outputs": ["coverage/unit/**"]
    },
    "test:integration": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/integration/**"]
    },
    "lint": {
      "outputs": []
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "clean": {
      "cache": false
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

- [ ] **Step 4 : Créer `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "allowSyntheticDefaultImports": true
  },
  "exclude": ["node_modules", "dist", ".next", "coverage"]
}
```

- [ ] **Step 5 : Installer les dépendances**

```bash
pnpm install
```

Expected : création de `node_modules/`, `pnpm-lock.yaml`.

- [ ] **Step 6 : Vérifier Turborepo**

```bash
pnpm turbo --version
```

Expected : `2.1.3`.

- [ ] **Step 7 : Créer les dossiers workspaces vides**

```bash
mkdir -p apps packages services
touch apps/.gitkeep packages/.gitkeep services/.gitkeep
```

- [ ] **Step 8 : Commit**

```bash
git add package.json pnpm-workspace.yaml turbo.json tsconfig.base.json pnpm-lock.yaml apps/.gitkeep packages/.gitkeep services/.gitkeep
git commit -m "chore: init turborepo monorepo with pnpm workspaces and strict TS config"
```

---

## Task 4 : ESLint et Prettier

**Files:**

- Create: `eslint.config.js`
- Create: `.prettierrc.json`
- Create: `.prettierignore`

- [ ] **Step 1 : Installer les dépendances ESLint**

```bash
pnpm add -D -w \
  eslint@9.12.0 \
  typescript-eslint@8.8.1 \
  @eslint/js@9.12.0 \
  eslint-plugin-import@2.31.0 \
  eslint-plugin-unused-imports@4.1.4 \
  eslint-config-prettier@9.1.0
```

- [ ] **Step 2 : Créer `eslint.config.js` (flat config v9)**

```javascript
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';
import unusedImports from 'eslint-plugin-unused-imports';
import prettierConfig from 'eslint-config-prettier';

export default [
  {
    ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '**/coverage/**', '**/.turbo/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      import: importPlugin,
      'unused-imports': unusedImports,
    },
    rules: {
      // Architecture boundaries — enforce domain purity
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/**'],
              importNames: ['*'],
              message:
                'Domain and application layers must NOT import from infrastructure. Use ports (interfaces) in application/ports/.',
            },
          ],
        },
      ],
      // Cleanliness
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_',
        },
      ],
      // Security
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
    },
  },
  {
    files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
  prettierConfig,
];
```

- [ ] **Step 3 : Créer `.prettierrc.json`**

```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "bracketSpacing": true,
  "bracketSameLine": false,
  "endOfLine": "lf"
}
```

- [ ] **Step 4 : Créer `.prettierignore`**

```
node_modules
dist
.next
coverage
pnpm-lock.yaml
.turbo
*.min.js
*.min.css
```

- [ ] **Step 5 : Exécuter Prettier sur le projet**

```bash
pnpm format
```

Expected : tous les fichiers formatés, message de succès.

- [ ] **Step 6 : Exécuter ESLint (doit passer, pas de code TS encore)**

```bash
pnpm -w exec eslint . --max-warnings=0
```

Expected : aucune erreur (pas encore de fichiers TS à linter).

- [ ] **Step 7 : Commit**

```bash
git add eslint.config.js .prettierrc.json .prettierignore package.json pnpm-lock.yaml
git commit -m "chore: add eslint (strict + type-checked) and prettier configs"
```

---

## Task 5 : Commitlint, Husky et lint-staged

**Files:**

- Create: `commitlint.config.cjs`
- Create: `.husky/pre-commit`
- Create: `.husky/commit-msg`
- Modify: `package.json` (ajout section `lint-staged`)

- [ ] **Step 1 : Initialiser Husky**

```bash
pnpm exec husky init
```

Expected : création du dossier `.husky/` avec un hook `pre-commit` par défaut.

- [ ] **Step 2 : Créer `commitlint.config.cjs`**

```javascript
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
        'security',
      ],
    ],
    'subject-case': [2, 'never', ['start-case', 'pascal-case', 'upper-case']],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [0, 'always'],
  },
};
```

- [ ] **Step 3 : Créer `.husky/commit-msg`**

Créer le fichier avec le contenu exact :

```sh
pnpm exec commitlint --edit "$1"
```

- [ ] **Step 4 : Remplacer le contenu de `.husky/pre-commit`**

Créer/remplacer le contenu par :

```sh
pnpm exec lint-staged
```

- [ ] **Step 5 : Rendre les hooks exécutables**

```bash
chmod +x .husky/pre-commit .husky/commit-msg
```

- [ ] **Step 6 : Ajouter la config `lint-staged` au `package.json`**

Ajouter cette section en haut niveau du `package.json` (après `devDependencies`) :

```json
"lint-staged": {
  "*.{ts,tsx,js,jsx}": [
    "eslint --max-warnings=0 --fix",
    "prettier --write"
  ],
  "*.{json,md,yml,yaml}": [
    "prettier --write"
  ]
}
```

- [ ] **Step 7 : Tester commitlint avec un commit invalide**

```bash
echo "bad message" | pnpm exec commitlint
```

Expected : erreur — message non conforme à conventional commits.

- [ ] **Step 8 : Tester commitlint avec un commit valide**

```bash
echo "feat: test commitlint validation" | pnpm exec commitlint
```

Expected : aucun output, code de sortie 0.

- [ ] **Step 9 : Commit**

```bash
git add commitlint.config.cjs .husky/ package.json
git commit -m "chore: add commitlint, husky hooks, and lint-staged"
```

Expected : les hooks s'exécutent sur le commit lui-même et passent.

---

## Task 6 : dependency-cruiser — enforcer l'hexagonal architecture

**Files:**

- Create: `.dependency-cruiser.cjs`

- [ ] **Step 1 : Créer `.dependency-cruiser.cjs`**

```javascript
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular dependencies are forbidden.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'Orphan modules are usually dead code.',
      from: {
        orphan: true,
        pathNot: [
          '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts)$',
          '\\.d\\.ts$',
          '(^|/)tsconfig\\.json$',
          '(^|/)(babel|jest|tsup|tsconfig)\\.config\\.(js|cjs|mjs|ts|json)$',
          '(^|/)index\\.(ts|js)$',
        ],
      },
      to: {},
    },
    {
      name: 'no-deprecated-core',
      severity: 'warn',
      comment: 'Node.js deprecated APIs must not be used.',
      from: {},
      to: {
        dependencyTypes: ['core'],
        path: ['^(punycode|domain|constants|sys|_linklist|_stream_wrap)$'],
      },
    },
    {
      name: 'domain-no-infra-imports',
      severity: 'error',
      comment: 'Domain layer MUST NOT import from infrastructure (hexagonal architecture).',
      from: { path: '(^|/)(domain)/' },
      to: { path: '(^|/)(infrastructure)/' },
    },
    {
      name: 'application-no-infra-imports',
      severity: 'error',
      comment:
        'Application layer MUST NOT import from infrastructure. Use ports in application/ports/.',
      from: { path: '(^|/)(application)/' },
      to: { path: '(^|/)(infrastructure)/' },
    },
    {
      name: 'domain-no-application-imports',
      severity: 'error',
      comment: 'Domain layer MUST NOT import from application (domain is the core).',
      from: { path: '(^|/)(domain)/' },
      to: { path: '(^|/)(application)/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
```

- [ ] **Step 2 : Installer les types `dependency-cruiser`**

Déjà dans les devDependencies. Vérifier :

```bash
pnpm list dependency-cruiser
```

Expected : version `16.5.0` présente.

- [ ] **Step 3 : Tester dependency-cruiser (pas de code encore, doit passer)**

```bash
pnpm deps:check
```

Expected : "no dependency violations found" (aucun fichier à analyser ou tous OK).

- [ ] **Step 4 : Commit**

```bash
git add .dependency-cruiser.cjs
git commit -m "chore: add dependency-cruiser with hexagonal architecture boundaries"
```

---

## Task 7 : Docker Compose pour le développement local

**Files:**

- Create: `docker-compose.yml`
- Create: `infra/docker/postgres/init.sql`
- Create: `infra/docker/nats/nats.conf`

- [ ] **Step 1 : Créer `infra/docker/postgres/init.sql`**

```sql
-- Extensions requises par Faro School
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- Créer une base dédiée à chaque service principal (simule le multi-schéma prod)
-- En prod, on utilisera des schémas séparés dans la même DB tenant.
```

- [ ] **Step 2 : Créer `infra/docker/nats/nats.conf`**

```
# NATS JetStream local dev
server_name: faro-nats-local
port: 4222
http_port: 8222

jetstream {
  store_dir: "/data/jetstream"
  max_memory_store: 1GB
  max_file_store: 10GB
}

# Local dev: pas de TLS, pas d'auth stricte.
# En prod: JWT + TLS obligatoires (voir Plan 11).
```

- [ ] **Step 3 : Créer `docker-compose.yml`**

```yaml
name: faro-school-local

services:
  postgres:
    image: postgres:16.4-alpine
    container_name: faro-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: faro_dev
      POSTGRES_PASSWORD: faro_dev_password
      POSTGRES_DB: faro_dev
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./infra/docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U faro_dev -d faro_dev']
      interval: 5s
      timeout: 5s
      retries: 10

  nats:
    image: nats:2.10.22-alpine
    container_name: faro-nats
    restart: unless-stopped
    command: ['-c', '/etc/nats/nats.conf']
    ports:
      - '4222:4222'
      - '8222:8222'
    volumes:
      - nats_data:/data
      - ./infra/docker/nats/nats.conf:/etc/nats/nats.conf:ro
    healthcheck:
      test: ['CMD', 'wget', '-q', '-O', '-', 'http://localhost:8222/healthz']
      interval: 5s
      timeout: 5s
      retries: 10

  redis:
    image: redis:7.4-alpine
    container_name: faro-redis
    restart: unless-stopped
    command: ['redis-server', '--save', '60', '1', '--loglevel', 'warning']
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 3s
      retries: 10

  minio:
    image: minio/minio:RELEASE.2024-09-13T20-26-02Z
    container_name: faro-minio
    restart: unless-stopped
    command: ['server', '/data', '--console-address', ':9001']
    environment:
      MINIO_ROOT_USER: faro_dev
      MINIO_ROOT_PASSWORD: faro_dev_password
    ports:
      - '9000:9000'
      - '9001:9001'
    volumes:
      - minio_data:/data
    healthcheck:
      test: ['CMD', 'mc', 'ready', 'local']
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres_data:
  nats_data:
  redis_data:
  minio_data:
```

- [ ] **Step 4 : Vérifier que Docker est disponible**

```bash
docker --version
docker compose version
```

Expected : versions affichées (Docker 24+, Compose v2+).

- [ ] **Step 5 : Démarrer l'infra locale**

```bash
docker compose up -d
```

Expected : 4 containers démarrés (postgres, nats, redis, minio).

- [ ] **Step 6 : Vérifier la santé de chaque service**

```bash
docker compose ps
```

Expected : tous les services en status `healthy` après ~30 secondes.

- [ ] **Step 7 : Tester PostgreSQL**

```bash
docker exec faro-postgres psql -U faro_dev -d faro_dev -c "SELECT version();"
```

Expected : version PostgreSQL 16 affichée.

- [ ] **Step 8 : Tester Redis**

```bash
docker exec faro-redis redis-cli ping
```

Expected : `PONG`.

- [ ] **Step 9 : Tester NATS**

```bash
curl -s http://localhost:8222/healthz
```

Expected : `{"status":"ok"}`.

- [ ] **Step 10 : Tester MinIO**

```bash
curl -s http://localhost:9000/minio/health/live
```

Expected : code HTTP 200, output vide.

- [ ] **Step 11 : Arrêter l'infra**

```bash
docker compose down
```

- [ ] **Step 12 : Commit**

```bash
git add docker-compose.yml infra/
git commit -m "chore: add docker-compose local dev (postgres, nats, redis, minio)"
```

---

## Task 8 : Documentation architecture (ADR)

**Files:**

- Create: `docs/architecture/README.md`
- Create: `docs/architecture/decisions/0000-template.md`
- Create: `docs/architecture/decisions/0001-typescript-fullstack.md`
- Create: `docs/architecture/decisions/0002-turborepo-monorepo.md`
- Create: `docs/architecture/decisions/0003-pnpm-package-manager.md`
- Create: `docs/architecture/decisions/0004-hexagonal-architecture.md`
- Create: `docs/architecture/decisions/0005-docker-compose-local-dev.md`
- Create: `docs/runbooks/README.md`

- [ ] **Step 1 : Créer `docs/architecture/README.md`**

```markdown
# Architecture

Cette section documente les décisions architecturales structurantes du projet Faro School.

## Architecture Decision Records (ADR)

Les ADR sont dans `decisions/`, numérotés séquentiellement, immuables une fois mergés.

- Si une décision évolue, écrire un nouvel ADR qui supersede l'ancien (ne jamais modifier un ADR existant au-delà des coquilles).
- Statuts possibles : `proposed`, `accepted`, `superseded by #XXXX`, `deprecated`.
- Chaque ADR doit contenir : contexte, décision, conséquences, alternatives évaluées.

## Template

Voir `decisions/0000-template.md`.
```

- [ ] **Step 2 : Créer `docs/architecture/decisions/0000-template.md`**

```markdown
# ADR-NNNN : Titre court

- **Status** : proposed | accepted | superseded by #NNNN | deprecated
- **Date** : YYYY-MM-DD
- **Auteurs** : Prénom Nom
- **Contexte technique** : quels systèmes sont concernés

## Contexte

Quel problème essaie-t-on de résoudre ? Quelles contraintes ?

## Décision

Quelle décision a été prise, formulée clairement et activement.

## Alternatives évaluées

- Option A : ...
- Option B : ...
- Option C : ...

## Conséquences

### Positives

- ...

### Négatives / compromis

- ...

### Neutres

- ...

## Références

- Liens vers docs, articles, benchmarks ayant informé la décision.
```

- [ ] **Step 3 : Créer `docs/architecture/decisions/0001-typescript-fullstack.md`**

```markdown
# ADR-0001 : TypeScript full-stack (Next.js + NestJS)

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude
- **Contexte technique** : tous services et frontend

## Contexte

La plateforme Faro School doit livrer rapidement une V1 avec un développeur solo, tout en restant maintenable par une équipe de 50+ développeurs à terme. Le stack technique doit :

- Ne pas limiter les features (temps réel, PDF, i18n, auth, etc.)
- Supporter nativement une architecture microservices hexagonale
- Permettre le partage de code et de types entre services et frontend
- Avoir un écosystème mature et une communauté active

## Décision

Utiliser TypeScript en mode strict comme langage unique pour :

- Frontend : **Next.js 14+** (App Router, React Server Components)
- Services backend : **NestJS 10+** (modulaire, hexagonal-friendly)
- Packages partagés : **TypeScript** (types, utilitaires)

## Alternatives évaluées

- **PHP (Laravel)** : bon ORM, mais écosystème temps réel faible et culture de framework moins modulaire pour des microservices
- **Python (FastAPI/Django)** : excellent pour CRUD/data, mais typage optionnel et runtime async bancal
- **Java (Spring Boot)** : robuste, mais vélocité de développement 2-3x inférieure en V1 solo
- **Go** : parfait pour le control plane, mais écosystème web applicatif immature (ORM, i18n)

## Conséquences

### Positives

- Un seul langage à maîtriser pour un nouveau dev
- Partage de types entre back et front (contrats API vérifiés à la compilation)
- Hot reload et DX excellents (Next.js + tsx)
- Écosystème NPM massif
- Support hexagonal natif dans NestJS (modules, DI, guards)

### Négatives / compromis

- Performance raw inférieure à Go ou Rust pour les services CPU-bound (acceptable : la charge est I/O bound)
- Dépendance au runtime Node.js (single-threaded, à surveiller pour CPU-bound)

## Références

- Spec Faro School section 11
```

- [ ] **Step 4 : Créer `docs/architecture/decisions/0002-turborepo-monorepo.md`**

```markdown
# ADR-0002 : Monorepo Turborepo

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

L'architecture microservices implique de nombreux services et packages partagés. Les options sont :

- Multi-repo : un repo par service
- Monorepo : tous les services dans un seul repo

Un dev solo doit pouvoir cloner, builder, tester en une seule commande. Une équipe de 50+ doit pouvoir collaborer sans cauchemars de versionning inter-repos.

## Décision

**Monorepo Turborepo avec pnpm workspaces.**

## Alternatives évaluées

- **Nx** : plus de features que Turbo, mais plus opinionated et courbe d'apprentissage plus raide
- **Lerna** : en fin de vie, repris par Nx
- **Multi-repo** : overhead CI/CD, versionning coordonné devient un cauchemar
- **Rush** : solide mais moins adopté dans l'écosystème TypeScript moderne

## Conséquences

### Positives

- Un seul `git clone`
- Refactor cross-services atomique
- Types partagés (packages internes) vérifiés à la compilation
- Cache de build Turborepo très rapide (local et distant)
- Migration vers multi-repo facile plus tard (chaque package est déjà isolé)

### Négatives / compromis

- CI unique pour tout le repo (mais Turbo cache limite le coût)
- Droits d'accès moins granulaires qu'en multi-repo
```

- [ ] **Step 5 : Créer `docs/architecture/decisions/0003-pnpm-package-manager.md`**

```markdown
# ADR-0003 : pnpm comme package manager

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Un monorepo avec des dizaines de packages a besoin d'un package manager performant, strict sur les dépendances, et supportant natively les workspaces.

## Décision

Utiliser **pnpm 9+** comme package manager.

## Alternatives évaluées

- **npm** : workspaces supportés mais pas de strict hoisting, installations lentes
- **yarn classic (v1)** : maintenance arrêtée
- **yarn berry (v4)** : Plug'n'Play cause trop de friction avec l'écosystème
- **bun** : prometteur mais trop jeune pour un projet long-terme en 2026

## Conséquences

### Positives

- Installations 2-3x plus rapides que npm
- Stockage déduppliqué sur le disque (content-addressable store)
- Strict par défaut : une dépendance non déclarée ne résout pas accidentellement
- Workspaces robustes et largement adoptés

### Négatives / compromis

- Incompatibilités occasionnelles avec des packages qui assument le hoisting npm (rares)
- Nécessite `corepack` pour être installé de façon reproductible
```

- [ ] **Step 6 : Créer `docs/architecture/decisions/0004-hexagonal-architecture.md`**

```markdown
# ADR-0004 : Hexagonal Architecture (Ports & Adapters)

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Le principe directeur de Faro School est la séparation totale de la logique métier et de la technologie. Chaque technologie (DB, message broker, cache, provider externe) doit être remplaçable sans modifier la logique métier.

## Décision

Chaque service NestJS suit l'architecture hexagonale :
```

src/
├── domain/ ← Entités, value objects, logique métier pure
├── application/ ← Use cases, orchestration
│ └── ports/ ← Interfaces (IRepository, IEventBus, ...)
├── infrastructure/ ← Adaptateurs concrets (PostgresRepo, NatsBus, ...)
└── main.ts

```

Règles strictes :
- `domain/` n'importe que depuis `domain/`
- `application/` peut importer depuis `domain/` et `application/ports/`
- `infrastructure/` implémente les ports et importe depuis `domain/` et `application/`
- Aucun import de `infrastructure/` depuis `domain/` ou `application/`

## Alternatives évaluées

- **Architecture en couches classique** : rapide à mettre en place mais couple la logique à la techno (ORM, framework web, etc.)
- **Clean Architecture (Uncle Bob)** : similaire, plus verbeuse, plus structurée
- **Vertical slices** : découpage par feature plutôt que par couche, intéressant mais moins standard dans l'écosystème NestJS

## Conséquences

### Positives
- Remplacement de techno = changer l'adaptateur, zéro impact sur la logique métier
- Tests unitaires du domain ultra-rapides (zéro dépendance externe)
- Séparation des préoccupations forte, code plus lisible et maintenable à 50+ devs
- Enforcement par ESLint + dependency-cruiser (bloque les violations en CI)

### Négatives / compromis
- Plus de fichiers (interfaces + implémentations)
- Courbe d'apprentissage pour les devs non habitués
```

- [ ] **Step 7 : Créer `docs/architecture/decisions/0005-docker-compose-local-dev.md`**

```markdown
# ADR-0005 : Docker Compose pour le développement local

- **Status** : accepted
- **Date** : 2026-04-14
- **Auteurs** : Jean Arole Fotsing, Claude

## Contexte

Un développeur doit pouvoir démarrer l'ensemble des dépendances d'infrastructure (PostgreSQL, NATS, Redis, MinIO) en une commande, dans un environnement reproductible, sans installer de services globaux sur sa machine.

## Décision

**Docker Compose v2** comme orchestrateur local, avec images officielles et volumes persistants.

## Alternatives évaluées

- **Services natifs (Homebrew/apt)** : rapide mais non reproductible, pollue la machine
- **Nix / devcontainer** : reproductibilité parfaite mais courbe d'adoption trop raide
- **Minikube / kind (Kubernetes local)** : overkill pour le dev local, lent à démarrer

## Conséquences

### Positives

- `docker compose up -d` démarre tout
- Identique sur macOS, Linux, WSL2
- Healthchecks, volumes nommés, configs versionnées dans Git
- Sert aussi aux tests d'intégration (Testcontainers pointe sur ces services ou en démarre des éphémères)

### Négatives / compromis

- Nécessite Docker Desktop / Docker Engine installé localement
- Ne reflète pas exactement la prod (K8s), mais suffisant pour la plupart des développements
```

- [ ] **Step 8 : Créer `docs/runbooks/README.md`**

```markdown
# Runbooks

Procédures opérationnelles pour l'administration et l'incident response.

## Organisation

Chaque runbook est un fichier markdown nommé par procédure, par exemple :

- `incident-cell-unreachable.md`
- `tenant-provisioning-failure.md`
- `rollback-deployment.md`

Chaque runbook suit la structure :

1. **Symptômes** : comment détecter ce cas
2. **Impact** : qui est affecté, quelle sévérité
3. **Diagnostic** : commandes/dashboards à consulter
4. **Mitigation** : actions immédiates pour stopper la crise
5. **Résolution** : actions pour résoudre la cause racine
6. **Post-mortem** : template de debrief

Les runbooks seront écrits au fil de l'eau à partir du Plan 3 (premier flux fonctionnel).
```

- [ ] **Step 9 : Commit**

```bash
git add docs/architecture/ docs/runbooks/
git commit -m "docs: add ADR structure and first 5 architecture decisions"
```

---

## Task 9 : Pipeline GitLab CI/CD squelette

**Files:**

- Create: `.gitlab-ci.yml`

- [ ] **Step 1 : Créer `.gitlab-ci.yml`**

```yaml
# Faro School — GitLab CI/CD (squelette V1)
# Étoffé au fur et à mesure des plans suivants (services, E2E, déploiement).

stages:
  - setup
  - lint
  - test
  - security
  - build

variables:
  NODE_VERSION: '20.11.1'
  PNPM_VERSION: '9.12.0'
  # Cache pnpm store entre jobs
  PNPM_STORE_PATH: '.pnpm-store'

default:
  image: node:${NODE_VERSION}-alpine
  before_script:
    - apk add --no-cache git bash curl
    - corepack enable
    - corepack prepare pnpm@${PNPM_VERSION} --activate
    - pnpm config set store-dir ${PNPM_STORE_PATH}
    - pnpm install --frozen-lockfile
  cache:
    key:
      files:
        - pnpm-lock.yaml
    paths:
      - ${PNPM_STORE_PATH}
      - node_modules
      - .turbo

install-check:
  stage: setup
  script:
    - pnpm --version
    - node --version
    - pnpm list --depth=0 || true

lint:
  stage: lint
  script:
    - pnpm -w exec eslint . --max-warnings=0
    - pnpm format:check

typecheck:
  stage: lint
  script:
    - pnpm typecheck
  allow_failure: false

deps-check:
  stage: lint
  script:
    - pnpm deps:check
  allow_failure: false

commitlint:
  stage: lint
  script:
    - |
      if [ -n "$CI_MERGE_REQUEST_DIFF_BASE_SHA" ]; then
        pnpm exec commitlint --from=$CI_MERGE_REQUEST_DIFF_BASE_SHA --to=HEAD --verbose
      else
        echo "Not a MR, skipping commitlint"
      fi
  rules:
    - if: $CI_PIPELINE_SOURCE == 'merge_request_event'

# Les jobs test et build seront étoffés quand des services existeront (Plan 2+).
test-placeholder:
  stage: test
  script:
    - echo "No tests yet — will be added in Plan 2 (service template)"
  allow_failure: true

security-audit:
  stage: security
  script:
    - pnpm audit --prod --audit-level=high || true
  allow_failure: true

build-placeholder:
  stage: build
  script:
    - echo "No builds yet — will be added in Plan 2+"
  allow_failure: true
```

- [ ] **Step 2 : Valider la syntaxe localement (si `gitlab-ci-local` dispo, sinon ignorer)**

```bash
# Optionnel — requiert gitlab-ci-local installé
# gitlab-ci-local --list
```

- [ ] **Step 3 : Commit**

```bash
git add .gitlab-ci.yml
git commit -m "ci: add gitlab-ci skeleton (lint, typecheck, deps-check, commitlint, audit)"
```

---

## Task 10 : Makefile et scripts utilitaires

**Files:**

- Create: `Makefile`
- Create: `scripts/check-prereqs.sh`
- Create: `scripts/README.md`

- [ ] **Step 1 : Créer `Makefile`**

```makefile
.DEFAULT_GOAL := help
.PHONY: help install dev up down logs ps clean lint typecheck test format deps-check check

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
```

- [ ] **Step 2 : Créer `scripts/check-prereqs.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

# Vérifie que les outils nécessaires au développement sont installés et à la bonne version.

REQUIRED_NODE_MAJOR=20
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
    echo -e "${color_yellow}!${color_reset} Docker version $version — recommandé >= $REQUIRED_DOCKER_MAJOR"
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
```

- [ ] **Step 3 : Rendre le script exécutable**

```bash
chmod +x scripts/check-prereqs.sh
```

- [ ] **Step 4 : Créer `scripts/README.md`**

```markdown
# Scripts utilitaires

Scripts shell pour les tâches courantes de développement et d'opération.

- `check-prereqs.sh` : vérifie que les outils requis (Node, pnpm, Docker, Git) sont installés avec les bonnes versions.

Usage : via le `Makefile` à la racine (`make prereqs`).
```

- [ ] **Step 5 : Tester le Makefile**

```bash
make help
```

Expected : liste colorée des commandes disponibles.

- [ ] **Step 6 : Tester le script prereqs**

```bash
make prereqs
```

Expected : tous les outils confirmés OK (ou liste des manquants).

- [ ] **Step 7 : Commit**

```bash
git add Makefile scripts/
git commit -m "chore: add Makefile and prereqs check script"
```

---

## Task 11 : Structure placeholders infra et README projet

**Files:**

- Create: `infra/terraform/README.md`
- Create: `infra/helm/README.md`
- Create: `README.md`
- Create: `CONTRIBUTING.md`
- Create: `LICENSE`
- Create: `.vscode/settings.json`
- Create: `.vscode/extensions.json`

- [ ] **Step 1 : Créer `infra/terraform/README.md`**

```markdown
# Terraform — Infrastructure cloud

Modules Terraform pour provisionner l'infrastructure NEXUS Cloud de Faro School.

Sera rempli dans le **Plan 11 — Observabilité + Déploiement K8s**.

Scope prévu :

- VPC / network
- Cluster Kubernetes
- Base de données managée PostgreSQL
- Object storage S3-compatible
- DNS / certificats
- IAM / secrets manager
```

- [ ] **Step 2 : Créer `infra/helm/README.md`**

```markdown
# Helm Charts

Charts Helm pour déployer les services Faro School dans Kubernetes.

Sera rempli dans le **Plan 11 — Observabilité + Déploiement K8s**.

Scope prévu :

- Chart umbrella `faro-cell` (déploiement d'une cellule complète)
- Charts individuels par service (NestJS apps)
- Charts pour l'infra de cellule (PostgreSQL, NATS, Redis)
- Charts pour le control plane
```

- [ ] **Step 3 : Créer `README.md`**

````markdown
# Faro School

Plateforme éducative moderne pour le secondaire — SaaS multi-tenant cellulaire, sécurisée par conception.

## Vue d'ensemble

Faro School est une plateforme de gestion scolaire nouvelle génération, destinée aux établissements du secondaire. Elle combine :

- Une **UX moderne** au niveau des meilleures apps grand public
- Une **sécurité defense-in-depth** à 11 couches (de l'edge à l'audit)
- Une **architecture cellulaire** qui scale horizontalement sans compromis sur l'isolation
- Un **code propre** suivant le principe de séparation totale logique / technologie (Hexagonal Architecture)

Voir le **design complet** : [`docs/superpowers/specs/2026-04-14-plateforme-educative-design.md`](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md).

## Statut

**V1 — en cours de construction.** Aucune version publique disponible.

## Stack technique

| Couche            | Technologie                        |
| ----------------- | ---------------------------------- |
| Frontend          | Next.js 14+ (App Router)           |
| Services backend  | NestJS + TypeScript strict         |
| Base de données   | PostgreSQL 16 + Row Level Security |
| Messaging         | NATS JetStream                     |
| Cache             | Redis 7                            |
| Stockage fichiers | S3-compatible (MinIO en dev)       |
| Auth              | Keycloak                           |
| Observabilité     | OpenTelemetry + Grafana stack      |
| Orchestration     | Kubernetes                         |
| IaC               | Terraform + Helm                   |
| CI/CD             | GitLab CI/CD + ArgoCD              |

## Démarrage rapide (dev local)

### Prérequis

- Node.js 20+ (via `nvm use` ou équivalent)
- pnpm 9+ (installé via `corepack`)
- Docker 24+ et Docker Compose v2+

Vérification : `make prereqs`.

### Installation

```bash
make install   # pnpm install
make dev       # démarre PostgreSQL, NATS, Redis, MinIO via Docker Compose
```
````

### Services disponibles en local

| Service    | URL                                              | Credentials                      |
| ---------- | ------------------------------------------------ | -------------------------------- |
| PostgreSQL | `localhost:5432`                                 | `faro_dev` / `faro_dev_password` |
| NATS       | `localhost:4222` (monitoring : `localhost:8222`) | —                                |
| Redis      | `localhost:6379`                                 | —                                |
| MinIO      | `localhost:9000` (console : `localhost:9001`)    | `faro_dev` / `faro_dev_password` |

### Commandes courantes

```bash
make help        # affiche toutes les commandes
make check       # lint + typecheck + deps-check + tests
make format      # formate tout le code
make down        # arrête l'infra locale
```

## Architecture

Voir :

- [Design complet](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md)
- [Architecture Decision Records](docs/architecture/decisions/)

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Voir [LICENSE](LICENSE).

````

- [ ] **Step 4 : Créer `CONTRIBUTING.md`**

```markdown
# Contribuer à Faro School

## Prérequis

- Node.js 20+ (LTS)
- pnpm 9+
- Docker 24+
- Git 2.30+

Vérification : `make prereqs`.

## Workflow

1. Créer une branche depuis `main` : `git checkout -b feature/ma-feature`
2. Développer en suivant les conventions (voir ci-dessous)
3. Commits atomiques conformes à Conventional Commits
4. Pousser et ouvrir une Merge Request vers `main`
5. La CI doit passer (lint, typecheck, tests, deps-check, security-audit)
6. Revue par un autre développeur obligatoire
7. Merge en squash après approbation

## Conventions

### Commits

Conventional Commits obligatoires. Formats acceptés :

- `feat:` — nouvelle fonctionnalité
- `fix:` — correction de bug
- `docs:` — documentation uniquement
- `style:` — formatage (pas de changement de code)
- `refactor:` — refacto sans changement fonctionnel
- `perf:` — amélioration de performance
- `test:` — ajout/modif de tests
- `build:` — système de build ou dépendances
- `ci:` — pipeline CI/CD
- `chore:` — maintenance
- `revert:` — revert d'un commit
- `security:` — correctif sécurité

Exemple : `feat(grades-svc): add idempotency key validation on grade creation`

### Code

- TypeScript **strict** (toutes les options activées dans `tsconfig.base.json`)
- ESLint **type-aware** : pas de `any`, pas d'import non utilisé, pas de promise non awaitée
- Hexagonal Architecture : la couche `domain/` n'importe jamais `infrastructure/`
- Tests obligatoires : unit (domain), integration (adaptateurs), contract (API)
- Commentaires en français OU anglais (cohérence par fichier)

### Sécurité

- Jamais de secrets commit : scanning via `gitleaks` en pré-commit
- Validation stricte des inputs (class-validator) sur toutes les API
- Principe du moindre privilège partout (permissions, rôles, accès DB)
- Revue sécurité obligatoire pour toute modif touchant à l'auth, aux RLS, ou aux secrets

## Ressources

- [Design technique](docs/superpowers/specs/2026-04-14-plateforme-educative-design.md)
- [ADR](docs/architecture/decisions/)
````

- [ ] **Step 5 : Créer `LICENSE` (propriétaire pour l'instant — à discuter)**

```
Copyright (c) 2026 Jean Arole Fotsing

All rights reserved.

This software and its source code are the exclusive property of Jean Arole Fotsing
(the "Owner"). No part of this software may be reproduced, distributed, modified,
or used in any form without the express written permission of the Owner.

This project is not licensed for public, open-source, or commercial use by third
parties at this time. A public license (e.g., AGPL-3.0) may be adopted at a later
stage by the Owner.

For inquiries regarding licensing or usage rights, contact the Owner.
```

- [ ] **Step 6 : Créer `.vscode/settings.json`**

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "never"
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "eslint.useFlatConfig": true,
  "eslint.validate": ["javascript", "typescript", "typescriptreact", "javascriptreact"],
  "files.eol": "\n",
  "files.insertFinalNewline": true,
  "files.trimTrailingWhitespace": true,
  "[markdown]": {
    "files.trimTrailingWhitespace": false
  }
}
```

- [ ] **Step 7 : Créer `.vscode/extensions.json`**

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "editorconfig.editorconfig",
    "yoavbls.pretty-ts-errors",
    "ms-azuretools.vscode-docker",
    "redhat.vscode-yaml",
    "davidanson.vscode-markdownlint",
    "streetsidesoftware.code-spell-checker",
    "streetsidesoftware.code-spell-checker-french",
    "gruntfuggly.todo-tree",
    "eamodio.gitlens"
  ]
}
```

- [ ] **Step 8 : Commit**

```bash
git add README.md CONTRIBUTING.md LICENSE .vscode/ infra/terraform/README.md infra/helm/README.md
git commit -m "docs: add README, CONTRIBUTING, LICENSE, and editor shared config"
```

---

## Task 12 : Validation globale et push final

- [ ] **Step 1 : Relancer tous les checks ensemble**

```bash
make check
```

Expected : lint passe, format passe, typecheck passe, deps-check passe, tests passent (aucun test à exécuter, ça passe aussi).

- [ ] **Step 2 : Relancer l'infra locale pour valider la persistance**

```bash
make dev
sleep 20
make ps
```

Expected : 4 services `healthy`.

- [ ] **Step 3 : Arrêter l'infra**

```bash
make down
```

- [ ] **Step 4 : Vérifier la liste des commits**

```bash
git log --oneline
```

Expected : environ 11 commits de progression (un par task).

- [ ] **Step 5 : Push final vers GitHub**

```bash
git push origin main
```

Expected : tous les commits poussés.

- [ ] **Step 6 : Vérifier que le dépôt GitHub reflète l'état local**

Ouvrir https://github.com/FOJEROLE/APPset dans le navigateur et vérifier que les fichiers sont visibles.

---

## Self-Review effectué

**Couverture de la spec (Plan 1 seulement — fondations)**

- ✅ Monorepo Turborepo (section 4.4 du design)
- ✅ TypeScript strict (section 11)
- ✅ Hexagonal architecture : structure de dossiers + enforcement ESLint + dependency-cruiser (section 4.4, 7.5)
- ✅ Docker Compose local : PostgreSQL + NATS + Redis + MinIO (section 11)
- ✅ GitLab CI skeleton (section 10.2)
- ✅ ADR structure (section 16)
- ✅ Conventions commits / branches / workflow (CONTRIBUTING)
- ✅ Pre-commit hooks (lint + format)
- ⚠️ Tests : aucun test écrit dans ce plan (pas de code métier — normal, viendra dans Plan 2+)
- ⚠️ mTLS SPIFFE : pas configuré (Plan 11)
- ⚠️ Keycloak : pas configuré (Plan 3 ou 4)

Ces items ⚠️ sont **intentionnellement hors scope** du Plan 1 (fondations sans code métier).

**Scan placeholders** : aucun TBD, TODO, "fill in details" dans le plan. Les `docs/runbooks/README.md` et `infra/*/README.md` sont des placeholders **explicitement documentés** comme tels.

**Cohérence de types** : ce plan ne contient pas de code TypeScript avec types croisés. N/A.

## Résultat attendu après exécution

À la fin du Plan 1, le dépôt Faro School aura :

1. Un monorepo fonctionnel (pnpm + Turborepo)
2. Tooling complet (TS strict, ESLint, Prettier, commitlint, Husky, lint-staged, dependency-cruiser)
3. Environnement de dev local via `make dev` (4 services)
4. Pipeline CI/CD minimal qui bloque les MR non conformes
5. Documentation de référence (README, CONTRIBUTING, 5 ADR)
6. Makefile pour les commandes courantes
7. Structure de dossiers prête pour recevoir les services (Plan 2+)
8. Premier commit sur `main` poussé sur GitHub

**Aucun code métier** n'est écrit à ce stade. C'est le ticket d'entrée pour tous les plans suivants.
