import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Los tests de mapas generan cientos de regiones con semillas distintas: con
    // el ordenador ocupado pasan de los 5 s por defecto sin que nada vaya mal.
    testTimeout: 20_000,
  },
});
