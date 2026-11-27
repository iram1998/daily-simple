import {Suspense} from 'react';
import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {Toaster} from 'sonner';
import {TOOL_REGISTRY} from './core/registry';
import {useAppStore} from './core/store';
import {AppShell} from './app/layouts/AppShell';
import {DashboardPage} from './app/pages/DashboardPage';
import {DesktopPage} from './app/pages/DesktopPage';
import {CatalogPage} from './app/pages/CatalogPage';
import {PinnedPage} from './app/pages/PinnedPage';
import {SettingsPage} from './app/pages/SettingsPage';
import {ToolErrorBoundary} from './app/components/ToolErrorBoundary';
import {ToolSkeleton} from './app/components/ToolSkeleton';

export default function App() {
  const theme = useAppStore((s) => s.theme);

  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/desktop" element={<DesktopPage />} />
          <Route path="/tools" element={<CatalogPage />} />
          <Route path="/pinned" element={<PinnedPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {TOOL_REGISTRY.map((tool) => {
            const ToolComponent = tool.component;
            return (
              <Route
                key={tool.id}
                path={tool.path}
                element={
                  <ToolErrorBoundary toolId={tool.id}>
                    <Suspense fallback={<ToolSkeleton />}>
                      <ToolComponent />
                    </Suspense>
                  </ToolErrorBoundary>
                }
              />
            );
          })}

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <Toaster
        theme={theme}
        position="bottom-right"
        richColors
        toastOptions={{
          duration: 2000,
        }}
      />
    </BrowserRouter>
  );
}
