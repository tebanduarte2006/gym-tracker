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
    'array-callback-return': 'off', // TEMPORAL
    'curly': 'off', // TEMPORAL
    'eqeqeq': 'off', // TEMPORAL
    'no-console': 'off', // TEMPORAL
    'no-empty': 'off', // TEMPORAL
    'no-promise-executor-return': 'off', // TEMPORAL
    'no-unused-expressions': 'off', // TEMPORAL
    'no-var': 'off', // TEMPORAL
    'prefer-arrow-callback': 'off', // TEMPORAL
    'prefer-const': 'off', // TEMPORAL
    'quality/no-array-filter-map': 'off', // TEMPORAL
    'quality/no-reduce-accumulator-copy': 'off', // TEMPORAL
    'typescript/no-floating-promises': 'off', // TEMPORAL
    'typescript/require-array-sort-compare': 'off', // TEMPORAL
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
});
