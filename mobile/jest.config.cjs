const preset = require("jest-expo/jest-preset");

module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/tests/**/*.test.[jt]s?(x)"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^lucide-react-native$": require.resolve("lucide-react-native"),
  },
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) =>
    pattern.replace("standard-navigation", "standard-navigation|nativewind|test-renderer"),
  ),
};
