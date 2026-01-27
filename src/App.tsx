import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import OptinetWebsite from './components/OptinetWebsite';
import PrivacyPolicy from './components/PrivacyPolicy';
import AIFuturePage from './components/AIFuturePage';
import IdentityPage from './components/IdentityPage';
import SecurityPolicy from './components/SecurityPolicy';
import MetadataSpecPage from './components/MetadataSpecPage';
import ScrollToTop from './components/ScrollToTop';

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<OptinetWebsite />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/ai-future" element={<AIFuturePage />} />
          <Route path="/identity" element={<IdentityPage />} />
          <Route path="/security" element={<SecurityPolicy />} />
          <Route path="/metadata-spec" element={<MetadataSpecPage />} />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  );
}
