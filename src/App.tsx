import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Doctors from './pages/Doctors';
import Medicines from './pages/Medicines';
import AddOrder from './pages/AddOrder';
import DailyEntry from './pages/DailyEntry';
import Reports from './pages/Reports';
import DoctorDetails from './pages/DoctorDetails';
import { supabase } from './lib/supabase';
import type { Page, NavParams } from './lib/types';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [pageParams, setPageParams] = useState<NavParams>({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      (() => {
        setSession(s);
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  function navigate(page: Page, params: NavParams = {}) {
    setCurrentPage(page);
    setPageParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setCurrentPage('dashboard');
    setPageParams({});
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Login onLogin={() => {}} />;
  }

  const displayName = (session.user.user_metadata?.display_name as string) ?? session.user.email ?? 'User';
  const userId = session.user.id;

  function renderPage() {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={navigate} userId={userId} />;
      case 'doctors':
        return <Doctors onNavigate={navigate} userId={userId} />;
      case 'medicines':
        return <Medicines userId={userId} />;
      case 'add-order':
        return <AddOrder onNavigate={navigate} prefillDoctorId={pageParams.doctorId} userId={userId} />;
      case 'daily-entry':
        return <DailyEntry onNavigate={navigate} userId={userId} />;
      case 'reports':
        return <Reports onNavigate={navigate} userId={userId} />;
      case 'doctor-details':
        return pageParams.doctorId
          ? <DoctorDetails doctorId={pageParams.doctorId} onNavigate={navigate} userId={userId} />
          : <Doctors onNavigate={navigate} userId={userId} />;
      default:
        return <Dashboard onNavigate={navigate} userId={userId} />;
    }
  }

  return (
    <Layout
      currentPage={currentPage}
      onNavigate={page => navigate(page)}
      displayName={displayName}
      onLogout={handleLogout}
    >
      {renderPage()}
    </Layout>
  );
}
