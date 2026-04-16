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
          // Dotfiles and type declarations
          '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts)$',
          '\\.d\\.ts$',
          // Build & tool configs
          '(^|/)tsconfig\\.json$',
          '(^|/)(babel|jest|tsup|tsconfig|vitest|playwright|next|tailwind|postcss)\\.config\\.(js|cjs|mjs|ts|json)$',
          '(^|/)index\\.(ts|js)$',
          // Test files (Jest / Vitest / Playwright)
          '\\.(spec|test|e2e|e2e-spec)\\.(ts|tsx|js|jsx)$',
          // Service entry points
          '(^|/)(main|server|bootstrap)\\.(ts|js)$',
          // NestJS reflection-loaded files
          '\\.(module|controller|resolver|gateway|guard|interceptor|filter|pipe|decorator|strategy|service)\\.ts$',
          // Next.js App Router conventions
          '(^|/)(page|layout|route|loading|error|not-found|template|middleware|default)\\.(ts|tsx|js|jsx)$',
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
