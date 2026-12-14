import type { LegalBlock, LegalDocument } from './types';

interface LegalLabels {
  updatedLabel: string;
  emailLabel?: string;
}

const ptBrLabels: LegalLabels = { updatedLabel: 'Última atualização' };
const enLabels: LegalLabels = { updatedLabel: 'Last updated' };

function renderBlock(block: LegalBlock, labels: LegalLabels): string {
  if (block.kind === 'paragraph') {
    return block.text;
  }

  if (block.kind === 'list') {
    return block.items.map((item) => `- ${item}`).join('\n');
  }

  const link = `[${block.email}](mailto:${block.email})`;
  return labels.emailLabel ? `**${labels.emailLabel}:** ${link}` : link;
}

function renderDocument(document: LegalDocument, labels: LegalLabels): string {
  const parts = [
    `# ${document.title}`,
    `${labels.updatedLabel}: ${document.updatedAt}`,
    document.intro,
  ];

  for (const section of document.sections) {
    parts.push(`## ${section.heading}`);
    for (const block of section.blocks) {
      parts.push(renderBlock(block, labels));
    }
  }

  return parts.join('\n\n');
}

function renderBilingual(
  ptBr: LegalDocument,
  en: LegalDocument,
  ptBrLabels: LegalLabels,
  enLabels: LegalLabels,
): string {
  const pt = renderDocument(ptBr, ptBrLabels);
  const enText = renderDocument(en, enLabels);
  return `${pt}\n\n---\n\n${enText}\n`;
}

export function renderPrivacyFile(
  ptBr: LegalDocument,
  en: LegalDocument,
): string {
  return renderBilingual(
    ptBr,
    en,
    { ...ptBrLabels, emailLabel: 'E-mail' },
    { ...enLabels, emailLabel: 'Email' },
  );
}

export function renderTermsFile(
  ptBr: LegalDocument,
  en: LegalDocument,
): string {
  return renderBilingual(ptBr, en, ptBrLabels, enLabels);
}
