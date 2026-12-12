import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  appName: 'AutoClaim',
  apiBaseUrl: 'https://api.autoclaim.local/api/v1',
  useMockApi: true,
  mockLatencyMs: 250,
};
