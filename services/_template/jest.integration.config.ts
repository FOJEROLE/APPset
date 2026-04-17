import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testEnvironmentOptions: {
    customExportConditions: ['node', 'require', 'default'],
  },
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
  testMatch: ['<rootDir>/test/integration/**/*.integration.spec.ts'],
  setupFiles: ['reflect-metadata'],
  // Testcontainers may take up to 60s to pull + start on first run
  testTimeout: 60_000,
  coverageDirectory: 'coverage/integration',
};

export default config;
