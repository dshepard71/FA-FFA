import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  hasOfficerPosition,
  hasAnyOfficerPosition,
  isAdvisor,
  isParent,
  isPendingAccount,
} from './data/constants';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import PublicSitePage from './pages/PublicSitePage';
import PendingApprovalPage from './pages/PendingApprovalPage';
import ParentHubPage from './pages/ParentHubPage';
import HomePage from './pages/HomePage';
import POAPage from './pages/POAPage';
import CdeLdePage from './pages/CdeLdePage';
import SaePage from './pages/SaePage';
import HandbookPage from './pages/HandbookPage';
import OfficerApplicationsPage from './pages/OfficerApplicationsPage';
import BanquetPlanningPage from './pages/BanquetPlanningPage';
import BanquetRsvpPage from './pages/BanquetRsvpPage';
import CalendarPage from './pages/CalendarPage';
import ProfilePage from './pages/ProfilePage';
import SignupsPage from './pages/SignupsPage';
import PhotoBoothPage from './pages/PhotoBoothPage';
import LoanClosetPage from './pages/LoanClosetPage';
import ActivityPointsPage from './pages/ActivityPointsPage';
import TestingCenterPage from './pages/TestingCenterPage';
import LeadershipTrainingPage from './pages/LeadershipTrainingPage';
import IdeasBoardPage from './pages/IdeasBoardPage';
import FinancialAidPage from './pages/FinancialAidPage';
import ChapterRosterPage from './pages/ChapterRosterPage';
import CommunicationsPage from './pages/CommunicationsPage';
import LeadershipDesk from './pages/officers/LeadershipDesk';
import SecretaryDesk from './pages/officers/SecretaryDesk';
import TreasurerDesk from './pages/officers/TreasurerDesk';
import ReporterDesk from './pages/officers/ReporterDesk';
import SentinelDesk from './pages/officers/SentinelDesk';
import AdvisorConsole from './pages/AdvisorConsole';

function Guard({ allowed, children }) {
  if (!allowed) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-ffa-blue dark:text-ffa-gold font-semibold">
        Loading Fryeburg Academy FFA Portal...
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <Routes>
        <Route path="/" element={<PublicSitePage />} />
        <Route path="/public" element={<PublicSitePage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/rsvp" element={<BanquetRsvpPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (isPendingAccount(profile)) {
    return (
      <Routes>
        <Route path="/public" element={<PublicSitePage />} />
        <Route path="/rsvp" element={<BanquetRsvpPage />} />
        <Route path="*" element={<PendingApprovalPage />} />
      </Routes>
    );
  }

  if (isParent(profile)) {
    return (
      <Routes>
        <Route path="/public" element={<PublicSitePage />} />
        <Route path="/rsvp" element={<BanquetRsvpPage />} />
        <Route path="*" element={<ParentHubPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/rsvp" element={<BanquetRsvpPage />} />
      <Route path="/public" element={<PublicSitePage />} />
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/poa" element={<POAPage />} />
              <Route path="/cde-lde" element={<CdeLdePage />} />
              <Route path="/sae" element={<SaePage />} />
              <Route path="/photos" element={<PhotoBoothPage />} />
              <Route path="/signups" element={<SignupsPage />} />
              <Route path="/points" element={<ActivityPointsPage />} />
              <Route path="/closet" element={<LoanClosetPage />} />
              <Route path="/tests" element={<TestingCenterPage />} />
              <Route path="/training" element={<LeadershipTrainingPage />} />
              <Route path="/ideas" element={<IdeasBoardPage />} />
              <Route path="/financial-aid" element={<FinancialAidPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/handbook" element={<HandbookPage />} />
              <Route path="/apply-for-office" element={<OfficerApplicationsPage />} />
              <Route path="/banquet" element={<BanquetPlanningPage />} />
              <Route
                path="/roster"
                element={
                  <Guard allowed={hasAnyOfficerPosition(profile, ['president', 'vice_president', 'secretary', 'treasurer', 'reporter', 'sentinel'])}>
                    <ChapterRosterPage />
                  </Guard>
                }
              />
              <Route
                path="/communications"
                element={
                  <Guard allowed={hasAnyOfficerPosition(profile, ['president', 'vice_president', 'secretary', 'treasurer', 'reporter', 'sentinel'])}>
                    <CommunicationsPage />
                  </Guard>
                }
              />

              <Route
                path="/officers/leadership"
                element={
                  <Guard allowed={hasAnyOfficerPosition(profile, ['president', 'vice_president'])}>
                    <LeadershipDesk />
                  </Guard>
                }
              />
              <Route
                path="/officers/secretary"
                element={
                  <Guard allowed={hasAnyOfficerPosition(profile, ['secretary', 'president', 'vice_president'])}>
                    <SecretaryDesk />
                  </Guard>
                }
              />
              <Route
                path="/officers/treasurer"
                element={
                  <Guard allowed={hasOfficerPosition(profile, 'treasurer')}>
                    <TreasurerDesk />
                  </Guard>
                }
              />
              <Route
                path="/officers/reporter"
                element={
                  <Guard allowed={hasOfficerPosition(profile, 'reporter')}>
                    <ReporterDesk />
                  </Guard>
                }
              />
              <Route
                path="/officers/sentinel"
                element={
                  <Guard allowed={hasOfficerPosition(profile, 'sentinel')}>
                    <SentinelDesk />
                  </Guard>
                }
              />

              <Route
                path="/advisor"
                element={
                  <Guard allowed={isAdvisor(profile)}>
                    <AdvisorConsole />
                  </Guard>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
