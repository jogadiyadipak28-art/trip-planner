import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/common/AppShell';
import { PlannerPage } from '@/routes/PlannerPage';
import { PrintPage } from '@/routes/PrintPage';
import { SharePage } from '@/routes/SharePage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        {/* Print and Share are standalone — no AppShell chrome */}
        <Route path="print" element={<PrintPage />} />
        <Route path="share/:payload" element={<SharePage />} />
        <Route path="share" element={<SharePage />} />

        {/* Everything else gets the AppShell */}
        <Route element={<AppShell />}>
          <Route index element={<PlannerPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
