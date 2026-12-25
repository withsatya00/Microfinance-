import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    testTimeout: 15_000,
    // All test files share one seeded SQLite database (no per-file reset),
    // and several Phase 6 lifecycle tests mutate the same seed records
    // across files (e.g. application TVX-APP-500210). Running files
    // sequentially avoids cross-file race conditions on shared rows.
    fileParallelism: false,
  },
})
