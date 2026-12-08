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
    // Estilo establecido del proyecto (más de 300 usos): `if (x) return;` en una línea.
    // Reescribirlo todo sería ruido sin efecto para el usuario.
    'curly': 'off',
    // appendChild es la única forma de insertar nodos en el proyecto (más de 300 usos).
    // append() sería una segunda forma, y la regla dorada pide una sola.
    'unicorn/prefer-dom-node-append': 'off',
    // isNaN e isFinite globales convierten el texto a número antes de comprobar; las
    // versiones de Number no. Cambiarlas en masa alteraría la validación de entradas que
    // llegan como texto. Si se cambia una, que sea con su prueba.
    'unicorn/prefer-number-properties': 'off',
    // Las funciones auxiliares dentro de un render* viven junto a lo único que las usa.
    // Sacarlas al nivel del módulo esparce la lógica de la pantalla.
    'unicorn/consistent-function-scoping': 'off',
    // sw.js y partes antiguas usan `function () {}` a propósito; es estilo, no un error.
    'prefer-arrow-callback': 'off',
    // Nombre de la variable del catch (err, e): estilo.
    'unicorn/catch-error-name': 'off',
    // Regla de TypeScript (`: unknown`); este proyecto no tiene tipos.
    'typescript/use-unknown-in-catch-callback-variable': 'off',
  },
  overrides: [
    {
      // Los scripts de Node informan por consola: es su única salida.
      files: ['scripts/**'],
      rules: { 'no-console': 'off' },
    },
  ],
});
