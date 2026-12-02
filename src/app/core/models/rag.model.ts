export interface RagSourceCitation {
  documentId: string;
  documentTitle: string;
  clauseRef: string;
  pageNumber: number;
  excerpt: string;
  relevanceScore: number;
}

export interface RagChatMessage {
  id: string;
  sender: 'USER' | 'ASSISTANT';
  content: string;
  timestamp: string;
  citations?: RagSourceCitation[];
  noRelevantInfo?: boolean;
}

export type IndexingStatus = 'PENDING' | 'INDEXING' | 'INDEXED' | 'FAILED';

export const INDEXING_STATUS_LABELS: Record<IndexingStatus, string> = {
  PENDING: 'En file d\'attente',
  INDEXING: 'Indexation en cours',
  INDEXED: 'Indexé (RAG prêt)',
  FAILED: 'Erreur d\'indexation',
};

export interface ContractPdfDocument {
  id: string;
  title: string;
  policyType: string;
  version: string;
  fileName: string;
  fileSizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
  indexingStatus: IndexingStatus;
  chunkCount: number;
  pageCount: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetRef: string;
  details: string;
  ipAddress: string;
}
