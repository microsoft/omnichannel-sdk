const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const security = require('eslint-plugin-security');
const globals = require('globals');

module.exports = tseslint.config(
  { ignores: ['lib/**', 'dist/**', 'test-results/**', 'node_modules/**', '**/*.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  security.configs.recommended,
  { linterOptions: { reportUnusedDisableDirectives: 'warn' } },
  {
    files: ['src/**/*.ts'],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'no-async-promise-executor': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { caughtErrors: 'none' }],
      '@typescript-eslint/no-require-imports': 'warn',
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true }],
      '@typescript-eslint/no-unsafe-function-type': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'off',
      'no-restricted-syntax': ['error', {
        selector: ":matches(VariableDeclarator > MemberExpression.init, AssignmentExpression > MemberExpression.right)[object.name='Constants'][property.name=/Headers$/]",
        message: 'Copy shared Constants headers per request ({ ...Constants.defaultHeaders }); never assign them by reference.'
      }]
    }
  }
);
