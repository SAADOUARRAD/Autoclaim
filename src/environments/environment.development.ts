import { AppEnvironment } from './environment';

export const environment: AppEnvironment = {
  production: false,
  appName: 'AutoClaim',
  apiBaseUrl: 'http://localhost:8080/api/v1',
  useMockApi: true,
  mockLatencyMs: 250,
};
