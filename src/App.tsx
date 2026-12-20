import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PortalProvider } from "./context/PortalContext";
import { ToastContainer } from "./components/Toast";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Public pages
import { HomePage } from "./pages/public/HomePage";
import { LoginPage } from "./pages/public/LoginPage";
import { RegisterPage } from "./pages/public/RegisterPage";
import { CampaignsPage } from "./pages/public/CampaignsPage";
import { CampaignDetailPage } from "./pages/public/CampaignDetailPage";
import { TransparencyPage } from "./pages/public/TransparencyPage";

// Beneficiary pages
import { BeneficiaryDashboard } from "./pages/beneficiary/BeneficiaryDashboard";
import { NewRequestPage } from "./pages/beneficiary/NewRequestPage";
import { MyRequestsPage } from "./pages/beneficiary/MyRequestsPage";
import { RequestTrackingPage } from "./pages/beneficiary/RequestTrackingPage";

// Donor pages
import { DonorDashboard } from "./pages/donor/DonorDashboard";
import { NewDonationPage } from "./pages/donor/NewDonationPage";
import { MyDonationsPage } from "./pages/donor/MyDonationsPage";
import { NearestCentersPage } from "./pages/donor/NearestCentersPage";

// Volunteer pages
import { VolunteerDashboard } from "./pages/volunteer/VolunteerDashboard";
import { MyTasksPage } from "./pages/volunteer/MyTasksPage";
import { VolunteerMapPage } from "./pages/volunteer/VolunteerMapPage";
import { FieldVisitsPage } from "./pages/volunteer/FieldVisitsPage";
import { NewFieldSurveyPage } from "./pages/volunteer/NewFieldSurveyPage";
import { MySurveysPage } from "./pages/volunteer/MySurveysPage";

// Admin pages
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { ManageRequestsPage } from "./pages/admin/ManageRequestsPage";
import { AllocateResourcesPage } from "./pages/admin/AllocateResourcesPage";
import { ManageInventoryPage } from "./pages/admin/ManageInventoryPage";
import { StockMovementsPage } from "./pages/admin/StockMovementsPage";
import { CollectionCentersPage } from "./pages/admin/CollectionCentersPage";
import { ManageCampaignsPage } from "./pages/admin/ManageCampaignsPage";
import { LiveMapPage } from "./pages/admin/LiveMapPage";
import { ManageDonationsPage } from "./pages/admin/ManageDonationsPage";
import { ManageVolunteersPage } from "./pages/admin/ManageVolunteersPage";
import { ManageUsersPage } from "./pages/admin/ManageUsersPage";
import { DistributionRecordsPage } from "./pages/admin/DistributionRecordsPage";
import { ReportsPage } from "./pages/admin/ReportsPage";
import { FieldSurveyReviewPage } from "./pages/admin/FieldSurveyReviewPage";
import { VillagesDirectoryPage } from "./pages/admin/VillagesDirectoryPage";
import { AssignVisitsPage } from "./pages/admin/AssignVisitsPage";
import { BeneficiaryProfilePage } from "./pages/admin/BeneficiaryProfilePage";

// Shared authenticated pages
import { NotificationsPage } from "./pages/shared/NotificationsPage";
import { ProfilePage } from "./pages/shared/ProfilePage";

export default function App() {
  return (
    <PortalProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="/transparency" element={<TransparencyPage />} />

          {/* Beneficiary Routes */}
          <Route
            path="/beneficiary/dashboard"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <BeneficiaryDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/new-request"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <NewRequestPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/requests"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <MyRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/track"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <RequestTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/track/:requestId"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <RequestTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/notifications"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiary/profile"
            element={
              <ProtectedRoute allowedRoles={["Beneficiary"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Donor Routes */}
          <Route
            path="/donor/dashboard"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <DonorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/donate"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <NewDonationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/centers"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <NearestCentersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/donations"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <MyDonationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/notifications"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/profile"
            element={
              <ProtectedRoute allowedRoles={["Donor"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Volunteer Routes */}
          <Route
            path="/volunteer/dashboard"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <VolunteerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/tasks"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <MyTasksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/map"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <VolunteerMapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/field-visits"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <FieldVisitsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/new-survey"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <NewFieldSurveyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/new-survey/:surveyId"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <NewFieldSurveyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/surveys"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <MySurveysPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/profile"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer/notifications"
            element={
              <ProtectedRoute allowedRoles={["Volunteer"]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Administrator Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/campaigns"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageCampaignsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/map"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <LiveMapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/allocate"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <AllocateResourcesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageInventoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/stock-movements"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <StockMovementsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/centers"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <CollectionCentersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/donations"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageDonationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/volunteers"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageVolunteersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ManageUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/beneficiaries/:beneficiaryId"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <BeneficiaryProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/field-surveys"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <FieldSurveyReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/villages"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <VillagesDirectoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/assign-visits"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <AssignVisitsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/distributions"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <DistributionRecordsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute allowedRoles={["Administrator"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </PortalProvider>
  );
}
