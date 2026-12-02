export interface AppEnvironment {
  production: boolean;
  appName: string;
  apiBaseUrl: string;
  /**
   * Active les données de démonstration locales en l'absence du backend Spring Boot.
   * Passer à `false` pour brancher directement l'application sur l'API REST.
   */
  useMockApi: boolean;
  mockLatencyMs: number;
}

export const environment: AppEnvironment = {
  production: true,
  appName: 'AutoClaim',
  apiBaseUrl: 'https://api.autoclaim.local/api/v1',
  useMockApi: true,
  mockLatencyMs: 250,
};
