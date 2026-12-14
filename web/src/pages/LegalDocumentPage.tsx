import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Brand } from '../components/Brand';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { LegalLinks } from '../components/LegalLinks';
import type { LegalBlock, LegalDocument, LegalSection } from '../legal/types';

function LegalBlockView({ block }: { block: LegalBlock }) {
  if (block.kind === 'paragraph') {
    return (
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{block.text}</p>
    );
  }

  if (block.kind === 'list') {
    return (
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }

  return (
    <p className="mt-3 text-sm leading-relaxed text-ink-soft">
      <a
        href={`mailto:${block.email}`}
        className="text-mark-strong underline-offset-4 hover:underline"
      >
        {block.label}
      </a>
    </p>
  );
}

function LegalSectionView({ section }: { section: LegalSection }) {
  return (
    <section className="mt-8 border-t border-line/70 pt-6">
      <h2 className="text-lg font-semibold tracking-tight text-ink">
        {section.heading}
      </h2>
      {section.blocks.map((block, index) => (
        <LegalBlockView key={`${section.heading}-${index}`} block={block} />
      ))}
    </section>
  );
}

export function LegalDocumentPage({ document }: { document: LegalDocument }) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Brand />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 sm:px-8">
        <article className="rounded-xl border border-line bg-surface p-6 shadow-card sm:p-10">
          <p className="text-xs text-ink-faint">
            {t('legal.lastUpdated', { date: document.updatedAt })}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
            {document.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {document.intro}
          </p>

          {document.sections.map((section) => (
            <LegalSectionView key={section.heading} section={section} />
          ))}
        </article>
      </main>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-3 px-5 py-6 text-xs sm:px-8">
          <LegalLinks />
          <Link
            to="/"
            className="ml-auto text-ink-faint underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('legal.backHome')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
