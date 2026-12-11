import { defineConfig } from 'vitest/config';

// Desde vitest 4 el exclude por defecto ya no incluye dist/: sin esto, tras un `npm run build`
// vitest tambien corre los .test.js compilados en dist/ (CommonJS) y fallan.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
