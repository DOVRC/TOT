import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { OverviewPage } from '../pages/OverviewPage';
import { MasterStudioPage } from '../pages/MasterStudioPage';
import { LibraryPage } from '../pages/LibraryPage';
import { CommunityLibraryPage } from '../pages/CommunityLibraryPage';
import { ApprenticePage } from '../pages/ApprenticePage';
import { DiagnosticsPage } from '../pages/DiagnosticsPage';
import { SettingsPage } from '../pages/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="master-studio" element={<MasterStudioPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="community" element={<CommunityLibraryPage />} />
          <Route path="apprentice" element={<ApprenticePage />} />
          <Route path="diagnostics" element={<DiagnosticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
