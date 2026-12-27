/* 文字の扱い。文節での折り返しと、短い名前の折り方 */
import { Fragment, type ReactNode } from 'react';

/** 頭のマイナスは、数字と同じ書体に入っている「–」にそろえる */
const tidy = (t: string) => t.replace(/^-(?=\d)/, '–');
/** 3 桁ごとの区切り */
export const num = (n: number) => (n < 0 ? '–' : '') + Math.abs(n).toLocaleString('ja-JP');
export const show = (v: string | number) => (typeof v === 'number' ? num(v) : tidy(v));
/** 幅の見当（全角 1・半角 .58） */
export const em = (t: string | number) => [...String(t)].reduce((a, c) => a + (c.charCodeAt(0) < 0x2000 ? 0.58 : 1), 0);

interface Word { index: number; segment: string }
const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
/** 語に分ける。分けられない古いブラウザでは 1 語とみなす（折り返しは CSS に任せる） */
const wordsOf = (t: string): Word[] => (segmenter ? [...segmenter.segment(t)] : [{ index: 0, segment: t }]);

const polite = (s: string) => s === 'お' || s === 'ご';
/** 折り返してよい所。ひらがな・句読点の後で、語の境目だけ */
function phraseEnds(text: string, words: Word[]) {
  return words.filter(({ index, segment: w }, i) => i
    && (/[ぁ-ん、。！？）」・]/.test(text[index - 1]) || (/[「（]/.test(w[0]) && !/\d/.test(text[index - 1])))
    && w !== '方' && !polite(words[i - 1].segment) && !/[「（]/.test(text[index - 1])
    && !/[〇一二三四五六七八九十百千数何\d]\s?か$/.test(text.slice(0, index))
    && (!/[ぁ-んー、。！？）」・\s]/.test(w[0]) || /^[おご][^ぁ-んー]/.test(w) || (polite(w) && /[^ぁ-ん]/.test(words[i + 1]?.segment[0] ?? '')))).map((s) => s.index);
}
const RUN = /[\w.,=＝–−+＋×\-/:]/, HAN = /[一-龠々]/, KANA = /[ァ-ヶー]/;
/** 位置 k をまたぐ、同じ種類の字の続きの長さ */
const stretch = (t: string, k: number, re: RegExp) => { let a = k, b = k; while (a && re.test(t[a - 1])) a--; while (b < t.length && re.test(t[b])) b++; return b - a; };
/** 数の前に来て、数と離せない語 */
const HOLD = /^(令和|平成|昭和|昨年|今年|来年|午前|午後|毎週|毎月|先月|今月|来月|来週|今週|先週|最大|最低|前回|税抜|税込|時給|合計)$/;
/** 長い続きの中で、語の境目 k（前の語 p・後の語 w）で折り返してよいか。熟語（完成工事高）とカタカナの語（ポータルサイト）の中では折り返さない */
function inner(t: string, k: number, p: string, w: string) {
  if (/^[ぁ-んー、。！？）」・\s％%]/.test(w) || /[（「\d第約]$/.test(t.slice(0, k))) return false;
  if (/^\d/.test(w)) return (t[k - 1] === '\u00a0' && k > 4) || (HAN.test(t[k - 1]) && !HOLD.test(p) && ([...p].length > 1 || /[分高額]/.test(p)));
  if (p === '化') return true; // デジタル化｜支援事業
  if (/^[一-龠]$/.test(w) || /^[一-龠]$/.test(p)) return false;
  if (HAN.test(t[k - 1]) && HAN.test(t[k])) return stretch(t, k, HAN) >= 7;
  if (KANA.test(t[k - 1]) && KANA.test(t[k])) return stretch(t, k, KANA) >= 10;
  return true;
}
/** 1 つの文節がこれより長いときだけ、中の語の境目でも折り返せるようにする（全角の数） */
const LONG = 9.5;
/** 文を、折り返してよい所で分ける。数字と単位の間・式・型番の中では分けない */
function phrases(text: string): string[] {
  const t = text.replace(/(?<=[\d%]) (?=[^A-Za-z(])| (?=\d)/g, '\u00a0'), words = wordsOf(t), cuts = phraseEnds(t, words);
  const ends = [...new Set([0, ...cuts, ...[...t.matchAll(/ /g)].map((m) => m.index + 1), t.length])].sort((x, y) => x - y);
  ends.forEach((b, i) => {
    const a = ends[i - 1];
    if (!i || em(t.slice(a, b)) <= LONG) return;
    words.forEach(({ index: k, segment: w }, j) => {
      if (k <= a + 1 || k >= b - 1) return;
      const p = words[j - 1].segment;
      if ((/^[でにはをがとも]$/.test(p) && /^(どう|よろし|いつ|この|その|よい|いか)/.test(t.slice(k))) || inner(t, k, p, w)) cuts.push(k);
    });
  });
  // 割合（小林様2・相手8）は、中黒の後でも分けない
  const at = [...new Set(cuts)].filter((k) => !(RUN.test(t[k - 1]) && RUN.test(t[k])) && !(/[一-龠々]\d+・$/.test(t.slice(0, k)) && /^[一-龠々]+\d/.test(t.slice(k)))).sort((x, y) => x - y);
  // 単位の後の「です」と、式の記号の前後では折り返さない
  return [0, ...at].map((a, i) => tidy(t.slice(a, at[i])).replace(/([℃％%㎡円件])(?=[ぁ-ん])/g, '$1\u2060').replace(/([一-龠々]\d+・)(?=[一-龠々]+\d)/g, '$1\u2060').replace(/([=＝–−+＋×.])(?=[\w–−])|([\w])(?=[=＝–−+＋×])/g, '$&\u2060'));
}
const known = new Map<string, string[]>();
/** 折り返してよい所で分けた文（つなげると 1 文） */
export function phrasesOf(text: string) {
  let parts = known.get(text);
  if (!parts) known.set(text, parts = phrases(text));
  return parts;
}
/** 文節で折り返す文 */
export function flow(text: string): ReactNode {
  return phrasesOf(text).map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{p}</Fragment>);
}

