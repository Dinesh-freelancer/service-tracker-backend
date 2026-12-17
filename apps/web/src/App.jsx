import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layout/DashboardLayout';
import './App.css';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const JobsList = lazy(() => import('./pages/jobs/JobsList'));
const CreateJob = lazy(() => import('./pages/jobs/CreateJob'));
const JobDetails = lazy(() => import('./pages/jobs/JobDetails'));
const TodoList = lazy(() => import('./pages/todo/TodoList'));
const FreeOfCostClaims = lazy(() => import('./pages/foc/FreeOfCostClaims'));
const IncidentLogs = lazy(() => import('./pages/admin/IncidentLogs'));
const UserManagement = lazy(() => import('./pages/settings/UserManagement'));
const Workers = lazy(() => import('./pages/admin/Workers'));
const Customers = lazy(() => import('./pages/admin/Customers'));
const Inventory = lazy(() => import('./pages/admin/Inventory'));
const Settings = lazy(() => import('./pages/settings/Settings'));
const GlobalSettings = lazy(() => import('./pages/settings/GlobalSettings'));
const MyJobs = lazy(() => import('./pages/customer/MyJobs'));
const MyDocuments = lazy(() => import('./pages/customer/MyDocuments'));
const Profile = lazy(() => import('./pages/customer/Profile'));
const WorkLogs = lazy(() => import('./pages/worker/WorkLogs'));
const Reports = lazy(() => import('./pages/reports/Reports'));
const Purchases = lazy(() => import('./pages/admin/Purchases'));
const CreatePurchase = lazy(() => import('./pages/admin/CreatePurchase'));
const Attendance = lazy(() => import('./pages/admin/Attendance'));
const SalesItems = lazy(() => import('./pages/admin/SalesItems'));
const Enquiries = lazy(() => import('./pages/admin/Enquiries'));
const SparesSearch = lazy(() => import('./pages/admin/SparesSearch'));
const CatalogList = lazy(() => import('./pages/catalog/CatalogList'));
const ModelDetail = lazy(() => import('./pages/catalog/ModelDetail'));
const VariantDetail = lazy(() => import('./pages/catalog/VariantDetail'));
const PartRoles = lazy(() => import('./pages/catalog/PartRoles'));
const CatalogImport = lazy(() => import('./pages/catalog/CatalogImport'));
const PerformanceCompare = lazy(() => import('./pages/catalog/PerformanceCompare'));
const Buy = lazy(() => import('./pages/public/Buy'));
const BuyDetails = lazy(() => import('./pages/public/BuyDetails'));

const PageLoader = () => (
  <div className="min-h-[40vh] flex items-center justify-center">
    <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
);

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/buy" element={<Buy />} />
        <Route path="/buy/:itemId" element={<BuyDetails />} />

        {/* Dashboard Routes wrapped in Layout */}
        <Route path="/dashboard" element={
            <ProtectedRoute>
                <DashboardLayout />
            </ProtectedRoute>
        }>
            <Route index element={<Dashboard />} />

            {/* Placeholder Routes for Sidebar Links */}
            <Route path="jobs" element={<JobsList />} />
            <Route path="jobs/new" element={<CreateJob />} />
            <Route path="jobs/:jobNumber" element={<JobDetails />} />
            <Route path="todos" element={<ProtectedRoute allowedRoles={['Admin', 'Owner']}><TodoList /></ProtectedRoute>} />
            <Route path="foc-claims" element={<ProtectedRoute allowedRoles={['Admin', 'Owner']}><FreeOfCostClaims /></ProtectedRoute>} />
            <Route path="incident-logs" element={<ProtectedRoute allowedRoles={['Admin', 'Owner']}><IncidentLogs /></ProtectedRoute>} />
            <Route path="users" element={<UserManagement />} />
            <Route path="workers" element={<Workers />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="spares" element={<SparesSearch />} />

            <Route path="catalog" element={<CatalogList />} />
            <Route path="catalog/models/:id" element={<ModelDetail />} />
            <Route path="catalog/variants/:id" element={<VariantDetail />} />
            <Route path="catalog/roles" element={<PartRoles />} />
            <Route path="catalog/import" element={<CatalogImport />} />
            <Route path="catalog/compare" element={<PerformanceCompare />} />

            <Route path="customers" element={<Customers />} />
            <Route path="enquiries" element={<Enquiries />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="sales-items" element={<SalesItems />} />
            <Route path="purchases" element={<Purchases />} />
            <Route path="purchases/create" element={<CreatePurchase />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="settings/global" element={<GlobalSettings />} />
            <Route path="work-logs" element={<WorkLogs />} />
            <Route path="my-jobs" element={<MyJobs />} />
            <Route path="documents" element={<MyDocuments />} />
            <Route path="profile" element={<Profile />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
