export interface SyncNote {
  id: string;
  content: string;
  groups: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface SyncState {
  revision: number;
  notes: SyncNote[];
}
