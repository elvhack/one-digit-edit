import { defineConfig, globalIgnores } from 'eslint/config'
import next from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...next,
  ...typescript,
  globalIgnores([
    '.next/**',
    '.local/**',
    'dist/**',
    'next-env.d.ts',
    'test-results/**',
    'playwright-report/**',
  ]),
  { rules: { 'max-lines': ['error', 300] } },
  {
    files: ['src/**/*.tsx'],
    rules: {
      'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name=/^(aria-label|alt|placeholder|title)$/] > Literal',
          message: 'Use a translated label from src/i18n.',
        },
      ],
    },
  },
])
