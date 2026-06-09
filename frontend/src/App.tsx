import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/Layout/MainLayout';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import ImageGeneratePage from './pages/Workspace/ImageGeneratePage';
import VideoGeneratePage from './pages/Workspace/VideoGeneratePage';
import GalleryPage from './pages/Workspace/GalleryPage';
import GalleryHomePage from './pages/GalleryHomePage';
import ProfilePage from './pages/Account/ProfilePage';
import CreditsPage from './pages/Account/CreditsPage';
import MyAppsPage from './pages/Workflow/MyAppsPage';
import WorkshopPage from './pages/Workflow/WorkshopPage';
import RunHistoryPage from './pages/Workflow/RunHistoryPage';
import CreateAppPage from './pages/Workflow/CreateAppPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<MainLayout />}>
        <Route path="/workspace/gallery-showcase" element={<GalleryHomePage />} />
        <Route path="/workspace/image" element={<ImageGeneratePage />} />
        <Route path="/workspace/video" element={<VideoGeneratePage />} />
        <Route path="/workspace/gallery" element={<GalleryPage />} />
        <Route path="/workflow/apps" element={<MyAppsPage />} />
        <Route path="/workflow/workshop/:id" element={<WorkshopPage />} />
        <Route path="/workflow/history" element={<RunHistoryPage />} />
        <Route path="/workflow/create" element={<CreateAppPage />} />
        <Route path="/account" element={<ProfilePage />} />
        <Route path="/account/credits" element={<CreditsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
