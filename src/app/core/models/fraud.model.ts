import { RiskLevel } from './claim.model';

export type FraudDecisionStatus =
  | 'PENDING'
  | 'CLEARED'
  | 'CONFIRMED_SUSPICION'
  | 'ESCALATED';

export const FRAUD_DECISION_LABELS: Record<FraudDecisionStatus, string> = {
  PENDING: 'À examiner',
  CLEARED: 'Risque écarté',
  CONFIRMED_SUSPICION: 'Suspicion confirmée',
  ESCALATED: 'Enquête approfondie',
};

export interface FraudRuleTrigger {
  code: string;
  label: string;
  weight: number;
  description: string;
}

export interface FraudAlertHistory {
  timestamp: string;
  actor: string;
  action: string;
  note?: string;
}

export interface FraudAlert {
  id: string;
  claimId: string;
  claimReference: string;
  insuredName: string;
  score: number;
  riskLevel: RiskLevel;
  triggeredRules: FraudRuleTrigger[];
  suspiciousElements: string[];
  status: FraudDecisionStatus;
  managerDecisionNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  history: FraudAlertHistory[];
}
