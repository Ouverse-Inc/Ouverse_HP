// 画面の例のひな形（12 種類）の確認。?kind=board&data=max のように選ぶ（capture は &source=手書き で元の種類を替える）。kind が無いときは一覧
import { createRoot } from 'react-dom/client';
import '../../../src/styles/tokens.css';
import '../../../src/styles/base.css';
import { MotionProvider } from '../../../src/motion/MotionProvider';
import { MockScreen } from '../../../src/pages/dxmap/mocks/MockScreen';
import '../../../src/pages/dxmap/theme.css';
import '../../../src/pages/dxmap/DxMap.css';
import './view.css';
import { SAMPLES } from './fixtures';

const q = new URLSearchParams(location.search), kind = q.get('kind'), data = q.get('data') === 'max' ? 'max' : 'plain';
const sample = SAMPLES.find((s) => s.kind === kind && s.data === data);
if (sample?.kind === 'capture' && q.get('source')) sample.mock.source = q.get('source') as typeof sample.mock.source;
const wide = matchMedia('(min-width: 901px)').matches;
const screen = sample && (
  <div className="dxm-screen">
    <div className="dxm-screen__head"><h2>{sample.title}</h2><span className="dxm-close" /></div>
    <MockScreen {...sample} />
    <div className="dxm-facts view-facts" />
  </div>
);
createRoot(document.getElementById('root')!).render(
  <MotionProvider>
    {!screen
      ? <ul className="view-list">{SAMPLES.map((s) => <li key={s.kind + s.data}><a href={`?kind=${s.kind}&data=${s.data}`}>{s.kind} {s.data} {s.title}</a></li>)}</ul>
      : wide
        ? <main className="dxm dxm-stage" data-view="screen"><section className="dxm-panel" style={{ clipPath: 'none' }}>{screen}</section></main>
        : <main className="dxm dxm-list" data-view="screen">{screen}</main>}
  </MotionProvider>,
);
