import { useState } from 'react';
import { GoButton, ScreenFrame, day } from './ScreenFrame';
import { Photo, PhotoDefs } from './photos';

/** 撮った時刻の順。line: 選んだときに下書きへ入る文 / board: 写真に写す黒板 */
const PHOTOS: { time: string; name: string; line: string; board?: [work: string, step: string] }[] = [
  { time: '8:05', name: '朝礼と足場の点検', line: '朝礼、足場の点検。異常なし' },
  { time: '9:20', name: '補修の前', line: '南面3階、ひび割れ6か所の補修', board: ['下地の補修', '施工前'] },
  { time: '11:45', name: '補修の後', line: '補修した所の仕上がりを確かめた', board: ['下地の補修', '施工後'] },
  { time: '13:30', name: '目地のシーリング', line: '南面2階、目地のシーリング18m', board: ['シーリング', '施工中'] },
  { time: '15:10', name: '材料の受け入れ', line: '塗料5缶、下地材5袋を受け入れ' },
  { time: '16:40', name: '片付けの後', line: '足場の通路を片付け、施錠' },
];
const DATE = day(3, 11);

/** 日報・写真。写真を選ぶと、撮った時刻の順に、作業の内容へ 1 行ずつ入る */
export function DailyScreen() {
  const [picked, setPicked] = useState([0, 1, 2]);
  /** いま選んだ写真。下書きのその行に色を付ける */
  const [fresh, setFresh] = useState(-1);
  const [sent, setSent] = useState(false);
  const toggle = (i: number) => {
    const on = !picked.includes(i);
    setPicked(on ? [...picked, i].sort((a, b) => a - b) : picked.filter((p) => p !== i));
    setFresh(on ? i : -1);
    setSent(false);
  };
  return (
    <ScreenFrame title="A現場 外壁の改修" meta={<span>{DATE} 今日の写真 <b>{PHOTOS.length}枚</b>のうち <b>{picked.length}枚</b></span>}>
      <PhotoDefs />
      <div className="daily">
        <div className="daily__photos">
          {PHOTOS.map((p, i) => (
            <button key={p.time} type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)}>
              <span className="daily__frame">
                <Photo index={i} />
                {p.board && <span className="daily__board" aria-hidden="true">{p.board[0]}<br />{p.board[1]}</span>}
                <span className="daily__check"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l3 3 5.8-6.6" /></svg></span>
              </span>
              <span className="daily__name"><b>{p.time}</b>{p.name}</span>
            </button>
          ))}
        </div>
        <div className="daily__report">
          <h4>日報の下書き<span>{DATE} 晴れ</span></h4>
          <dl><div><dt>人数</dt><dd><span>左官 3</span><span>防水 2</span><span>監督 1</span>計6人</dd></div></dl>
          <ul aria-live="polite">
            {picked.map((i) => <li key={i} data-new={i === fresh || undefined}><span className="daily__thumb"><Photo index={i} /></span><b>{PHOTOS[i].time}</b>{PHOTOS[i].line}</li>)}
            {!picked.length && <li data-empty>写真を選ぶと、ここに書き出します</li>}
          </ul>
          <dl>
            <div><dt>進み</dt><dd><span>下地の補修 70%</span><span>シーリング 40%</span></dd></div>
            <div><dt>明日</dt><dd>雨の予報。外の作業を1日のばす</dd></div>
          </dl>
          <div className="daily__send">
            <p role="status">{sent ? '事務所に届きました 17:05' : `${picked.length}枚の写真を付けます`}</p>
            <GoButton done={sent} undo="書き直す" width={152} disabled={!picked.length} onClick={() => { setSent(!sent); setFresh(-1); }}>日報を出す</GoButton>
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
