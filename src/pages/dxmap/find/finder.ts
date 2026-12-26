/* 探す。業種・業務・画面を、打った言葉で引く。純粋な関数だけ。
   単語は、1 語ずつ「どの業種の呼び名か・どの困りごとの札の言葉か・画面の文にあるか」を見て、語と語は「どちらも当てはまる」で絞る。
   それで画面の文に当たらなければ文とみて、中の語（parts）が画面の題・困りごとにどれだけ載っているかで近い順に並べる */
import type { MockKind } from '../result/types';
import { INDUSTRIES } from '../data.ts';
import { ANY } from './keys.ts';
import { ALONE, PLAIN, SHORT_OF, short } from './plain.ts';

/** scripts/dxmap-index.mjs が作る索引 */
export interface FindIndex {
  /** 困りごとの札: 名前・読み・札に当てはめる言葉 */
  pains: [name: string, yomi: string[], words: string[]][];
  /** 言い換え: 打たれる言葉 → 画面やデータでの言葉 */
  same: Record<string, string>;
  /** 業種ごとの、ほかの呼び名 */
  aka: string[][];
  /** 業種は番号。業種共通の画面は -1。cues は、題と困りごとに無い手がかりの語。stems は、その中の送りがなの付く語の漢字を並べたもの。labels は、札の言葉のうち、画面の説明か出典の題にだけ出てくるもの。ways は、題・困りごととは違う言い方（画面には出さない） */
  screens: [industry: number, key: string, job: string, title: string, pain: string, tags: number[], kind: MockKind, cues: string, stems: string, labels: string, ways: string][];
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
  /** 文の中の語から見つけたか */
  near: boolean;
  /** 1 件も無く、中身の語も無い文か（「何から始めればいい」） */
  vague: boolean;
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
/** 点。困りごと / 題か業務 / 業種の呼び名そのもの / 手がかりの語 / 業種の呼び名の一部 / 言い換え / 札だけ。TAG は札そのものを選んだとき */
const POINT = { pain: 12, title: 11, industry: 8, cue: 7, partly: 6, way: 5, byTag: 4, tag: 10 };
/** 同じ点の並べ替えに足す点の上限。困りごとの点の差（1）より大きいので、並びが似た困りごとが、題だけの当たりを越えることがある */
const LIKE_MAX = 3.5;
/** 文の中の語の重さ。漢字 2 字の並び / カタカナ・英字の語 / 漢字 1 字の名詞 / 送りがなの付く語 / かなの並び（順を決める足しだけ） */
const HEFT = { han: 1, kana: 1.4, one: 0.7, verb: 0.6, soft: 0.12 };
/** 題・困りごとに無く、手がかりの語にだけあるときの割合 / 言い換えにだけあるときの割合 / 1 つの困りごとか言い換えの中で、いちばん多く重なった語の分を足す割合（並べる順だけに使い、当たりとみなすかには使わない） / 文で名乗った業種の画面に掛ける倍率 / 呼び名の一部の語（「トラック」「印刷」）が 1 つの業種だけを指すときの倍率 / 札でもつながる画面に足す点 / 札の言葉そのものが説明に出てくる画面に足す点 */
const CUE = 0.5, WAY = 0.6, SAY = 0.45, OWN = 1.7, HINT = 1.5, TAGGED = 0.4, LABEL = 0.6;
/** 当たりとみなす点の下限 / 一番近い画面に対する割合の下限 */
const FLOOR = 1.7, SHARE = 0.4;
const pairs = (s: string) => new Set([...s].map((_, i) => s.slice(i, i + 2)).filter((g) => g.length === 2));
const plain = (s: string) => s.normalize('NFKC').toLowerCase();
/** 「人が足りない」は、その困りごとを言い直した文に替える */
const people = (text: string) => plain(text).replace(SHORT_OF, short);
/** 比べる前にそろえた文。何が足りないかを言わない「足りない」も、人の話とみる（物の不足に当てない） */
const meant = (text: string) => people(text.replace(ALONE, '人が足りない'));
/** 文を、比べられる語にする。漢字の続きは 2 字ずつ、送りがなの付く語は「忘~」の形（忘れる・忘れた・忘れを同じに扱う）、助詞の前の漢字 1 字はそのまま。all: どの困りごとにも付く語も入れる */
export function parts(text: string, all = false) {
  const out = new Map<string, number>(), put = (k: string, heft: number) => { if (all || !PLAIN.has(k)) out.set(k, Math.max(heft, out.get(k) ?? 0)); };
  for (const m of plain(text).replace(/から(?![なずん])|まで|より|だけ|しか|など|です|生産性|何[枚台本度箱回年件個人日月時社軒冊]/g, '、').matchAll(/([一-龠々]+)([ぁ-ん]?)|[ァ-ヶー]{2,}|[a-z]{2,}/g)) {
    const [word, han, next] = m;
    if (!han) { put(word, HEFT.kana); continue; }
    for (const g of pairs(han)) put(g, HEFT.han);
    // 漢字 2 字からの「相談する」「請求した」は、送りがなの付く語ではない
    if (next && !/[のがをにでとはもへやな]/.test(next) && (han.length === 1 || !/[さしす]/.test(next))) put(`${han.at(-1)}~`, HEFT.verb);
    else if (han.length === 1) put(han, HEFT.one);
  }
  return out;
}
/** 言い換えどうしの区切り。norm でも消えず、語にもならない字 */
export const APART = '|';
/** 業種を名乗った文で、その業種の画面を少なくとも出す枚数 */
const ENOUGH = 3;
/** 引く文の長さの上限（字） */
const LONGEST = 200;
/** 呼び名の終わり */
const TRADE = /(業|屋|店|会社)$/;
/** ひらがなの 3 字の並び */
const softs = (text: string) => new Set((plain(text).match(/[ぁ-ん]{3,}/g) ?? []).flatMap((r) => [...r].slice(2).map((_, i) => r.slice(i, i + 3))));

interface Row extends Found { order: number; text: Record<'pain' | 'title' | 'job' | 'cues' | 'ways', string> }
/** 文と比べるための、画面の語 */
interface Page { row: Row; text: string; main: ReadonlySet<string>; way: ReadonlySet<string>; says: readonly ReadonlySet<string>[]; cue: ReadonlySet<string>; labels: readonly string[]; soft: ReadonlySet<string> }
interface Hit { row: Row; point: number; byTag: boolean }

export function makeFinder({ pains, same, aka, screens }: FindIndex): Finder {
  const tags = pains.map(([name, yomi, list]) => ({ name: norm(name), keys: [name, ...yomi, ...list].map(norm) }));
  const swaps = Object.entries(same).map(([from, to]) => [norm(from), norm(to)]);
  const industries = INDUSTRIES.map(({ name }, i) => [name, ...name.split('・'), ...name.replace(/業$/, '').split('・'), ...aka[i]].map(norm).filter((k) => k.length > 1 || HAN.test(k)));
  const rows = screens.map<Row>(([industry, key, job, title, pain, on, kind, cues, , , ways], order) => ({ order, id: `${INDUSTRIES[industry]?.id ?? ANY}.${key}`, industry, key, job, title, pain, tags: on, kind, text: { pain: norm(pain), title: norm(title), job: norm(job), cues: norm(cues), ways: norm(ways) } }));
  const byId = new Map(rows.map((r) => [r.id, r]));

  const pages = rows.map<Page>((row) => { const text = `${row.job}、${row.title}、${row.pain}`; return { row, text: plain(text), main: new Set(parts(text).keys()), way: new Set(parts(screens[row.order][10]).keys()), says: [row.pain, ...screens[row.order][10].split(APART)].map((x) => new Set(parts(x).keys())), cue: new Set([...parts(screens[row.order][7]).keys(), ...[...screens[row.order][8]].map((c) => `${c}~`)]), labels: screens[row.order][9].split(' ').map(norm).filter(Boolean), soft: softs(`${text}、${screens[row.order][10]}`) }; });
  const has = (p: Page, k: string) => (p.main.has(k) || (k.length === 1 && p.text.includes(k)) ? 1 : p.way.has(k) ? WAY : p.cue.has(k) ? CUE : 0);
  /** 珍しさ。載っている画面が少ない語ほど重い */
  const rare = (n: number) => Math.log((pages.length + 1) / (n + 0.5));
  /** 文に入れて探せる言葉か。かなだけの短い言葉は、別の言葉の一部になりやすい */
  const within = (t: string, k: string) => (HAN.test(k) ? k.length > 1 : k.length > 3) && t.includes(k);
  /** 札の言葉の、活用で変わらない所（「足りない」と「足りなくて」、「もうからない」と「もうかってる」） */
  const bare = pains.map(([name, yomi, list]) => [name, ...yomi, ...list].filter((k) => people(k) === plain(k)).map((k) => ({ need: [...parts(k).keys()], kana: /^[ぁ-ん]+$/.test(k) ? k.replace(/(らない|ない|る)$/, '') : '' })).filter((k) => k.need.length || k.kana.length > 2));

  /** 1 語が当てはまるもの: 業種ごとの点・画面ごとの点・札 */
  function look(word: string) {
    const t = norm(word);
    if (!t) return null;
    const all = [t, ...swaps.filter(([k]) => k === t || (t.length > 1 && k.startsWith(t))).map(([, to]) => to)];
    const picked = tags.findIndex((p) => p.name === t);
    const on = tags.flatMap((p, i) => (p.keys.some((k) => all.some((w) => k === w || (w.length > 1 && k.startsWith(w)))) ? [i] : []));
    // かなだけの短い呼び名は、別の言葉の一部になりやすいので、途中では拾わない（「ドローン」の中の「ローン」）
    // 呼び名のほかに中身の語が残るなら、文として引く
    const inside = (k: string) => k.length > 1 && (HAN.test(k) ? t.includes(k) : k.length > 3 && t.startsWith(k)) && !parts(plain(word).replace(k, '、')).size, part = (k: string) => t.length > 1 && k.includes(t);
    // 呼び名がそのまま一致する業種があれば、打った言葉の一部の一致（「居酒屋」の中の「酒屋」）は見ない
    const just = industries.some((keys) => keys.includes(t)), own = new Map<number, number>();
    industries.forEach((keys, i) => { if (keys.includes(t)) own.set(i, POINT.industry); else if (keys.some((k) => part(k) || (!just && inside(k))) || t === String(i + 1)) own.set(i, POINT.partly); });
    // 業種の呼び名は、ほかの業種の言い換えには当てない（「運送」と、通販の「運送会社のソフト」）
    const points = new Map<Row, number>();
    for (const r of rows) {
      let p = 0;
      if (picked >= 0) p = r.tags.includes(picked) ? POINT.tag : 0;
      else {
        for (const w of all) {
          if (w.length < 2 && !HAN.test(w)) continue;
          p = Math.max(p, r.text.pain.includes(w) ? POINT.pain : r.text.title.includes(w) || r.text.job.includes(w) ? POINT.title : r.text.cues.includes(w) ? POINT.cue : !own.size && r.text.ways.includes(w) ? POINT.way : 0);
        }
        if (!p && r.tags.some((g) => on.includes(g))) p = POINT.byTag;
      }
      if (p) points.set(r, p);
    }
    return { own, points, tags: picked >= 0 ? [] : on };
  }

  function run(list: readonly string[], text: string): Answer | null {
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
    return { hits: sort(first), rest: said.length ? sort(hits.filter((h) => h.byTag)) : [], loose: !said.length, about: [...new Set(looks.flatMap((l) => l.tags))].map((i) => pains[i][0]), industry: owners.length === 1 ? owners[0] : -1, near: false, vague: false };
  }

  /** 文から引く。語が載っている画面を近い順に、札だけでつながる画面はその後に */
  function read(text: string): Answer | null {
    const said = meant(text), t = norm(said), named = industries.flatMap((keys, i) => { const k = keys.filter((x) => within(t, x)).sort((a, b) => b.length - a.length)[0]; return k ? [{ i, k }] : []; });
    // 呼び名が重なったら、長いほうだけ（「倉庫会社」と「倉庫」）。札の言葉の一部でもない（「新人教育」の「教育」）
    const owners = named.filter(({ k }) => !tags.some((p) => p.keys.some((o) => o.length > k.length && o.includes(k) && t.includes(o))) && !named.some((o) => o.k.length > k.length && o.k.includes(k)));
    const found = swaps.filter(([k]) => within(t, k)).filter(([k], _, all) => !all.some(([o]) => o.length > k.length && o.includes(k)));
    const swapped = found.map(([, to]) => to), all = [t, ...swapped], whole = parts(said), runs = [...said.matchAll(/([一-龠々ァ-ヶー]?)([ぁ-ん]+)/g)].flatMap(([, before, kana]) => (before ? [] : [kana]));
    const on = tags.flatMap((p, i) => (p.keys.some((k) => all.some((w) => w === k || within(w, k))) || bare[i].some(({ need, kana }) => (need.length ? need.every((k) => whole.has(k)) : runs.some((x) => x.startsWith(kana)))) ? [i] : []));
    // 「見積書」のように、画面での言葉（見積）を含む語は置き換える。両方を数えると、「見積書」と書いた画面だけに寄る
    const mine = parts([owners.reduce((a, { k }) => a.replace(k, '、'), found.reduce((a, [k, to]) => (k.includes(to) ? a.replace(k, to) : a), said)), ...swapped].join('、')), soft = softs(said);
    const hint = new Set([...mine.keys()].flatMap((k) => { const at = k.length > 1 && !k.endsWith('~') ? industries.flatMap((keys, i) => (keys.some((x) => x.includes(norm(k))) ? [i] : [])) : []; return at.length === 1 ? at : []; }));
    const heavy = [...mine].map(([k, heft]) => { const at = pages.map((p) => has(p, k)); return { at, point: heft * rare(at.filter(Boolean).length) }; });
    const keys = [...mine.keys()], light = [...soft].map((k) => { const at = pages.map((p) => p.soft.has(k)); return { at, point: HEFT.soft * rare(at.filter(Boolean).length) }; });
    const own = (row: Row) => owners.some((o) => o.i === row.industry);
    const near = pages.map(({ row }, n) => {
      const word = heavy.reduce((a, h) => a + h.at[n] * h.point, 0), one = Math.max(...pages[n].says.map((x, s) => (s ? WAY : 1) * keys.reduce((a, k, i) => a + (x.has(k) ? heavy[i].point : 0), 0))), tagged = row.tags.some((g) => on.includes(g));
      return { row, word, tagged, point: (word + SAY * one + light.reduce((a, l) => a + (l.at[n] ? l.point : 0), 0) + (tagged ? TAGGED : 0) + (pages[n].labels.some((w) => t === w || within(t, w) || (t.length > 2 && t.startsWith(w))) ? LABEL : 0)) * (own(row) ? OWN : hint.has(row.industry) ? HINT : 1) };
    });
    // 言い換えだけで当たった画面は、いちばん珍しい名詞が題・業務・困りごとに載っている画面より後ろにする。どの名詞でも後ろにすると、「確認」のようなよくある語が題にあるだけの画面が先に出る
    const nouns = keys.map((k, i) => ({ k, heft: heavy[i].point })).filter(({ k }) => !k.endsWith('~')).sort((a, b) => b.heft - a.heft), was = near.map((h) => h.point);
    pages.forEach((p, n) => {
      const key = keys.some((k) => p.main.has(k) || p.cue.has(k)) ? undefined : nouns.find(({ k }) => p.way.has(k))?.k;
      if (key) near.forEach((o, m) => { if (pages[m].main.has(key) && own(o.row) === own(p.row)) near[n].point = Math.min(near[n].point, was[m] - 1e-6); });
    });
    const sort = (l: typeof near) => l.sort((a, b) => b.point - a.point || Number(a.row.industry < 0) - Number(b.row.industry < 0) || a.row.order - b.row.order).map((h) => h.row);
    const top = Math.max(0, ...near.filter((h) => h.word >= FLOOR).map((h) => h.point)), close = near.filter((h) => h.word >= FLOOR && h.point >= top * SHARE);
    // 業種を名乗っていれば、まずその業種の画面。中身の語が載っている画面が無くても、近い順に出す
    const mineAll = near.filter((h) => own(h.row)), mineHit = mineAll.filter((h) => close.includes(h)), few = sort([...mineAll]).slice(0, ENOUGH), home = mineHit.length ? [...mineHit, ...mineAll.filter((h) => mineHit.length < ENOUGH && few.includes(h.row) && !mineHit.includes(h))] : mineAll, first = [...home, ...close.filter((h) => !home.includes(h))];
    const rest = near.filter((h) => h.tagged && !first.includes(h));
    if (!first.length && !rest.length) return null;
    return { hits: first.length ? [...sort(home), ...sort(first.slice(home.length))] : sort(rest), rest: first.length ? sort(rest) : [], loose: !first.length, about: on.map((i) => pains[i][0]), industry: owners.length === 1 ? owners[0].i : -1, near: true, vague: false };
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
    search(typed) {
      const text = typed.slice(0, LONGEST);
      const list = text.normalize('NFKC').split(/[\s、,。]+/).filter(Boolean);
      if (!list.length) return null;
      const word = meant(text) === plain(text) ? run(list, text) : null;
      // 業種を 1 語で名乗っているときは、札だけでも、その業種の中で答える（「運送 手書き」）
      const names = list.some((w) => industries.some((keys) => keys.some((k) => k.replace(TRADE, '') === norm(w).replace(TRADE, ''))));
      return (word && (!word.loose || names) ? word : read(text) ?? word) ?? { hits: [], rest: [], loose: false, about: [], industry: -1, near: false, vague: !parts(text).size && parts(text, true).size > 0 };
    },
    suggest(text) {
      const mine = pairs(norm(text));
      return nearWords.map((w) => { const theirs = pairs(norm(w)), both = [...mine].filter((x) => theirs.has(x)), han = both.filter((x) => HAN.test(x)).length; return { w, both: both.length, han }; })
        .filter((x) => x.han > 0 || x.both > 1).sort((a, b) => b.both + b.han - a.both - a.han || a.w.length - b.w.length).slice(0, 3).map((x) => x.w);
    },
    sameKind: (kind) => rows.filter((r) => r.kind === kind && r.industry >= 0),
  };
}
