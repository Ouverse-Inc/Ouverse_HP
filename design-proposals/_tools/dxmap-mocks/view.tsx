// 画面の例の確認。本番と同じ盤と左の並びに入れて出す。
//   ?screen=schedule        … 建設の専用の 6 画面（bids・schedule・daily・cost・payables・billing）
//   ?industry=food&job=2&at=0 … 本物の事例（job は左の並びの順、at は業務の中の何番目の画面か）
//   ?kind=board&data=max    … 簡単な画面のひな形 12 種類（capture は &source=手書き で元の種類を替える）
//   &flat                   … 広い画面で、WebGL の無い端末の版にする
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import '../../../src/styles/tokens.css';
import '../../../src/styles/base.css';
import { MotionProvider } from '../../../src/motion/MotionProvider';
import { loadContent, type Job, type ScreenInfo } from '../../../src/pages/dxmap/content';
import { JobRail } from '../../../src/pages/dxmap/JobRail';
import { WIDE } from '../../../src/pages/dxmap/page';
import { ScreenPanel } from '../../../src/pages/dxmap/ScreenPanel';
import '../../../src/pages/dxmap/theme.css';
import '../../../src/pages/dxmap/DxMap.css';
import './view.css';
import { SAMPLES } from './fixtures';

const q = new URLSearchParams(location.search), INDUSTRY = q.get('industry'), SCREENS = ['bids', 'schedule', 'daily', 'cost', 'payables', 'billing'];
const data = q.get('data') === 'max' ? 'max' : 'plain', sample = SAMPLES.find((s) => s.kind === q.get('kind') && s.data === data);
if (sample?.kind === 'capture' && q.get('source')) sample.mock.source = q.get('source') as typeof sample.mock.source;

/** 出典の数と長さは、本物のデータの普通（3 件）と上限（7 件・80 字） */
const sources = Array.from({ length: data === 'max' ? 7 : 3 }, (_, i) => ({
  publisher: '公開元の名前', url: `https://example.com/${i}`,
  title: data === 'max' ? '【導入事例】紙とホワイトボードの管理からの脱却。現場の担当者が中心になって新しい仕組みに切り替え、毎日の確認と連絡にかかる手間を大きく減らすまで' : '現場の点検をスマートフォンで記録する取り組み',
}));
const fake = (): ScreenInfo => ({
  id: 'sample', title: sample!.title, model: sample!.kind, sources, users: data === 'max' ? '医師・歯科医師・医療事務' : '現場監督・職人', body: { mock: { ...sample!, id: 'sample', job: '', trouble: [], change: [], users: '', sources: [] } },
  trouble: ['空きを', '聞かれるたび、', 'ホワイトボードと', '倉庫を見て、', '折り返し', '電話している'], change: ['注文を', '一度入れると、', '送り状と伝票が', 'そろい、', '前回の注文も', 'すぐ', '呼び出せる'],
});

function View({ list }: { list: readonly Job[] }) {
  const jobs = sample ? list.map((j, i) => (i === (data === 'max' ? 9 : 1) ? { ...j, screens: [fake()] } : j)) : list;
  const start = INDUSTRY ? Number(q.get('job')) : sample ? jobs.findIndex((j) => j.screens[0]?.id === 'sample') : jobs.findIndex((j) => j.screens.some((s) => s.id === q.get('screen')));
  const [at, setAt] = useState({ job: start, screen: Number(q.get('at')) || Math.max(0, jobs[start].screens.findIndex((s) => s.id === q.get('screen'))) });
  const panel = <ScreenPanel job={jobs[at.job]} screen={at.screen} onScreen={(screen) => setAt({ ...at, screen })} />;
  if (!matchMedia(WIDE).matches || q.has('flat')) return <main className="dxm dxm-solo" data-view="screen"><button type="button" className="dxm-btn">← 業務の一覧</button>{panel}</main>;
  return (
    <main className="dxm dxm-stage" data-view="screen" data-ready>
      <div className="view-crumb"><button type="button" className="dxm-btn">← 全業種</button><div><b>03</b>建設・工事業</div></div>
      <section className="dxm-panel" style={{ clipPath: 'none' }}><ScreenPanel job={jobs[at.job]} screen={at.screen} onScreen={(screen) => setAt({ ...at, screen })} onClose={() => {}} /></section>
      <JobRail jobs={jobs} current={at.job} onPick={(job) => { if (jobs[job].screens.length) setAt({ job, screen: 0 }); }} onMap={() => {}} />
    </main>
  );
}

function App() {
  const [jobs, setJobs] = useState<readonly Job[]>();
  useEffect(() => { loadContent(INDUSTRY ?? 'construction', 2).then((c) => setJobs(c.jobs)); }, []);
  if (!INDUSTRY && !sample && !SCREENS.includes(q.get('screen') ?? '')) {
    return <ul className="view-list">{SCREENS.map((s) => <li key={s}><a href={`?screen=${s}`}>{s}</a></li>)}{SAMPLES.map((s) => <li key={s.kind + s.data}><a href={`?kind=${s.kind}&data=${s.data}`}>{s.kind} {s.data} {s.title}</a></li>)}</ul>;
  }
  return jobs ? <View list={jobs} /> : null;
}
createRoot(document.getElementById('root')!).render(<StrictMode><MotionProvider><MemoryRouter><App /></MemoryRouter></MotionProvider></StrictMode>);
