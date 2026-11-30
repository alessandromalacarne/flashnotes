import { useCallback, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useOptionalAuth } from '../auth/auth-context';
import { Brand } from '../components/Brand';
import { Composer } from '../components/Composer';
import { TryDemoButton } from '../components/TryDemoButton';
import { createNote } from '../local/store';

const primaryLinkClass =
  'inline-flex min-h-12 items-center justify-center rounded-full bg-mark px-7 font-semibold text-mark-contrast transition-[filter] hover:brightness-95';

const ghostLinkClass =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-line px-7 text-ink-soft transition-colors hover:border-ink-faint hover:text-ink';

function LandingHeader() {
  const { t } = useTranslation();

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
      <Brand />
      <nav aria-label={t('nav.account')}>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-ink-soft transition-colors hover:text-ink"
        >
          {t('nav.signIn')}
        </Link>
      </nav>
    </header>
  );
}

function LocalComposer() {
  const { t } = useTranslation();
  const submit = useCallback(async (content: string) => {
    await createNote(content);
  }, []);

  return (
    <section
      id="composer"
      aria-label={t('landing.tryFlashnotes')}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="h-64 sm:h-72">
        <Composer onSubmit={submit} />
      </div>
      <p className="mt-3 text-center text-xs text-ink-faint">
        {t('landing.saveNote')}{' '}
        <Link
          to="/app/groups"
          className="text-mark-strong underline-offset-4 hover:underline"
        >
          {t('landing.browseGroups')}
        </Link>
      </p>
    </section>
  );
}

function Hero({ demoEntry }: { demoEntry?: ReactNode }) {
  const { t } = useTranslation();

  return (
    <section>
      <p className="text-xs font-medium tracking-[0.2em] text-mark-strong uppercase">
        {t('landing.eyebrow')}
      </p>
      <h1 className="mt-5 text-4xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-6xl">
        {t('landing.heroTitle')}
        <span className="mt-2 block text-ink-soft">
          {t('landing.heroSubtitle')}
        </span>
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
        {t('landing.heroBodyStart')}{' '}
        <code className="text-mark-strong">{t('landing.groupMarker')}</code>
        {t('landing.heroBodyEnd')}
      </p>

      <div className="mt-9 flex flex-wrap items-center gap-3">
        <Link to="/signup" className={primaryLinkClass}>
          {t('action.createAccount')}
        </Link>
        <Link to="/login" className={ghostLinkClass}>
          {t('nav.signIn')}
        </Link>
        {demoEntry}
      </div>

      <p className="mt-4 text-sm text-ink-faint">{t('landing.noFolders')}</p>
    </section>
  );
}

function FeatureCard({ title, children }: { title: string; children: string }) {
  return (
    <li className="rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <h3 className="font-medium text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{children}</p>
    </li>
  );
}

function FeatureGrid() {
  const { t } = useTranslation();

  return (
    <ul className="mt-20 grid gap-3 sm:grid-cols-3">
      <FeatureCard title={t('landing.featureOneTitle')}>
        {t('landing.featureOneBody')}
      </FeatureCard>
      <FeatureCard title={t('landing.featureTwoTitle')}>
        {t('landing.featureTwoBody')}
      </FeatureCard>
      <FeatureCard title={t('landing.featureThreeTitle')}>
        {t('landing.featureThreeBody')}
      </FeatureCard>
    </ul>
  );
}

function LandingFooter() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-5 py-6 text-xs text-ink-faint sm:px-8">
        <p>{t('landing.footerCapture')}</p>
        <p className="ml-auto">{t('landing.footerBuilt')}</p>
      </div>
    </footer>
  );
}

export function LandingPage() {
  const auth = useOptionalAuth();
  const navigate = useNavigate();
  const canTryDemo = auth !== null && !auth.loading && auth.user === null;

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(ellipse_at_top,oklch(0.83_0.16_92/0.16),transparent_65%)]"
      />

      <LandingHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-5 pb-20 sm:px-8 sm:pt-8">
        <LocalComposer />

        <section className="mt-20">
          <Hero
            demoEntry={
              canTryDemo ? (
                <TryDemoButton
                  onEntered={() => navigate('/app', { replace: true })}
                />
              ) : null
            }
          />
        </section>

        <FeatureGrid />
      </main>

      <LandingFooter />
    </div>
  );
}
