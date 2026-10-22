import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// CSS の順: デザイントークン → ベース → 各部品（部品の中で import）
import './styles/tokens.css';
import './styles/base.css';
import App from './App.tsx';
import { loadStage } from './components/stage/loadStage';
import { hasWebGL } from './components/stage/webgl';

// トップページは最初の画面に 3D があるので、React の描画と並行して three.js を読み始める（待ち時間を縮める）
if (window.location.pathname === '/' && hasWebGL()) loadStage().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
