import { useState } from 'react';
import { GoButton, ScreenFrame, day } from './ScreenFrame';
import morning from '../../../assets/dxmap/photos/asaba.webp';
import before from '../../../assets/dxmap/photos/mae.webp';
import after from '../../../assets/dxmap/photos/ato.webp';
import sealing from '../../../assets/dxmap/photos/mekji.webp';
import material from '../../../assets/dxmap/photos/zairyo.webp';
import cleared from '../../../assets/dxmap/photos/katazuke.webp';

/** 撮った時刻の順。photo: 3D で描いた現場の絵（黒板も絵の中の物） / line: 選んだときに下書きへ入る文 / board: 黒板が写っている。下を切らずに見せる */
const PHOTOS: { time: string; name: string; photo: string; alt: string; line: string; board?: true }[] = [
  { time: '8:05', name: '朝礼と足場の点検', photo: morning, alt: '足場を組んだ建物の外観と、今日の作業を書いた看板', line: '朝礼、足場の点検。異常なし' },
  { time: '9:20', name: '補修の前', photo: before, alt: 'ひび割れの幅を測る札を当てた外壁と、施工前の黒板', line: '南面3階、ひび割れ6か所の補修', board: true },
  { time: '11:45', name: '補修の後', photo: after, alt: '補修材で埋めた外壁と、施工後の黒板', line: '補修した所の仕上がりを確かめた', board: true },
  { time: '13:30', name: '目地のシーリング', photo: sealing, alt: '目地に材料を詰めている所と、施工中の黒板', line: '南面2階、目地のシーリング18m', board: true },
  { time: '15:10', name: '材料の受け入れ', photo: material, alt: '荷台に積んだ下地材の袋と、塗料の缶', line: '塗料5缶、下地材5袋を受け入れ' },
  { time: '16:40', name: '片付けの後', photo: cleared, alt: '片付けを終えた足場の通路', line: '足場の通路を片付け、施錠' },
];
const Photo = ({ of: { photo, alt, board }, small = false }: { of: (typeof PHOTOS)[number]; small?: boolean }) => <img src={photo} alt={small ? '' : alt} width={960} height={510} decoding="async" data-board={board} />;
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
      <div className="daily">
        <div className="daily__photos">
          {PHOTOS.map((p, i) => (
            <button key={p.time} type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)}>
              <span className="daily__frame">
                <Photo of={p} />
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
            {picked.map((i) => <li key={i} data-new={i === fresh || undefined}><span className="daily__thumb"><Photo of={PHOTOS[i]} small /></span><b>{PHOTOS[i].time}</b>{PHOTOS[i].line}</li>)}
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
