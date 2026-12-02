export type UserRole =
  | 'INSURED'
  | 'THIRD_PARTY'
  | 'MANAGER'
  | 'EXPERT'
  | 'GARAGE'
  | 'ADMIN';

export const ROLE_LABELS: Record<UserRole, string> = {
  INSURED: 'Assuré',
  THIRD_PARTY: 'Tiers impliqué',
  MANAGER: 'Gestionnaire de sinistres',
  EXPERT: 'Expert automobile',
  GARAGE: 'Garagiste agréé',
  ADMIN: 'Administrateur',
};

export const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  INSURED: '/assure/tableau-de-bord',
  THIRD_PARTY: '/tiers/constat-public',
  MANAGER: '/gestionnaire/tableau-de-bord',
  EXPERT: '/expert/tableau-de-bord',
  GARAGE: '/garagiste/ordres',
  ADMIN: '/administration/tableau-de-bord',
};

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone: string;
  departmentOrAgency?: string;
  active: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface UserSession {
  user: UserProfile;
  tokens: AuthTokens;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RolePermissionMatrix {
  role: UserRole;
  label: string;
  description: string;
  permissions: string[];
}
