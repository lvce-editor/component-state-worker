import { defineConfig } from 'eslint/config'
import * as config from '@lvce-editor/eslint-config'

export default defineConfig([
  ...config.default,
  ...config.recommendedVirtualDom,
  ...config.recommendedVirtualDomStrict,
  ...config.recommendedRegex,
  ...config.recommendedTsconfig,
  ...config.recommendedActions,
  ...config.recommendedNvmrc.map((nvmrcConfig) => ({
    ...nvmrcConfig,
    rules: {
      ...nvmrcConfig.rules,
      'nvmrc/valid-version': ['error', { maximumVersion: '26.15.1' }],
    },
  })),
  ...config.recommendedE2e,
  ...config.recommendedRpc,
  {
    rules: {
      '@cspell/spellchecker': 'off',
      'jest/no-restricted-jest-methods': 'off',
    },
  },
  {
    // test-worker's Test parameter type is not readonly, so this rule reports unchanged e2e files.
    files: ['packages/e2e/**'],
    rules: { '@typescript-eslint/prefer-readonly-parameter-types': 'off' },
  },
  {
    // Component states are arbitrary JSON values that the tests read and edit.
    files: ['packages/e2e/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
])
