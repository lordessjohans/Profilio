import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from './components/ThemeContext';
import { useAuthState } from './hooks/useAuthState';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import ProfileView from './pages/ProfileView';
import EmployerDirectory from './pages/EmployerDirectory';
import Navigation from './components/Navigation';

export default function App() {
  const { user, loading } = useAuthState();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-zinc-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <HelmetProvider>
      <ThemeProvider>
        <BrowserRouter>
          <div className="min-h-screen transition-colors duration-300 dark:bg-zinc-950 dark:text-zinc-100">
            <Navigation />
            <main>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route
                  path="/dashboard"
                  element={user ? <Dashboard /> : <Navigate to="/" />}
                />
                <Route path="/p/:publicId" element={<ProfileView />} />
                <Route path="/employers" element={<EmployerDirectory />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}
