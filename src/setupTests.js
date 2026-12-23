// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// CRA 5.0.1's Babel/CommonJS Jest transform does not parse `import.meta.url`
// inside aiWorkerClient.js; default tests use synchronous fallback (returns null)
// and individual tests can override createAiWorker with mockImplementation.
jest.mock('./utils/aiWorkerClient', () => ({
  createAiWorker: jest.fn(() => null),
}));
