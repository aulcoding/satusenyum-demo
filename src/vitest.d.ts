// jest-dom's matchers (`toBeDisabled`, `toHaveValue`, …) extend vitest's
// `Assertion` through this module's ambient augmentation. Importing it here,
// inside src/, is what lets `tsc --noEmit` see the extension — vitest.setup.ts
// is outside the app tsconfig's `include`.
import "@testing-library/jest-dom/vitest";
