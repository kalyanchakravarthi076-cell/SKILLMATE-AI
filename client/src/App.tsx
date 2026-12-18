import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AmbientBackdrop } from './components/ui/MotionPrimitives';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AchievementsPage } from './pages/AchievementsPage';
import { AuthPage } from './pages/AuthPage';
import { CareerReadinessPage } from './pages/CareerReadinessPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { JobAnalyzerPage } from './pages/JobAnalyzerPage';
import { LandingPage } from './pages/LandingPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ResumeMatcherPage } from './pages/ResumeMatcherPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillGapPage } from './pages/SkillGapPage';
import { SkillMapPage } from './pages/SkillMapPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <WorkspaceProvider>
            <AmbientBackdrop />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<DashboardLayout />}>
                    <Route index element={<OverviewPage />} />
                    <Route path="analyzer" element={<JobAnalyzerPage />} />
                    <Route path="resume" element={<ResumeMatcherPage />} />
                    <Route path="skill-gap" element={<SkillGapPage />} />
                    <Route path="roadmap" element={<RoadmapPage />} />
                    <Route path="skill-map" element={<SkillMapPage />} />
                    <Route path="interview" element={<MockInterviewPage />} />
                    <Route path="projects" element={<ProjectsPage />} />
                    <Route path="readiness" element={<CareerReadinessPage />} />
                    <Route path="assistant" element={<ChatbotPage />} />
                    <Route path="achievements" element={<AchievementsPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </WorkspaceProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

export default App;
