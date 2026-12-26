import { useState, type ReactNode } from 'react';
import { ScreenFrame, jp } from './ScreenFrame';

/** 現場の写真の代わりの絵（外の画像は使わない） */
const PHOTOS: { id: string; time: string; label: string; work: string; art: ReactNode }[] = [
  {
    id: 'rebar', time: '8:40', label: '配筋', work: '2 階の床の鉄筋を組んだ',
    art: <><rect width="120" height="80" fill="#b9c6d6" /><path d="M0 34 60 20l60 14v46H0z" fill="#8d99a8" /><g stroke="#8a4f2c" strokeWidth="2.4">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${-30 + i * 24} 80 ${26 + i * 10} 27`} />)}{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${36 + i * i * 2.6 + i * 2} 120 ${36 + i * i * 2.6 + i * 2}`} />)}</g></>,
  },
  {
    id: 'form', time: '10:15', label: '型枠', work: '柱の型枠を 6 か所立てた',
    art: <><rect width="120" height="80" fill="#c8d6e6" /><path d="M0 62h120v18H0z" fill="#8f8a80" />{[12, 48, 84].map((x) => <g key={x}><path d={`M${x} 12h24v52H${x}z`} fill="#c79a5b" /><path d={`M${x} 12h7v52h-7z`} fill="#a87f45" /><path d={`M${x - 2} 24h28M${x - 2} 40h28M${x - 2} 54h28`} stroke="#5f6b78" strokeWidth="2.6" /></g>)}</>,
  },
  {
    id: 'pour', time: '13:30', label: '打設', work: '1 階の柱に生コンを流し込んだ',
    art: <><rect width="120" height="80" fill="#a9c4e2" /><path d="M0 58h120v22H0z" fill="#7f8791" /><path d="M8 60V46h26l8-14h20v28z" fill="#e9ae2c" /><path d="M46 36h12v10H42z" fill="#dbe9f7" /><path d="M8 46 2 26l24-8 10 26z" fill="#eef2f6" /><path d="M14 45 9 24M24 45 18 21" stroke="#9fb0c2" strokeWidth="2" /><circle cx="18" cy="61" r="6" fill="#27313d" /><circle cx="50" cy="61" r="6" fill="#27313d" /><path d="M36 26C66 2 88 8 92 46" fill="none" stroke="#56677b" strokeWidth="4" /><path d="M84 46h18v16H84z" fill="#c79a5b" /></>,
  },
  {
    id: 'safety', time: '16:50', label: '片付け', work: '通路を片付け、柵を閉めた',
    art: <><rect width="120" height="80" fill="#e8b98a" /><path d="M0 50h120v30H0z" fill="#8c8f97" /><g fill="#f4f5f7" stroke="#6d7785"><path d="M4 26h34v30H4zM42 26h34v30H42zM80 26h34v30H80z" /></g><path d="M4 38h34v7H4zM42 38h34v7H42zM80 38h34v7H80z" fill="#2453d6" /><path d="m22 74 7-20h4l7 20zM82 76l6-17h4l6 17z" fill="#d9531a" /><path d="M26 66h10M85 70h10" stroke="#fff" strokeWidth="3" /></>,
  },
];

/** 日報・写真。写真を選ぶたびに、日報の下書きが埋まる */
export function DailyScreen() {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [sent, setSent] = useState(false);
  const chosen = PHOTOS.filter((p) => picked.includes(p.id));
  const toggle = (id: string) => { setSent(false); setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]); };
  return (
    <ScreenFrame title="今日の日報" action={<button type="button" disabled={!chosen.length} onClick={() => setSent(!sent)}>{sent ? '書き直す' : '日報を送る'}</button>}>
      <div className="daily">
        <div className="daily__photos">
          {PHOTOS.map((p) => (
            <button key={p.id} type="button" aria-pressed={picked.includes(p.id)} onClick={() => toggle(p.id)}>
              <svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{p.art}</svg>
              <span>{p.time}　{p.label}</span>
            </button>
          ))}
        </div>
        <div className="daily__sheet" data-sent={sent || undefined}>
          <dl>
            <div><dt>日付</dt><dd>12 月 2 日（水）　晴れ</dd></div>
            <div><dt>人数</dt><dd>5 人</dd></div>
            <div><dt>作業</dt><dd>{chosen.length ? <ul>{chosen.map((p) => <li key={p.id}>{jp(p.work)}</li>)}</ul> : <span className="daily__empty">写真を選ぶと、ここに入ります</span>}</dd></div>
          </dl>
          {sent && <b className="daily__stamp">送信済み</b>}
        </div>
      </div>
      <p className="scr__result" role="status" data-on={sent || undefined}>{jp(sent ? '事務所に届きました。写真も同じ現場のフォルダに入っています' : chosen.length ? `写真 ${chosen.length} 枚から、日報の下書きができました` : '今日撮った写真を押してください')}</p>
    </ScreenFrame>
  );
}
