export type AccidentReportStatus =
  | 'DRAFT'
  | 'WAITING_PARTY_B'
  | 'PARTY_B_COMPLETED'
  | 'SIGNED_BOTH';

export type ImpactZone =
  | 'FRONT'
  | 'FRONT_LEFT'
  | 'FRONT_RIGHT'
  | 'LEFT'
  | 'RIGHT'
  | 'REAR_LEFT'
  | 'REAR_RIGHT'
  | 'REAR'
  | 'ROOF'
  | 'WINDSHIELD';

export const IMPACT_ZONE_LABELS: Record<ImpactZone, string> = {
  FRONT: 'Avant central',
  FRONT_LEFT: 'Avant gauche',
  FRONT_RIGHT: 'Avant droit',
  LEFT: 'Latéral gauche',
  RIGHT: 'Latéral droit',
  REAR_LEFT: 'Arrière gauche',
  REAR_RIGHT: 'Arrière droit',
  REAR: 'Arrière central',
  ROOF: 'Pavillon / Toit',
  WINDSHIELD: 'Pare-brise',
};

export const ACCIDENT_CIRCUMSTANCES: string[] = [
  'En stationnement / à l\'arrêt',
  'Quittait un stationnement / ouvrait une portière',
  'Prenait un stationnement',
  'Sortait d\'un parking, d\'un lieu privé, d\'un chemin de terre',
  'S\'engageait dans un parking, un lieu privé, un chemin de terre',
  'S\'engageait sur une place à sens giratoire',
  'Roulait sur une place à sens giratoire',
  'Heurtait à l\'arrière, en roulant dans le même sens et sur une même file',
  'Roulait dans le même sens et sur une file différente',
  'Changeait de file',
  'Doublait',
  'Virait à droite',
  'Virait à gauche',
  'Reculait',
  'Empiétait sur une voie réservée à la circulation en sens inverse',
  'Venait de droite (dans un carrefour)',
  'N\'avait pas observé un signal de priorité ou un feu rouge',
];

export interface PartyReportSection {
  driverFullName: string;
  licenseNumber: string;
  phone: string;
  email: string;
  vehicleBrandModel: string;
  registrationNumber: string;
  insuranceCompany: string;
  policyNumber: string;
  circumstances: string[];
  impactPoints: ImpactZone[];
  damageDescription: string;
  observations: string;
  photos: { id: string; name: string; previewUrl: string }[];
  signed: boolean;
  signedAt?: string;
  signatureHash?: string;
}

export interface AccidentReport {
  id: string;
  reference: string;
  claimId?: string;
  claimReference?: string;
  accidentDate: string;
  accidentTime: string;
  location: string;
  city: string;
  description: string;
  injuries: boolean;
  materialDamageOtherVehicles: boolean;
  witnesses: string;
  status: AccidentReportStatus;
  partyA: PartyReportSection;
  partyBInvitationToken: string;
  partyBVerificationCode: string;
  partyBInvitationUrl: string;
  partyB: Partial<PartyReportSection> & {
    photos: { id: string; name: string; previewUrl: string }[];
    circumstances: string[];
    impactPoints: ImpactZone[];
    signed: boolean;
  };
  createdAt: string;
  updatedAt: string;
}
