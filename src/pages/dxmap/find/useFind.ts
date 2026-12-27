import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ScreenInfo } from '../content';
import { MAX, listInUrl, trip, useTrip } from '../go/trip';
import type { MapHandle } from '../useMapState';
import type { Said } from './Lists';

/** 起きたことの 1 行を出しておく時間。元に戻せるときと、手で写すリンクがあるときは長くする */
const SAID_MS = { long: 9000, short: 5000 };

/** 探す・うちもこれ・同じ仕組みに共通の状態。want: 一覧の塊（kit）を読んでよいか */
export function useFind({ came, list, showing, showList, present, back }: MapHandle, want: boolean) {
  const { list: chosen } = useTrip();
  const [kit, setKit] = useState<typeof import('./Lists') | null>(null), ask = want || !!list;
  useEffect(() => { if (ask) import('./Lists').then((k) => { trip.prune((id) => !!k.finder.screen(id)); setKit(k); }, () => { /* 開き直したときにもう一度読む */ }); }, [ask]);
  const text = list?.at === 'find' ? list.text : '', answer = useMemo(() => (kit && text ? kit.finder.search(text) : null), [kit, text]);
  // 人にもらったリンク（?go=…）は、選んだ画面の並びから始める。業種や画面の例を開いたまま読み直したときは、並びだけを借りる
  useEffect(() => { const given = listInUrl(location.search); if (!given.length) return; trip.borrow(given); if (came?.key === 'mine') showList({ at: 'mine' }); }, [came, showList]);

  const [said, setSaid] = useState<Said | null>(null), count = useRef(0);
  const say = useCallback((what: Omit<Said, 'key'>) => setSaid({ ...what, key: ++count.current }), []);
  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(null), said.undo || said.link ? SAID_MS.long : SAID_MS.short);
    return () => clearTimeout(t);
  }, [said]);
  /** 順番に見せる画面（go/Show.tsx）。並びを開いたときに読み始め、押したら出す */
  const [show, setShow] = useState<typeof import('../go/Show')>(), mine = list?.at === 'mine';
  useEffect(() => { if (mine) import('../go/Show').catch(() => { /* 押したときにもう一度読む */ }); }, [mine]);
  return {
    show: showing && show,
    openShow: useCallback(() => { import('../go/Show').then((m) => { setShow(m); present(); }, () => say({ text: '読み込めませんでした。もう一度押してください' })); }, [say, present]),
    endShow: back,
    kit, chosen, text, answer, said, say,
    search: useCallback((text: string) => showList({ at: 'find', text }), [showList]),
    undo: useCallback(() => { if (trip.undo()) say({ text: '元に戻しました' }); }, [say]),
    /** 「うちもこれ」に入れる・外す */
    take: useCallback(({ address, title }: ScreenInfo) => {
      const done = trip.toggle(address);
      say(done === 'on' ? { text: `「${title}」を、${trip.now().list.length}つめに入れました` } : done === 'off' ? { text: `「${title}」を外しました`, undo: true } : { text: `選べるのは${MAX}つまでです。どれか外すと入れられます` });
    }, [say]),
  };
}
