import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router';
import '@chrisbridewell/agent-connect/styles.css';
import './styles.css';
import { AuthProvider } from './auth/AuthProvider.js';
import { Header } from './components/Header.js';
import { RequireMember } from './components/RequireMember.js';
import { onNotificationTap } from './push.js';
import { BookPage } from './routes/BookPage.js';
import { BooksPage } from './routes/BooksPage.js';
import { ConnectPage } from './routes/ConnectPage.js';
import { FamilyPage } from './routes/FamilyPage.js';
import { HomePage } from './routes/HomePage.js';
import { InvitePage } from './routes/InvitePage.js';
import { JoinPage } from './routes/JoinPage.js';
import { RecipeEditPage } from './routes/RecipeEditPage.js';
import { RecipePage } from './routes/RecipePage.js';
import { SettingsPage } from './routes/SettingsPage.js';
import { SignInPage } from './routes/SignInPage.js';
import { UnsubscribePage } from './routes/UnsubscribePage.js';
import { DialogProvider } from './dialog/DialogProvider.js';

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

function NotificationTaps() {
  const navigate = useNavigate();
  useEffect(() => onNotificationTap((path) => void navigate(path)), [navigate]);
  return null;
}

const member = (page: React.ReactNode, admin = false) => <RequireMember admin={admin}>{page}</RequireMember>;

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <DialogProvider>
          <NotificationTaps />
          <Header />
          <Routes>
            <Route path="/" element={member(<HomePage />)} />
            <Route path="/i/:token" element={<InvitePage />} />
            <Route path="/join/:token" element={<JoinPage />} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/unsubscribe" element={<UnsubscribePage />} />
            <Route path="/recipes/new" element={member(<RecipeEditPage />)} />
            <Route path="/recipes/:id" element={member(<RecipePage />)} />
            <Route path="/recipes/:id/edit" element={member(<RecipeEditPage />)} />
            <Route path="/books" element={member(<BooksPage />)} />
            <Route path="/books/:id" element={member(<BookPage />)} />
            <Route path="/settings" element={member(<SettingsPage />)} />
            <Route path="/family" element={member(<FamilyPage />)} />
            <Route path="/connect" element={member(<ConnectPage />)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </DialogProvider>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
);
