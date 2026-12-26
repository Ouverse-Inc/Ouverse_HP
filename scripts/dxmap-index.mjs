// /dx-map の「探す」が読む索引を作る。画面の例のデータ（cases/*.json・built.ts）と言葉の表（find/words.json）・画面ごとの言い換え（find/ways.json）から、探す手がかりになる語だけを抜き出す。
// vite.config.ts が virtual:dxmap-index として配る。3D の用意ができた後か、探す欄に触れたときに読む
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILT } from '../src/pages/dxmap/built.ts';
import { INDUSTRIES } from '../src/pages/dxmap/data.ts';
import { APART, parts } from '../src/pages/dxmap/find/finder.ts';
import { ANY, COMMON_KEYS } from '../src/pages/dxmap/find/keys.ts';

const PAGE = fileURLToPath(new URL('../src/pages/dxmap/', import.meta.url));
const WORDS = join(PAGE, 'find/words.json'), WAYS = join(PAGE, 'find/ways.json'), caseOf = (id) => join(PAGE, `cases/${id}.json`);
/** 索引の元になるファイル（開発中に、直したら作り直す） */
export const SOURCES = [WORDS, WAYS, ...['common', ...INDUSTRIES.map((d) => d.id)].map(caseOf)];

const cutter = new Intl.Segmenter('ja', { granularity: 'word' });
/** 漢字・カタカナ・英字の 2 字以上の語で、ほかの欄に無いもの */
const cues = (text, had) => [...new Set([...cutter.segment(text)].map((w) => w.segment).filter((w) => /^[一-龠々ァ-ヶーA-Za-z]{2,}$/.test(w) && !had.includes(w)))].join(' ');

/** 送りがなの付く語（忘れる・直す）の漢字のうち、ほかの欄に無いもの */
const stems = (text, had) => { const mine = new Set(parts(had).keys()); return [...parts(text).keys()].filter((k) => k.endsWith('~') && !mine.has(k)).map((k) => k[0]).join(''); };

export function makeIndex(read = (path) => JSON.parse(readFileSync(path, 'utf8'))) {
  const words = read(WORDS), ways = read(WAYS), common = read(caseOf('common')).screens, screens = [], labels = [...new Set(words.pains.flatMap((p) => p.words))];
  const add = (industry, s, key, kind, pain) => {
    const text = `${s.trouble.join('')}、${s.paper}`, had = `${s.job}、${s.title}、${pain}`;
    const far = [...(s.change ?? []), ...[s.touch, s.users, s.idle, ...(s.sources ?? []).map((x) => x.title)].map((x) => `、${x}`)].join('');
    screens.push([industry, key, s.job, s.title, pain, (s.pains ?? []).map((p) => words.pains.findIndex((x) => x.name === p)), kind, cues(text, had), stems(text, had), labels.filter((w) => far.includes(w) && !(text + had).includes(w)).join(' '), (ways[`${INDUSTRIES[industry]?.id ?? ANY}.${key}`] ?? []).join(APART)]);
  };
  INDUSTRIES.forEach(({ id }, i) => {
    const d = read(caseOf(id)), jobs = [...d.flow, d.core], seen = new Set();
    const built = (d.crafted ?? []).map((c) => ({ ...c, trouble: BUILT.find((b) => b.id === c.id).trouble }));
    for (const s of [...built, ...d.screens]) {
      // 業務の 1 枚目は業務の困りごと、2 枚目からは画面の困りごとの終わりの節を見出しにする
      const text = s.trouble.join(''), first = !seen.has(s.job);
      const pain = first ? jobs.find((j) => j.name === s.job)?.pain ?? common.find((c) => c.job === s.job).pain : text.split('、').slice(text.includes('、') ? 1 : 0).join('、');
      seen.add(s.job);
      add(i, s, built.includes(s) ? s.id : s.kind, s.kind, pain);
    }
  });
  for (const s of common) add(-1, s, COMMON_KEYS[s.job], s.kind, s.pain);
  // 言い換えの欠け・余り・同じ画面の中の重なりは、索引を作る時に止める
  const ids = screens.map(([i, key]) => `${INDUSTRIES[i]?.id ?? ANY}.${key}`), bad = [...ids.filter((id) => !ways[id]?.length), ...Object.keys(ways).filter((id) => !ids.includes(id) || new Set(ways[id]).size < ways[id].length)];
  if (bad.length) throw new Error(`find/ways.json の言い換えが、画面と合いません: ${bad.join(' ')}`);
  return { pains: words.pains.map((p) => [p.name, p.yomi, p.words]), same: words.same, aka: INDUSTRIES.map((d) => words.aka[d.id]), screens };
}
