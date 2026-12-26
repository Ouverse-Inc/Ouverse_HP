import morning from '../../../../assets/dxmap/photos/asaba.webp';
import repaired from '../../../../assets/dxmap/photos/ato.webp';
import cleared from '../../../../assets/dxmap/photos/katazuke.webp';
import cracked from '../../../../assets/dxmap/photos/mae.webp';
import sealing from '../../../../assets/dxmap/photos/mekji.webp';
import material from '../../../../assets/dxmap/photos/zairyo.webp';
import { flow } from '../text';
import { Cap, day, type BuiltProps } from './shared';

/** 撮った時刻の順。photo: 3D で描いた現場の絵（黒板も絵の中の物） / line: 選んだ写真から、日報に入る文 / board: 黒板が写っている。下を切らずに見せる */
const PHOTOS: { time: string; name: string; photo: string; alt: string; line?: string; board?: true }[] = [
  { time: '8:05', name: '朝礼と足場の点検', photo: morning, alt: '足場を組んだ建物の外観と、今日の作業を書いた看板', line: '朝礼、足場の点検。異常なし' },
  { time: '9:20', name: '補修の前', photo: cracked, alt: 'ひび割れの幅を測る札を当てた外壁と、施工前の黒板', line: '南面3階、ひび割れ6か所の補修', board: true },
  { time: '11:45', name: '補修の後', photo: repaired, alt: '補修材で埋めた外壁と、施工後の黒板', line: '補修した所の仕上がりを確かめた', board: true },
  { time: '13:30', name: '目地のシーリング', photo: sealing, alt: '目地に材料を詰めている所と、施工中の黒板', board: true },
  { time: '15:10', name: '材料の受け入れ', photo: material, alt: '荷台に積んだ下地材の袋と、塗料の缶' },
  { time: '16:40', name: '片付けの後', photo: cleared, alt: '片付けを終えた足場の通路' },
];
type Shot = (typeof PHOTOS)[number];
export const PICKED = PHOTOS.filter((p) => p.line);
const DATE = day(3, 11);
const Photo = ({ of: { photo, alt, board }, small = false }: { of: Shot; small?: boolean }) => <img src={photo} alt={small ? '' : alt} width={960} height={510} decoding="async" data-board={board} />;

/** 日報・写真。選んだ写真から、撮った時刻の順に、作業の内容が書けている。押すと事務所のスマホに届く */
export function Daily({ d }: BuiltProps) {
  return (
    <>
      <Cap title="A現場 外壁の改修"><span>{DATE}</span><span>今日の写真 <b>{PHOTOS.length}枚</b>のうち <b>{PICKED.length}枚</b></span></Cap>
      <div className="daily">
        <div className="daily__photos">
          {PHOTOS.map((p, i) => (
            <div key={p.time} data-r data-fs={`写${i}`} data-on={p.line ? '' : undefined}>
              <span className="daily__frame"><Photo of={p} />{p.line && <span className="daily__check"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l3 3 5.8-6.6" /></svg></span>}</span>
              <p><b>{p.time}</b><span>{p.name}</span></p>
            </div>
          ))}
        </div>
        <div className="daily__report">
          <h4>{d ? '事務所に出した日報' : '日報の下書き'}<span>{DATE} 晴れ</span></h4>
          <dl><div><dt>人数</dt><dd><i>左官 3</i><i>防水 2</i><i>監督 1</i>計6人</dd></div></dl>
          <ul>{PICKED.map((p) => <li key={p.time}><span className="daily__thumb"><Photo of={p} small /></span><b>{p.time}</b><span>{flow(p.line!)}</span></li>)}</ul>
          <dl>
            <div><dt>進み</dt><dd><i>下地の補修 70%</i><i>シーリング 40%</i></dd></div>
            <div><dt>明日</dt><dd>{flow('雨の予報。外の作業を1日のばす')}</dd></div>
          </dl>
        </div>
      </div>
    </>
  );
}
