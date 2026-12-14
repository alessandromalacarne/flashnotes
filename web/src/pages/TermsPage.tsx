import { useTranslation } from 'react-i18next';
import { termsEn } from '../legal/terms.en';
import { termsPtBr } from '../legal/terms.pt-br';
import { LegalDocumentPage } from './LegalDocumentPage';

export function TermsPage() {
  const { i18n } = useTranslation();
  const document = i18n.resolvedLanguage === 'pt-BR' ? termsPtBr : termsEn;

  return <LegalDocumentPage document={document} />;
}
