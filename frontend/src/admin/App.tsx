import { Routes, Route, Navigate } from 'react-router-dom';
import AdminGuard from './AdminGuard';
import AdminLoginPage from './LoginPage';
import AdminLayout from '../components/Layout/AdminLayout';
import DashboardPage from '../pages/Admin/DashboardPage';
import UsersPage from '../pages/Admin/UsersPage';
import GenerationsPage from '../pages/Admin/GenerationsPage';
import ModelsPage from '../pages/Admin/ModelsPage';
import ApiKeysPage from '../pages/Admin/ApiKeysPage';
import AdminCreditsPage from '../pages/Admin/CreditsPage';
import InviteCodesPage from '../pages/Admin/InviteCodesPage';
import PromptSuggestionsPage from '../pages/Admin/PromptSuggestionsPage';
import WorkflowManagePage from '../pages/Admin/WorkflowManagePage';
import WorkflowPermissionsPage from '../pages/Admin/WorkflowPermissionsPage';
import SystemSettingsPage from '../pages/Admin/SystemSettingsPage';
import GalleryAdminPage from '../pages/Admin/GalleryAdminPage';
import WorkflowEditorPage from '../pages/Admin/WorkflowEditorPage';

function AdminApp() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLoginPage />} />
      <Route element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="generations" element={<GenerationsPage />} />
          <Route path="gallery" element={<GalleryAdminPage />} />
          <Route path="models" element={<ModelsPage />} />
          <Route path="api-keys" element={<ApiKeysPage />} />
          <Route path="workflows" element={<WorkflowManagePage />} />
          <Route path="workflows/create" element={<WorkflowEditorPage />} />
          <Route path="permissions" element={<WorkflowPermissionsPage />} />
          <Route path="credits" element={<AdminCreditsPage />} />
          <Route path="invite-codes" element={<InviteCodesPage />} />
          <Route path="prompt-suggestions" element={<PromptSuggestionsPage />} />
          <Route path="settings" element={<SystemSettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="login" replace />} />
    </Routes>
  );
}

export default AdminApp;
