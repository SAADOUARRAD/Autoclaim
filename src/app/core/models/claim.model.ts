export type ClaimStatus =
  | 'DECLARED'
  | 'IN_REVIEW'
  | 'EXPERT_ASSIGNED'
  | 'EXPERTISE_COMPLETED'
  | 'REPAIR_IN_PROGRESS'
  | 'APPROVED'
  | 'INDEMNIFIED'
  | 'REJECTED';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  DECLARED: 'Déclaré',
  IN_REVIEW: 'En instruction',
  EXPERT_ASSIGNED: 'Expertise assignée',
  EXPERTISE_COMPLETED: 'Expertise validée',
  REPAIR_IN_PROGRESS: 'Réparation en cours',
  APPROVED: 'Validé',
  INDEMNIFIED: 'Indemnisé',
  REJECTED: 'Rejeté',
};

export interface Vehicle {
  id: string;
  ownerId: string;
  registrationNumber: string;
  brand: string;
  model: string;
  year: number;
  vin: string;
  color: string;
  fuelType: 'Essence' | 'Diesel' | 'Hybride' | 'Électrique';
}

export interface ContractGuarantee {
  code: string;
  label: string;
  covered: boolean;
  ceilingLabel: string;
  deductibleLabel: string;
}

export interface InsuranceContract {
  id: string;
  policyNumber: string;
  holderId: string;
  vehicleId: string;
  formula: 'Tiers Simple' | 'Tiers Étendu' | 'Tous Risques Premium';
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
  startDate: string;
  endDate: string;
  annualPremium: number;
  deductibleAmount: number;
  maxCoverageAmount: number;
  guarantees: ContractGuarantee[];
}

export interface ClaimDocument {
  id: string;
  name: string;
  category: 'PHOTO' | 'CONSTAT' | 'CONTRAT' | 'EXPERTISE' | 'FACTURE';
  uploadedAt: string;
  sizeLabel: string;
  previewUrl?: string;
}

export interface ClaimTimelineEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  title: string;
  description: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface Claim {
  id: string;
  reference: string;
  insuredId: string;
  insuredName: string;
  insuredEmail: string;
  insuredPhone: string;
  vehicleId: string;
  vehicleLabel: string;
  registrationNumber: string;
  contractId: string;
  policyNumber: string;
  accidentDate: string;
  accidentLocation: string;
  accidentType: string;
  description: string;
  status: ClaimStatus;
  riskScore: number;
  riskLevel: RiskLevel;
  proposedLiabilityInsured: number;
  proposedLiabilityThirdParty: number;
  liabilityJustification: string;
  estimatedAmount: number;
  approvedIndemnityAmount?: number;
  decisionNote?: string;
  assignedManagerName?: string;
  assignedExpertId?: string;
  assignedExpertName?: string;
  assignedGarageId?: string;
  assignedGarageName?: string;
  accidentReportId?: string;
  documents: ClaimDocument[];
  timeline: ClaimTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateClaimPayload {
  vehicleId: string;
  contractId: string;
  accidentDate: string;
  accidentLocation: string;
  accidentType: string;
  description: string;
  accidentReportId?: string;
}