/** 1 行に入らない短い名前を、語の切れ目で 2 行（だめなら 3 行）に分ける。空白・「・」の後・助詞の後の順に選び、行の頭に「・」「で」「中」を置かない */
export function fold(t: string, room: number): string[] {
  if (em(t) <= room) return [t];
  const ok = (k: number, w: string) => k && !/^[ーぁぃぅぇぉっゃゅょァィゥェォッャュョ）」、。・\s]/.test(w) && !/^(で|に|を|の|は|が|と|も|へ|や)$/.test(w) && !(/^[一-龠]$/.test(w) && t[k - 1] !== ' ' && t[k - 1] !== '・') && !/[〇一二三四五六七八九十百千\d「（]$/.test(t.slice(0, k));
  const spots = wordsOf(t).filter((s) => ok(s.index, s.segment)).map((s) => s.index), cost = (k: number) => (t[k - 1] === ' ' ? 0 : t[k - 1] === '・' ? 0.4 : /[ぁ-ん]/.test(t[k - 1]) ? 0.6 : 1.4);
  const make = (ks: number[]) => { const a = [0, ...ks, t.length], lines = a.slice(1).map((b, i) => t.slice(a[i], b).trim()), width = Math.max(...lines.map(em)); return { lines, width, price: width + ks.reduce((x, k) => x + cost(k), 0) }; };
  const best = (all: ReturnType<typeof make>[]) => all.filter((x) => x.width <= room).sort((a, b) => a.price - b.price)[0];
  const two = spots.map((k) => make([k])), three = spots.flatMap((k, i) => spots.slice(i + 1).map((l) => make([k, l])));
  return (best(two) ?? best(three) ?? [...two, ...three].sort((a, b) => a.width - b.width)[0] ?? { lines: [t] }).lines;
}
