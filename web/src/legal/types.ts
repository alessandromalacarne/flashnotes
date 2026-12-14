export type LegalBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: readonly string[] }
  | { kind: 'email'; label: string; email: string };

export interface LegalSection {
  heading: string;
  blocks: readonly LegalBlock[];
}

export interface LegalDocument {
  title: string;
  updatedAt: string;
  intro: string;
  sections: readonly LegalSection[];
}

export const PRIVACY_CONTACT_EMAIL = 'flashnotes+devalesoficial@gmail.com';
