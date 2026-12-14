import { useTranslation } from 'react-i18next';
import { privacyEn } from '../legal/privacy.en';
import { privacyPtBr } from '../legal/privacy.pt-br';
import { LegalDocumentPage } from './LegalDocumentPage';

export function PrivacyPage() {
  const { i18n } = useTranslation();
  const document = i18n.resolvedLanguage === 'pt-BR' ? privacyPtBr : privacyEn;

  return <LegalDocumentPage document={document} />;
}
