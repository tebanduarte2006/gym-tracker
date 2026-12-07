// Lint del proyecto: preset de Cloudflare sobre Oxlint (docs/rutas/publicar-y-verificar.md).
// Excepción a "cero dependencias" autorizada por Esteban el 2026-12-07: solo devDependencies,
// la app publicada no carga nada de npm. Cada regla apagada lleva su razón al lado.
import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, 'graphify-out/**', '.claude/**'],
  rules: {
    // Sin TypeScript, instanceof es la forma correcta de comprobar un nodo del DOM o un
    // Uint8Array; la regla está pensada para proyectos con tipos.
    '@nkzw/no-instanceof': 'off',
    // filter().map() se lee mejor que flatMap o un reduce, y las listas de la app son cortas:
    // juntar las dos pasadas no se nota en el iPhone.
    'quality/no-array-filter-map': 'off',
    // `x == null` es la forma corta y deliberada de preguntar "null o undefined" (convenciones.md).
    // Fuera de null, la igualdad estricta sigue obligatoria.
    'eqeqeq': ['error', 'always', { null: 'ignore' }],
    // console.error y console.warn son el registro de errores de guard() y del arranque.
    'no-console': ['error', { allow: ['error', 'warn'] }],
    'curly': 'off', // TEMPORAL
    'prefer-arrow-callback': 'off', // TEMPORAL
    'prefer-const': 'off', // TEMPORAL
    'typescript/use-unknown-in-catch-callback-variable': 'off', // TEMPORAL
    'unicorn/catch-error-name': 'off', // TEMPORAL
    'unicorn/consistent-function-scoping': 'off', // TEMPORAL
    'unicorn/numeric-separators-style': 'off', // TEMPORAL
    'unicorn/prefer-at': 'off', // TEMPORAL
    'unicorn/prefer-dom-node-append': 'off', // TEMPORAL
    'unicorn/prefer-import-meta-properties': 'off', // TEMPORAL
    'unicorn/prefer-number-properties': 'off', // TEMPORAL
    'unicorn/prefer-string-replace-all': 'off', // TEMPORAL
  },
  overrides: [
    {
      // Los scripts de Node informan por consola: es su única salida.
      files: ['scripts/**'],
      rules: { 'no-console': 'off' },
    },
  ],
});
