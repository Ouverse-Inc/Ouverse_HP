/* 探す。業種・業務・画面を、打った言葉で引く。純粋な関数だけ。
   1 語ずつ「どの業種の呼び名か・どの困りごとの札の言葉か・画面の文にあるか」を見て、語と語は「どちらも当てはまる」で絞る */
import type { MockKind } from '../result/types';
import { INDUSTRIES } from '../data.ts';
import { ANY } from './keys.ts';

/** scripts/dxmap-index.mjs が作る索引 */
export interface FindIndex {
  /** 困りごとの札: 名前・読み・札に当てはめる言葉 */
  pains: [name: string, yomi: string[], words: string[]][];
  /** 言い換え: 打たれる言葉 → 画面やデータでの言葉 */
  same: Record<string, string>;
  /** 業種ごとの、ほかの呼び名 */
  aka: string[][];
  /** 業種は番号。業種共通の画面は -1。cues は、題と困りごとに無い手がかりの語 */
  screens: [industry: number, key: string, job: string, title: string, pain: string, tags: number[], kind: MockKind, cues: string][];
}
export interface Found {
  /** <業種 id>.<鍵> */
  id: string; industry: number; key: string; job: string; title: string; pain: string; tags: readonly number[]; kind: MockKind;
}
export interface Answer {
  /** 言葉がそのまま載っている画面（無ければ、札だけでつながる画面） */
  hits: readonly Found[];
  /** 同じ困りごとの札でつながるだけの画面 */
  rest: readonly Found[];
  /** hits が、札だけの当たりか */
  loose: boolean;
  /** 当たった札の名前 */
  about: readonly string[];
  /** 言葉が業種 1 つを指しているとき、その番号 */
  industry: number;
  /** 文を語に分け直して見つけたか */
  near: boolean;
}
export interface Pain { name: string; words: readonly string[]; count: number }
export interface Finder {
  pains: readonly Pain[];
  screens: readonly Found[];
  /** 番地から 1 枚。業種の中の共通の画面（logistics.attendance）も引ける。無ければ null */
  screen(id: string): Found | null;
  /** 言葉から引く。言葉が無ければ null */
  search(text: string): Answer | null;
  /** 1 件も無いときの、近い言葉。3 つまで */
  suggest(text: string): string[];
  /** 同じ仕組みの、業種の画面。業種の番号の順 */
  sameKind(kind: MockKind): Found[];
}

/** 全角と半角・ひらがなとカタカナ・大文字と小文字・記号の違いを無くす */
export const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s・、。「」『』（）()？?！!〜~\-‐–—/]/g, '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const HAN = /[一-龠]/;
/** 点。困りごと / 題か業務 / 業種の呼び名そのもの / 手がかりの語 / 業種の呼び名の一部 / 札だけ。TAG は札そのものを選んだとき */
const POINT = { pain: 12, title: 11, industry: 8, cue: 7, partly: 6, byTag: 4, tag: 10 };
/** 同じ点の並べ替えに足す点の上限。困りごとの点の差（1）より大きいので、並びが似た困りごとが、題だけの当たりを越えることがある */
const LIKE_MAX = 3.5;
/** 文の終わりの言い切り */
const ENDING = /(したい|たい|したくて|できない|している|してる|する|した|たくない)$/;
/** 文を分ける所: 助詞・言い切り・どの困りごとにも付く語 */
const SPLIT = /[のがをにでとはもへ]|から|まで|したい|できない|しない|している|してる|する|困[っる]て?い?る?|大変|めんどう|面倒|管理|システム|アプリ|業務/;

const pairs = (s: string) => new Set([...s].map((_, i) => s.slice(i, i + 2)).filter((g) => g.length === 2));
const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const words = (s: string) => (segmenter ? [...segmenter.segment(s)].map((w) => w.segment) : [s]);
/** 語に分ける。1 語が「ド」と「ローン」に割れることがあるので、短い切れ端のあるカタカナはつなぎ直す */
function segments(text: string) {
  const kana = (s: string) => /^[ァ-ヶー]+$/.test(s);
  return words(text).reduce<string[]>((list, w) => { const last = list.at(-1); if (last && kana(last) && kana(w) && Math.min(last.length, w.length) < 3) list[list.length - 1] += w; else list.push(w); return list; }, []).filter((t) => norm(t).length > 1);
}

interface Row extends Found { order: number; text: Record<'pain' | 'title' | 'job' | 'cues', string> }
interface Hit { row: Row; point: number; byTag: boolean }

