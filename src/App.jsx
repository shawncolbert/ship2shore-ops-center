import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Onboarding from './pages/Onboarding.jsx';
import PublicUpload from './pages/PublicUpload.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Contacts from './pages/Contacts.jsx';
import ContactDetail from './pages/ContactDetail.jsx';
import Pipeline from './pages/Pipeline.jsx';
import Conversations from './pages/Conversations.jsx';
import Appointments from './pages/Appointments.jsx';

export default function App() {
  const { session, org, needsOnboarding, loading } = useAuth();
  const loc = useLocation();

  // Public customer upload link — no auth gate.
  if (loc.pathname.startsWith('/u/')) {
    return (
      <Routes>
        <Route path="/u/:token" element={<PublicUpload />} />
      </Routes>
    );
  }

  if (loading) return <div className="spinner" />;
  if (!session) return <Login />;
  if (needsOnboarding) return <Onboarding />;
  if (!org) return <div className="spinner" />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/:id" element={<ContactDetail />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/conversations" element={<Conversations />} />
        <Route path="/calendar" element={<Appointments />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
