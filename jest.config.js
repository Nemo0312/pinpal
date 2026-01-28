const { defaults } = require('jest-config');

module.exports = {
  preset: 'react-native',
  setupFiles: [],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleFileExtensions: [
    ...defaults.moduleFileExtensions,
    'ts',
    'tsx'
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-community|@testing-library|react-clone-referenced-element)/)'
  ],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    'app/**/*.{ts,tsx}'
  ],
  coverageDirectory: './coverage',
  coverageReporters: ['text', 'lcov'],
  cacheDirectory: '.jest/cache',
  passWithNoTests: true
};
