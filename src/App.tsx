import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { MotionProvider } from './motion/MotionProvider';
import { Layout } from './components/layout/Layout';
import HomePage from './pages/HomePage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import AIFuturePage from './pages/AIFuturePage';
import IdentityPage from './pages/IdentityPage';
import SecurityPolicyPage from './pages/SecurityPolicyPage';
import ContactPage from './pages/ContactPage';
import TermsPage from './pages/TermsPage';
import SnsPrivacyPolicyPage from './pages/SnsPrivacyPolicyPage';
import NotFoundPage from './pages/NotFoundPage';
import ScrollToTop from './components/ScrollToTop';

// 3D とモデルが重いので、このページを開いたときだけ読む
const DxMapPage = lazy(() => import('./pages/dxmap/DxMapPage'));

export default function App() {
  return (
    <HelmetProvider>
      <MotionProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* 新しいデザインのページ（共通のヘッダー・フッター）。作り直した下層ページはここへ移す */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/ai-future" element={<AIFuturePage />} />
              <Route path="/identity" element={<IdentityPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/security" element={<SecurityPolicyPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/sns-privacy" element={<SnsPrivacyPolicyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            {/* 画面いっぱいに映すページ。共通のヘッダー・フッターは出さない */}
            <Route path="/dx-map" element={<Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#061021' }} />}><DxMapPage /></Suspense>} />
          </Routes>
        </BrowserRouter>
      </MotionProvider>
    </HelmetProvider>
  );
}
