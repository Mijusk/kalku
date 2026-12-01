import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Los encargos de contar generan los mapas de cada región con 60 semillas: en
    // la CI pasan de los 5 s por defecto sin que nada vaya mal (igual que en world).
    testTimeout: 20_000,
  },
});
