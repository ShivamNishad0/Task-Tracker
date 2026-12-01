import React, { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { Route, Routes, useNavigate, Outlet, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './components/Login';
import SignUp from './components/SignUp';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const PendingPage = lazy(() => import('./pages/PendingPage'));
const CompletePage = lazy(() => import('./pages/CompletePage'));
const ExpensesPage = lazy(() => import('./pages/ExpensesPage'));
const ExpenseChartPage = lazy(() => import('./pages/ExpenseChartPage'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const Profile = lazy(() => import('./components/Profile'));

const PageLoader = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
    <div className="h-40 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
  </div>
);

const App = () => {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('currentUser');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('currentUser');
    }
  }, [currentUser]);

  const handleAuthSubmit = useCallback(
    (data) => {
      const user = {
        email: data.email,
        name: data.name || 'User',
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
          data.name || 'User'
        )}&background=7c3aed&color=fff`,
      };
      setCurrentUser(user);
      navigate('/', { replace: true });
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    setCurrentUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  const ProtectedLayout = () => (
    <Layout user={currentUser} onLogout={handleLogout}>
      <Outlet />
    </Layout>
  );

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/login"
          element={
            currentUser ? (
              <Navigate to="/" replace />
            ) : (
              <Login
                onSubmit={handleAuthSubmit}
                onSwitchMode={() => navigate('/signup')}
              />
            )
          }
        />

        <Route
          path="/signup"
          element={
            currentUser ? (
              <Navigate to="/" replace />
            ) : (
              <SignUp onSwitchMode={() => navigate('/login')} />
            )
          }
        />

        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />

        <Route
          element={
            currentUser ? <ProtectedLayout /> : <Navigate to="/login" replace />
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/pending" element={<PendingPage />} />
          <Route path="/complete" element={<CompletePage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/expenses/charts" element={<ExpenseChartPage />} />
          <Route
            path="/profile"
            element={
              <Profile
                user={currentUser}
                setCurrentUser={setCurrentUser}
                onLogout={handleLogout}
              />
            }
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to={currentUser ? '/' : '/login'} replace />}
        />
      </Routes>
    </Suspense>
  );
};

export default App;
