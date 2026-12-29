import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@lib/query-client';
import { Suspense, lazy } from 'react';
import ErrorBoundary from '@components/ErrorBoundary';
import { Toaster } from '@shared/components/ui/Toast';

// Lazy load pages for code splitting
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'));
const EmailChangeConfirmPage = lazy(() => import('./pages/auth/EmailChangeConfirmPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const GoogleCallbackPage = lazy(() => import('./pages/auth/GoogleCallbackPage'));
const SuspendedPage = lazy(() => import('./pages/auth/SuspendedPage'));
const EagletOnboardingPage = lazy(() => import('./pages/eaglet/EagletOnboardingPage'));
const MentorApplicationPage = lazy(() => import('./pages/eaglet/MentorApplicationPage'));

// Role-specific Dashboard Pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const EagleDashboardPage = lazy(() => import('./pages/eagle/EagleDashboardPage'));
const EagletDashboardPage = lazy(() => import('./pages/eaglet/EagletDashboardPage'));

// Nest Pages
const NestCommunityHubPage = lazy(() => import('./pages/nest/NestCommunityHubPage'));
const NestSettingsPage = lazy(() => import('./pages/nest/NestSettingsPage'));
const GradingCenterPage = lazy(() => import('./pages/eagle/GradingCenterPage'));
const MyEagletsPage = lazy(() => import('./pages/eagle/MyEagletsPage'));
const EagleNestPage = lazy(() => import('./pages/nest/EagleNestPage'));
const EagletNestPage = lazy(() => import('./pages/nest/EagletNestPage'));
const MentorPublicProfilePage = lazy(() => import('./pages/nest/MentorPublicProfilePage'));
const MyRequestsPage = lazy(() => import('./pages/nest/MyRequestsPage'));
const NestJoinDetailPage = lazy(() => import('./pages/nest/NestJoinDetailPage'));
const MentorshipRequestsPage = lazy(() => import('./pages/nest/MentorshipRequestsPage'));
const ProgramEditorPage = lazy(() => import('./pages/eagle/ProgramEditorPage'));
const EnrollmentQueuePage = lazy(() => import('./pages/eagle/EnrollmentQueuePage'));

// Content Pages
const LearningPage = lazy(() => import('./pages/content/LearningPage'));
const MentorCoursesPage = lazy(() => import('./pages/content/MentorCoursesPage'));
const ContentViewerPage = lazy(() => import('./pages/content/ContentViewerPage'));
const AssignmentDetailPage = lazy(() => import('./pages/content/AssignmentDetailPage'));
const CourseEditorPage = lazy(() => import('./pages/content/CourseEditorPage'));
const ResourceCenterPage = lazy(() => import('./pages/content/ResourceCenterPage'));
const ModuleQuizPage = lazy(() => import('./modules/content/components/ModuleQuizPage'));
const HomePage = lazy(() => import('./pages/home/HomePage'));
const AboutPage = lazy(() => import('./pages/about/AboutPage'));

// Points & Leaderboard Pages
const PointsLeaderboardPage = lazy(() => import('./pages/points/PointsLeaderboardPage'));

// Badges Page
const BadgesPage = lazy(() => import('./pages/badges/BadgesPage'));

// Notifications Page
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'));

// Chat Page
const ChatPage = lazy(() => import('./pages/chat/ChatPage'));

// Store Pages
const StorePage = lazy(() => import('./pages/store/StorePage'));
const ProductDetailPage = lazy(() => import('./pages/store/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/store/CartPage'));
const OrderConfirmationPage = lazy(() => import('./pages/store/OrderConfirmationPage'));
const OrdersPage = lazy(() => import('./pages/store/OrdersPage'));
const AdminStorePage = lazy(() => import('./pages/admin/AdminStorePage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));

// Profile Pages (NEW)
const MentorProfilePage = lazy(() => import('./pages/profile/MentorKycPage'));
const MenteeProfilePage = lazy(() => import('./pages/profile/MenteeKycPage'));
const PendingApprovalPage = lazy(() => import('./pages/profile/PendingApprovalPage'));

// Admin Pages
const AdminKYCPortalPage = lazy(() => import('./pages/admin/AdminKYCPortalPage'));
const AdminKYCDetailPage = lazy(() => import('./pages/admin/AdminKYCDetailPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminTeamPage = lazy(() => import('./pages/admin/AdminTeamPage'));
const AdminRoleRequestsPage = lazy(() => import('./pages/admin/AdminRoleRequestsPage'));
const AdminMentorApplicationsPage = lazy(() => import('./pages/admin/AdminMentorApplicationsPage'));
const AdminNestsPage = lazy(() => import('./pages/admin/AdminNestsPage'));
const AdminNestDetailPage = lazy(() => import('./pages/admin/AdminNestDetailPage'));
const AdminInviteAcceptPage = lazy(() => import('./pages/auth/AdminInviteAcceptPage'));

// Shared Pages
const ComingSoonPage = lazy(() => import('./pages/shared/ComingSoonPage'));
const NotFoundPage = lazy(() => import('./pages/shared/NotFoundPage'));
const FaqPage = lazy(() => import('./pages/shared/FaqPage'));
// Design-exploration page: dev builds only. Vite replaces import.meta.env.DEV
// with `false` in production, so the import (and its mock data/CSS) is
// dead-code-eliminated from the shipped bundle.
const MobilePrototypePage = import.meta.env.DEV
  ? lazy(() => import('./pages/prototype/MobilePrototypePage'))
  : null;

// Legal Pages (Phase 21)
const TermsPage = lazy(() => import('./pages/legal/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage'));
const CodeOfConductPage = lazy(() => import('./pages/legal/CodeOfConductPage'));
const MentorCodeOfConductPage = lazy(() => import('./pages/legal/MentorCodeOfConductPage'));

// Donation Pages
const DonationsPage = lazy(() => import('./pages/donations/DonationsPage'));
const MyDonationsPage = lazy(() => import('./pages/donations/MyDonationsPage'));
const AdminDonationsPage = lazy(() => import('./pages/donations/AdminDonationsPage'));

// Settings Pages (Phase 11)
const SettingsLayout = lazy(() => import('./pages/settings/SettingsLayout'));
const SettingsHomePage = lazy(() => import('./pages/settings/SettingsHomePage'));
const AccountSection = lazy(() => import('./pages/settings/sections/AccountSection'));
const ProfileSection = lazy(() => import('./pages/settings/sections/ProfileSection'));
const NotificationsSection = lazy(() => import('./pages/settings/sections/NotificationsSection'));
const PrivacySection = lazy(() => import('./pages/settings/sections/PrivacySection'));
const AdminPointsConfigSection = lazy(() => import('./pages/settings/sections/AdminPointsConfigSection'));

// Auth Guards
import AuthGuard from './shared/components/guards/AuthGuard';
import RoleGuard from './shared/components/guards/RoleGuard';
import GuestGuard from './shared/components/guards/GuestGuard';
import AdminGuard from './shared/components/guards/AdminGuard';
import SuperAdminRoute from './shared/components/guards/SuperAdminRoute';
import { FeatureLockGuard } from './shared/components/guards/FeatureLockGuard';

// Session Management
import InactivityManager from './shared/components/InactivityManager';
import CookieConsentBanner from './shared/components/legal/CookieConsentBanner';
import useUrlModeSync from './shared/hooks/useUrlModeSync';
import useFirstAdminSessionReveal from './shared/hooks/useFirstAdminSessionReveal';

// Auth Store
import { useAuthStore } from '@store';

// Profile Redirect Component - redirects to appropriate profile page based on role
const ProfileRedirect = () => {
  const { user } = useAuthStore();

  if (user?.role === 'eagle') {
    return <Navigate to="/mentor-profile" replace />;
  }
  if (user?.role === 'eaglet') {
    return <Navigate to="/mentee-profile" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

// Dashboard Redirect Component - redirects to role-specific dashboard
const DashboardRedirect = () => {
  const { user } = useAuthStore();

  if (user?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (user?.role === 'eagle') {
    return <Navigate to="/eagle/dashboard" replace />;
  }
  if (user?.role === 'eaglet') {
    return <Navigate to="/eaglet/dashboard" replace />;
  }
  return <Navigate to="/login" replace />;
};

// Loading component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-text-secondary">Loading...</p>
    </div>
  </div>
);


// Mounted inside BrowserRouter so useLocation works. Wraps the global
// hooks the role-switcher needs (plan 18-03).
function GlobalSideEffects({ children }) {
  useUrlModeSync();
  useFirstAdminSessionReveal();
  return children;
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Toaster />
          <CookieConsentBanner />
          <InactivityManager>
          <GlobalSideEffects>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* ============================================================= */}
                {/* PUBLIC ROUTES (Guest Only) */}
                {/* ============================================================= */}
                <Route element={<GuestGuard />}>
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>

                {/* Public routes (accessible to all) */}
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/code-of-conduct" element={<CodeOfConductPage />} />
                <Route path="/faq" element={<FaqPage />} />
                {MobilePrototypePage && (
                  <Route path="/mobile-prototype" element={<MobilePrototypePage />} />
                )}
                <Route path="/mentor-code-of-conduct" element={<MentorCodeOfConductPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                {/* Suspended-account notice. Public: the API client clears the
                    session before redirecting here, so it must not need auth. */}
                <Route path="/suspended" element={<SuspendedPage />} />
                <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
                <Route path="/auth/email-change/confirm/:token" element={<EmailChangeConfirmPage />} />
                <Route path="/admin-role/accept/:token" element={<AdminInviteAcceptPage />} />

                {/* Public Donations — accessible without login */}
                <Route path="/donations" element={<DonationsPage />} />

                {/* Public Store — accessible without login, no auth required */}
                <Route path="/store" element={<StorePage />} />
                <Route path="/store/cart" element={<CartPage />} />
                <Route path="/store/orders" element={<OrdersPage />} />
                <Route path="/store/orders/:id" element={<OrderConfirmationPage />} />
                <Route path="/store/:slug" element={<ProductDetailPage />} />

                {/* ============================================================= */}
                {/* PROTECTED ROUTES (Authenticated) */}
                {/* ============================================================= */}
                <Route element={<AuthGuard />}>
                  {/* Eagle (Mentor) Only Routes */}
                  <Route element={<RoleGuard allowedRoles={['eagle']} />}>
                    {/* Redirect legacy KYC routes to new profile page */}
                    <Route path="/kyc" element={<Navigate to="/mentor-profile" replace />} />
                    <Route path="/kyc/pending" element={<Navigate to="/pending-approval" replace />} />
                    <Route path="/mentor-profile" element={<MentorProfilePage />} />
                    {/* Eagle Dashboard */}
                    <Route path="/eagle/dashboard" element={<EagleDashboardPage />} />
                    {/* Eagle Nests Routes */}
                    <Route path="/eagle/nests" element={<EagleNestPage />} />
                    <Route path="/eagle/grading" element={<GradingCenterPage />} />
                    <Route path="/eagle/nests/:nestId" element={<NestCommunityHubPage />} />
                    <Route path="/eagle/nests/:nestId/settings" element={<NestSettingsPage />} />
                    <Route path="/eagle/nests/:nestId/requests" element={<MentorshipRequestsPage />} />
                    <Route path="/eagle/nests/:nestId/program" element={<ProgramEditorPage />} />
                    <Route path="/eagle/nests/:nestId/enrollments" element={<EnrollmentQueuePage />} />
                    <Route path="/eagle/content" element={<MentorCoursesPage />} />
                    <Route path="/eagle/content/upload" element={<CourseEditorPage />} />
                    <Route path="/eagle/content/:moduleId/edit" element={<CourseEditorPage />} />
                    <Route path="/eagle/content/:moduleId" element={<ContentViewerPage />} />
                    <Route path="/eagle/leaderboard" element={<PointsLeaderboardPage />} />
                    <Route path="/eagle/eaglets" element={<MyEagletsPage />} />
                    <Route path="/eagle/messages" element={<ChatPage />} />
                    <Route path="/eagle/resources" element={<ResourceCenterPage />} />
                    <Route path="/eagle/settings" element={<Navigate to="/settings" replace />} />
                  </Route>

                  {/* Eaglet (Mentee) Only Routes */}
                  <Route element={<RoleGuard allowedRoles={['eaglet']} />}>
                    <Route path="/onboarding" element={<EagletOnboardingPage />} />
                    <Route path="/mentee-profile" element={<MenteeProfilePage />} />
                    {/* Eaglet Dashboard */}
                    <Route path="/eaglet/dashboard" element={<EagletDashboardPage />} />
                    {/* Eaglet Nests Routes */}
                    <Route path="/eaglet/nest" element={<EagletNestPage />} />
                    <Route path="/eaglet/nest/:nestId" element={<NestCommunityHubPage />} />
                    <Route path="/eaglet/mentor/:nestId" element={<MentorPublicProfilePage />} />
                    <Route path="/eaglet/mentor/:nestId/join" element={<NestJoinDetailPage />} />
                    <Route path="/eaglet/my-requests" element={<MyRequestsPage />} />
                    <Route path="/eaglet/assignments" element={<FeatureLockGuard featureKey="assignments"><LearningPage /></FeatureLockGuard>} />
                    {/* standalone/:itemId must come before :moduleId/:itemId so the literal "standalone" wins */}
                    <Route path="/eaglet/assignments/standalone/:itemId" element={<FeatureLockGuard featureKey="assignments"><AssignmentDetailPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/assignments/:moduleId" element={<FeatureLockGuard featureKey="assignments"><ContentViewerPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/assignments/:moduleId/:itemId" element={<FeatureLockGuard featureKey="assignments"><AssignmentDetailPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/modules/:moduleId/quiz" element={<FeatureLockGuard featureKey="assignments"><ModuleQuizPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/leaderboard" element={<FeatureLockGuard featureKey="leaderboard"><PointsLeaderboardPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/badges" element={<BadgesPage />} />
                    <Route path="/eaglet/mentor-application" element={<MentorApplicationPage />} />
                    <Route path="/eaglet/messages" element={<FeatureLockGuard featureKey="messages"><ChatPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/resources" element={<FeatureLockGuard featureKey="resources"><ResourceCenterPage /></FeatureLockGuard>} />
                    <Route path="/eaglet/settings" element={<Navigate to="/settings" replace />} />
                  </Route>


                  {/* Donations — authenticated history */}
                  <Route path="/donations/my-donations" element={<MyDonationsPage />} />

                  {/* Notifications - accessible to all authenticated roles */}
                  <Route path="/notifications" element={<NotificationsPage />} />

                  {/* Profile Routes - accessible to both Eagles and Eaglets */}
                  <Route path="/complete-profile" element={<ProfileRedirect />} />
                  <Route path="/pending-approval" element={<PendingApprovalPage />} />

                  {/* Dashboard redirect - directs to role-specific dashboard */}
                  <Route path="/dashboard" element={<DashboardRedirect />} />

                  {/* Settings Hub (Phase 11) - role-aware via SettingsLayout */}
                  <Route path="/settings" element={<SettingsLayout />}>
                    <Route index element={<SettingsHomePage />} />
                    <Route path="account" element={<AccountSection />} />
                    <Route path="profile" element={<ProfileSection />} />
                    <Route path="notifications" element={<NotificationsSection />} />
                    <Route path="privacy" element={<PrivacySection />} />
                    <Route element={<AdminGuard />}>
                      <Route path="admin/points" element={<AdminPointsConfigSection />} />
                    </Route>
                  </Route>

                  {/* Admin Only Routes */}
                  <Route element={<AdminGuard />}>
                    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                    <Route path="/admin/kyc" element={<AdminKYCPortalPage />} />
                    <Route path="/admin/kyc/:kycId" element={<AdminKYCDetailPage />} />
                    {/* Admin Coming Soon Pages */}
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                    <Route path="/admin/team" element={<AdminTeamPage />} />
                    {/* Admin-lifecycle actions (approve/reject requests) — superadmin only. */}
                    <Route path="/admin/team/requests" element={<SuperAdminRoute><AdminRoleRequestsPage /></SuperAdminRoute>} />
                    <Route path="/admin/mentor-applications" element={<AdminMentorApplicationsPage />} />
                    {/* Superadmin-only surfaces (backend enforces via IsSuperAdmin). */}
                    <Route path="/admin/nests" element={<SuperAdminRoute><AdminNestsPage /></SuperAdminRoute>} />
                    <Route path="/admin/nests/:nestId" element={<SuperAdminRoute><AdminNestDetailPage /></SuperAdminRoute>} />
                    {/* Admin messaging — all admins (not superadmin-only). Reuses ChatPage. */}
                    <Route path="/admin/messages" element={<ChatPage />} />
                    <Route path="/admin/content" element={<MentorCoursesPage />} />
                    <Route path="/admin/content/upload" element={<CourseEditorPage />} />
                    <Route path="/admin/content/:moduleId" element={<ContentViewerPage />} />
                    <Route path="/admin/content/:moduleId/edit" element={<CourseEditorPage />} />
                    <Route path="/admin/store" element={<AdminStorePage />} />
                    <Route path="/admin/store/orders" element={<SuperAdminRoute><AdminOrdersPage /></SuperAdminRoute>} />
                    <Route path="/admin/donations" element={<SuperAdminRoute><AdminDonationsPage /></SuperAdminRoute>} />
                    <Route path="/admin/settings" element={<Navigate to="/settings" replace />} />
                  </Route>
                </Route>

                {/* ============================================================= */}
                {/* DEFAULT ROUTES */}
                {/* ============================================================= */}
                {/* Home/Landing */}
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />

                {/* 404 - Catch all. Renders a real NotFoundPage instead of
                    redirecting to /login (soft-404 anti-pattern). */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </GlobalSideEffects>
          </InactivityManager>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
