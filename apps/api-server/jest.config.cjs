module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/tests/**/*.test.ts"],
  clearMocks: true,
  restoreMocks: true,
  coverageDirectory: "<rootDir>/coverage",
  collectCoverageFrom: [
    "src/modules/**/*.ts",
    "!src/modules/**/entities/**/*.ts",
    "!src/modules/**/dto/**/*.ts",
    "!src/modules/**/tests/**/*.ts"
  ]
};
