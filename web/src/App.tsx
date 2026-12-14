import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthProvider';
import { PublicOnly } from './auth/PublicOnly';
import { AppShell } from './components/AppShell';
import { GroupNotesPage } from './pages/GroupNotesPage';
import { GroupsPage } from './pages/GroupsPage';
import { NotePage } from './pages/NotePage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { SignUpPage } from './pages/SignUpPage';
import { TermsPage } from './pages/TermsPage';

function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    const syncDocumentLanguage = () => {
      document.documentElement.lang = i18n.resolvedLanguage ?? 'en';
    };

    syncDocumentLanguage();
    i18n.on('languageChanged', syncDocumentLanguage);
    return () => {
      i18n.off('languageChanged', syncDocumentLanguage);
    };
  }, [i18n]);

  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnly>
              <SignUpPage />
            </PublicOnly>
          }
        />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<NotePage />} />
          <Route path="groups" element={<GroupsPage />} />
          <Route path="group/:group" element={<GroupNotesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
