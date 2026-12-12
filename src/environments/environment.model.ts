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
