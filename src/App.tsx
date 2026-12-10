/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  type Memorial,
  type SiteSettings,
  DEFAULT_SITE_SETTINGS,
} from './types/memorial';
import {
  subscribeToMemorials,
  subscribeToSiteSettings,
} from './services/memorialService';
import { HomePage } from './pages/HomePage';
import { MemorialDetailPage } from './pages/MemorialDetailPage';
import { AdminPortalPage } from './pages/AdminPortalPage';

export default function App() {
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubMemorials = subscribeToMemorials((data) => {
      setMemorials(data);
      setIsLoading(false);
    });
    const unsubSettings = subscribeToSiteSettings((newSettings) => {
      setSettings(newSettings);
    });

    return () => {
      unsubMemorials();
      unsubSettings();
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              memorials={memorials}
              settings={settings}
              isLoading={isLoading}
            />
          }
        />
        <Route
          path="/memorial/:slug"
          element={
            <MemorialDetailPage
              memorials={memorials}
              settings={settings}
              isLoading={isLoading}
            />
          }
        />
        <Route
          path="/admin-portal"
          element={
            <AdminPortalPage
              memorials={memorials}
              settings={settings}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