export function makeFinder({ pains, same, aka, screens }: FindIndex): Finder {
  const tags = pains.map(([name, yomi, list]) => ({ name: norm(name), keys: [name, ...yomi, ...list].map(norm) }));
  const swaps = Object.entries(same).map(([from, to]) => [norm(from), norm(to)]);
  const industries = INDUSTRIES.map(({ name }, i) => [name, ...name.split('・'), ...name.replace(/業$/, '').split('・'), ...aka[i]].map(norm).filter((k) => k.length > 1 || HAN.test(k)));
  const rows = screens.map<Row>(([industry, key, job, title, pain, on, kind, cues], order) => ({ order, id: `${INDUSTRIES[industry]?.id ?? ANY}.${key}`, industry, key, job, title, pain, tags: on, kind, text: { pain: norm(pain), title: norm(title), job: norm(job), cues: norm(cues) } }));
  const byId = new Map(rows.map((r) => [r.id, r]));

  /** 1 語が当てはまるもの: 業種ごとの点・画面ごとの点・札 */
  function look(word: string) {
    const t = norm(word);
    if (!t) return null;
    const all = [t, ...swaps.filter(([k]) => k === t || (t.length > 1 && k.startsWith(t))).map(([, to]) => to)];
    const picked = tags.findIndex((p) => p.name === t);
    const on = tags.flatMap((p, i) => (p.keys.some((k) => all.some((w) => k === w || (w.length > 1 && k.startsWith(w)) || (k.length > 1 && w.startsWith(k)))) ? [i] : []));
    // かなだけの短い呼び名は、別の言葉の一部になりやすいので、途中では拾わない（「ドローン」の中の「ローン」）
    const inside = (k: string) => k.length > 1 && (HAN.test(k) ? t.includes(k) : k.length > 3 && t.startsWith(k)), part = (k: string) => t.length > 1 && k.includes(t);
    // 呼び名がそのまま一致する業種があれば、打った言葉の一部の一致（「居酒屋」の中の「酒屋」）は見ない
    const just = industries.some((keys) => keys.includes(t)), own = new Map<number, number>();
    industries.forEach((keys, i) => { if (keys.includes(t)) own.set(i, POINT.industry); else if (keys.some((k) => part(k) || (!just && inside(k))) || t === String(i + 1)) own.set(i, POINT.partly); });
    const points = new Map<Row, number>();
    for (const r of rows) {
      let p = 0;
      if (picked >= 0) p = r.tags.includes(picked) ? POINT.tag : 0;
      else {
        for (const w of all) {
          if (w.length < 2 && !HAN.test(w)) continue;
          p = Math.max(p, r.text.pain.includes(w) ? POINT.pain : r.text.title.includes(w) || r.text.job.includes(w) ? POINT.title : r.text.cues.includes(w) ? POINT.cue : 0);
        }
        if (!p && r.tags.some((g) => on.includes(g))) p = POINT.byTag;
      }
      if (p) points.set(r, p);
    }
    return { own, points, tags: picked >= 0 ? [] : on };
  }

  function run(list: readonly string[], text: string, near: boolean): Answer | null {
    const looks = list.map(look).filter((l) => l !== null);
    if (!looks.length) return null;
    const hits = rows.flatMap<Hit>((row) => {
      let point = 0, byTag = false;
      for (const l of looks) {
        const p = Math.max(l.own.get(row.industry) ?? 0, l.points.get(row) ?? 0);
        if (!p) return [];
        point += p;
        byTag ||= p === POINT.byTag;
      }
      return [{ row, point, byTag }];
    });
    if (!hits.length) return null;
    const said = hits.filter((h) => !h.byTag), first = said.length ? said : hits, picked = tags.some((p) => p.name === norm(text));
    // 同じ点なら、打った言葉と字の並びが似ている困りごとを先に
    if (said.length && !picked) { const g = [...pairs(norm(text))]; for (const h of first) h.point += Math.min(LIKE_MAX, g.reduce((a, x) => a + (h.row.text.pain.includes(x) ? 1 : 0) + (h.row.text.cues.includes(x) ? 0.5 : 0), 0)); }
    const sort = (l: Hit[]) => l.sort((a, b) => b.point - a.point || Number(a.row.industry < 0) - Number(b.row.industry < 0) || a.row.order - b.row.order).map((h) => h.row);
    const owners = [...new Set(looks.flatMap((l) => [...l.own.keys()]))];
    return { hits: sort(first), rest: said.length ? sort(hits.filter((h) => h.byTag)) : [], loose: !said.length, about: [...new Set(looks.flatMap((l) => l.tags))].map((i) => pains[i][0]), industry: owners.length === 1 ? owners[0] : -1, near };
  }

  const nearWords = [...new Set([...pains.flatMap(([name, , list]) => [name, ...list]), ...rows.map((r) => r.job)])];
  return {
    pains: pains.map(([name, , list], i) => ({ name, words: list, count: rows.filter((r) => r.tags.includes(i)).length })),
    screens: rows,
    screen(id) {
      const found = byId.get(id);
      if (found) return found;
      const [owner, key] = id.split('.'), industry = INDUSTRIES.findIndex((d) => d.id === owner), shared = industry >= 0 && byId.get(`${ANY}.${key}`);
      return shared ? { ...shared, id, industry } : null;
    },
    search(text) {
      const list = text.normalize('NFKC').split(/[\s、,。]+/).filter(Boolean);
      if (!list.length) return null;
      const stems = list.map((t) => t.replace(ENDING, '')).filter(Boolean), cut = list.flatMap((t) => t.split(SPLIT)).filter((t) => t && norm(t).length > 1), seg = segments(text);
      return run(list, text, false) ?? run(stems, text, false)
        ?? run(cut, text, true) ?? cut.reduce<Answer | null>((a, t) => a ?? run([t], text, true), null)
        ?? run(seg, text, true) ?? seg.reduce<Answer | null>((a, t) => a ?? run([t], text, true), null)
        ?? { hits: [], rest: [], loose: false, about: [], industry: -1, near: false };
    },
    suggest(text) {
      const mine = pairs(norm(text));
      return nearWords.map((w) => { const theirs = pairs(norm(w)), both = [...mine].filter((x) => theirs.has(x)), han = both.filter((x) => HAN.test(x)).length; return { w, both: both.length, han }; })
        .filter((x) => x.han > 0 || x.both > 1).sort((a, b) => b.both + b.han - a.both - a.han || a.w.length - b.w.length).slice(0, 3).map((x) => x.w);
    },
    sameKind: (kind) => rows.filter((r) => r.kind === kind && r.industry >= 0),
  };
}
