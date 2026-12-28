/** Lo único de Node que usa `vite.config.ts`, para no añadir @types/node (y que el juego no vea nada de Node). */
declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function writeFileSync(path: string, data: string): void;
}
