export type ExpertiseLineType = 'PART' | 'LABOR' | 'PAINT' | 'OTHER';

export const EXPERTISE_LINE_LABELS: Record<ExpertiseLineType, string> = {
  PART: 'Pièce détachée',
  LABOR: 'Main-d\'œuvre',
  PAINT: 'Peinture / Carrosserie',
  OTHER: 'Frais annexes',
};

export interface ExpertiseLineItem {
  id: string;
  type: ExpertiseLineType;
  designation: string;
  partReference?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ExpertiseReport {
  id: string;
  claimId: string;
  claimReference: string;
  expertId: string;
  expertName: string;
  status: 'ASSIGNED' | 'DRAFT' | 'VALIDATED';
  vehicleConditionNote: string;
  technicalConclusion: string;
  lines: ExpertiseLineItem[];
  totalParts: number;
  totalLabor: number;
  totalAmount: number;
  validatedAt?: string;
  updatedAt: string;
}

export type RepairOrderStatus =
  | 'ASSIGNED'
  | 'PARTS_ORDERED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

export const REPAIR_STATUS_LABELS: Record<RepairOrderStatus, string> = {
  ASSIGNED: 'Ordre affecté',
  PARTS_ORDERED: 'Pièces commandées',
  IN_PROGRESS: 'Travaux en cours',
  COMPLETED: 'Travaux terminés',
};

export interface RepairOrder {
  id: string;
  claimId: string;
  claimReference: string;
  garageId: string;
  garageName: string;
  vehicleLabel: string;
  registrationNumber: string;
  ownerName: string;
  estimatedAmount: number;
  status: RepairOrderStatus;
  scheduledDate: string;
  startedAt?: string;
  completedAt?: string;
  garageNotes?: string;
  expertiseSummary: string;
}
