import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: {
          module: 'CommonJS',
          moduleResolution: 'Node10',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          esModuleInterop: true,
          target: 'ES2022',
        },
      },
    ],
  },
  // @faro/shared-types is ESM-only ("type":"module", no "require" export condition).
  // Map it to the TypeScript source; also remap .js→.ts for ESM-style re-exports.
  moduleNameMapper: {
    '^@faro/shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    // ESM source files use .js extensions in imports; remap them to .ts for ts-jest
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testMatch: ['<rootDir>/test/**/*.spec.ts'],
  setupFiles: ['reflect-metadata'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.module.ts', '!src/index.ts'],
  coverageDirectory: 'coverage',
};

export default config;
