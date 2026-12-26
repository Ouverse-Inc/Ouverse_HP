import type { CaseScreen, IndustryCases } from '../../../src/pages/dxmap/cases/types';
import type { Doc, Mock, MockData, MockKind, Notice } from '../../../src/pages/dxmap/mocks/types';

/** plain: 普通の例。max: 字数・行数が上限いっぱい（validate.mjs の上限） */
export type Sample = Mock & { data: 'plain' | 'max'; title: string; touch: string };

const BASE: Sample[] = [
  { kind: 'board', data: 'plain', title: '作業の割り当て表', touch: '雨の後にずらす', mock: { unit: '日', cols: ['月', '火', '水', '木', '金', '土'], rows: [
    { name: '第 1 圃場', bars: [{ from: 0, span: 2, label: '畝立て', state: 'done' }, { from: 2, span: 2, label: '定植', state: 'plan' }] },
    { name: '第 2 圃場', bars: [{ from: 1, span: 1, label: '追肥', state: 'now' }, { from: 2, span: 1, label: '雨の予報', state: 'warn' }, { from: 3, span: 2, label: '防除', state: 'plan' }] },
    { name: 'ハウス A', bars: [{ from: 0, span: 3, label: '収穫', state: 'now' }, { from: 4, span: 1, label: '出荷', state: 'plan' }] },
    { name: 'トラクター', bars: [{ from: 0, span: 2, label: '第 1 圃場', state: 'done' }, { from: 3, span: 2, label: '第 3 圃場', state: 'plan' }] },
  ] } },
  { kind: 'board', data: 'max', title: '乗務員と車両の割り当て表', touch: '遅れた便を組み直す', mock: { unit: '時間', cols: ['8 時', '9 時', '10 時', '11 時', '12 時', '13 時', '14 時', '15 時', '16 時', '17 時'], rows: [
    { name: '冷凍四トン車一号', bars: [{ from: 0, span: 1, label: '倉庫積み込み作業', state: 'done' }, { from: 1, span: 1, label: '北側市場への配送', state: 'now' }, { from: 2, span: 1, label: '店舗へ追加の納品', state: 'plan' }, { from: 4, span: 2, label: '共同配送の午後便', state: 'plan' }, { from: 7, span: 3, label: '翌日の分の積込み', state: 'plan' }] },
    { name: '冷凍四トン車二号', bars: [{ from: 0, span: 3, label: '南側の店舗を巡回', state: 'now' }, { from: 3, span: 1, label: '休憩の時間が不足', state: 'warn' }, { from: 4, span: 5, label: '郊外の店舗を巡回', state: 'plan' }] },
    { name: '平車の十トン一号', bars: [{ from: 0, span: 10, label: '長距離の幹線輸送', state: 'now' }] },
    { name: '平車の十トン二号', bars: [{ from: 0, span: 2, label: '車検前の車両点検', state: 'warn' }, { from: 2, span: 1, label: '鋼材の引き取り便', state: 'plan' }, { from: 3, span: 1, label: '鋼材を現場へ納品', state: 'plan' }, { from: 4, span: 1, label: '鋼材の返却と回収', state: 'plan' }] },
    { name: '軽貨物の応援車両', bars: [{ from: 1, span: 1, label: '緊急の部品の配送', state: 'done' }, { from: 8, span: 2, label: '書類と伝票の回収', state: 'plan' }] },
    { name: '予備の代替の車両', bars: [{ from: 5, span: 1, label: 'タイヤの交換作業', state: 'plan' }, { from: 9, span: 1, label: '洗車と給油の作業', state: 'plan' }] },
  ] } },
  { kind: 'match', data: 'plain', title: '納品書の照らし合わせ', touch: '不足分を届けてもらう', mock: { left: '発注書', right: '納品書', rows: [
    { item: '上白糖 20kg', left: 12, right: 12 }, { item: '薄力粉 25kg', left: 30, right: 28 }, { item: 'サラダ油 16kg', left: 8, right: 8 }, { item: '食塩 25kg', left: 4, right: 4 },
  ] } },
  { kind: 'match', data: 'max', title: '申込書と契約内容の照合', touch: '登録を申込書に直す', mock: { left: '申込書の記入内容です', right: '契約システムの登録値', rows: [
    { item: 'ご契約者さまの氏名の表記', left: '佐藤花子（旧姓での記入あり）', right: '佐藤花子（旧姓での記入あり）' }, { item: '保険期間の始まりの年月日', left: '2026年11月10日から', right: '2026年11月01日から' },
    { item: '一年あたりの保険料の合計', left: 1284000, right: 1248000 }, { item: '保険金の受取人のお名前欄', left: '配偶者さまお一人だけのご指定', right: '配偶者さまお一人だけのご指定' },
    { item: '特約の付け方と日数の上限', left: '入院六十日型の特約つきの契約', right: '入院六十日型の特約つきの契約' }, { item: '払込方法と口座振替の日付', left: '毎月二十七日の口座振替で払い', right: '毎月二十七日の口座振替で払い' },
  ] } },
  { kind: 'capture', data: 'plain', title: '往診の記録', touch: '気になる点を直す', mock: { source: '音声', sourceText: '血圧 128 の 76、体温 36.4 度。食欲あり、夜の眠りが浅いとのこと', fields: [
    { label: '血圧', value: '128／76' }, { label: '体温', value: '36.4 度' }, { label: '食欲', value: 'あり' }, { label: '気になる点', value: '夜の眠りが浅い' },
  ], review: '気になる点' } },
  { kind: 'capture', data: 'max', title: 'ＦＡＸ注文書の読み取り', touch: '納品先を確かめる', mock: { source: 'FAX', sourceText: '国産牛バラ切り落とし二百グラム三十パック、十二月二十八日の午前八時までに納品希望', fields: [
    { label: 'ご注文の商品名欄', value: '国産牛バラ切り落としを二百グラム詰め' }, { label: 'ご注文の数量合計', value: '三十パック（六キログラム）の合計の量' }, { label: '納品希望の日付欄', value: '十二月二十八日の月曜日の午前八時まで' },
    { label: '納品先の店舗名欄', value: '駅前通り店の裏口にある冷蔵庫の前まで' }, { label: '発注の担当者名欄', value: '精肉売り場の主任の佐藤さんからの注文' }, { label: '備考欄の書き込み', value: '欠品のときは前日までに電話で連絡する' },
  ], review: '納品先の店舗名欄' } },
  { kind: 'stock', data: 'plain', title: '部品の在庫', touch: '足りない分を頼む', mock: { rows: [
    { name: 'オイルフィルター', now: 24, min: 10, unit: '個', out: '1 月下旬' }, { name: 'ブレーキパッド', now: 3, min: 6, unit: '組', out: '12/29 ごろ' },
    { name: 'エンジンオイル', now: 48, min: 40, unit: 'L', out: '1/8 ごろ' }, { name: 'ワイパーゴム', now: 18, min: 12, unit: '本', out: '1 月中旬' }, { name: 'バッテリー', now: 2, min: 4, unit: '個', out: '12/28 ごろ' },
  ] } },
  { kind: 'stock', data: 'max', title: '食材と消耗品の在庫一覧', touch: '足りない分を発注する', mock: { rows: [
    { name: '業務用サラダ油の一斗缶入', now: 12800, min: 9600, unit: 'ケース', out: '一月の二十日ごろまで' }, { name: '冷凍むきえび特大サイズ品', now: 1250, min: 4800, unit: 'パック', out: '十二月の二十九日ごろ' },
    { name: '持ち帰り容器の深型ふた付', now: 24000, min: 12000, unit: 'セット', out: '二月の上旬の終わり迄' }, { name: '国産の鶏もも肉二キロ詰め', now: 86, min: 180, unit: 'ふくろ', out: '明日の昼の仕込みまで' },
    { name: '食器洗浄機用の洗剤詰替え', now: 15, min: 0, unit: 'ボトル', out: '一月の末日の夕方まで' }, { name: '使い捨て手袋のＭサイズ品', now: 640, min: 600, unit: 'ハコ入', out: '一月の六日の昼ごろ迄' },
  ] } },
  { kind: 'inspect', data: 'plain', title: '朝の設備点検', touch: 'ロープを交換する', mock: { target: '貨物用エレベーター', items: [
    { name: '扉の開閉', value: '異音なし', result: '良' }, { name: '停止の位置', value: '4 mm', result: '良' }, { name: 'ロープの伸び', value: '2.8%', result: '注意' }, { name: '非常通話', value: 'つながる', result: '良' }, { name: '照明', value: '点灯', result: '良' },
  ] } },
  { kind: 'inspect', data: 'max', title: '車両の出庫前の点検記録', touch: '整備の結果を入れる', mock: { target: '大型の貨物自動車三号車と牽引車両', items: [
    { name: '制動装置のブレーキ液の残り量', value: '基準内の七十五ミリ台', result: '良' }, { name: 'タイヤの溝の深さと空気の圧力', value: '残りは二・九ミリだけ', result: '不良' }, { name: '方向指示器と制動灯の点灯具合', value: '左右とも点灯を確認済', result: '良' },
    { name: 'エンジンの潤滑油の量と汚れ方', value: '下限に近い量で黒い色', result: '注意' }, { name: '運転席の計器と警報の表示の灯', value: '警告の表示はないまま', result: '良' }, { name: '荷台の扉と固縛ベルトの傷み方', value: 'ほつれや割れは見えず', result: '良' },
  ] } },
  { kind: 'forecast', data: 'plain', title: '来店の見込み', touch: '雨の予報を入れる', mock: { unit: '人', labels: ['月', '火', '水', '木', '金', '土', '日', '月', '火', '水'], actual: [182, 164, 175, 190, 236, 318, 294, null, null, null], forecast: [null, null, null, null, null, null, null, 176, 158, 214], note: '水曜は近くの催しで増える見込み' } },
  { kind: 'forecast', data: 'max', title: '電力の使用量と需要予測', touch: '空調を一段しぼる', mock: { unit: 'キロワット', labels: ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'], actual: [98200, 104500, 112800, 118400, 109600, 121300, null, null, null, null, null, null], forecast: [96800, 105900, 111200, 119700, 111500, 120100, 126400, 128900, 124200, 117800, 121600, 108300], note: '午後三時ごろに契約の上限へ近づく見込みになります' } },
  { kind: 'map', data: 'plain', title: '今日の収集の順番', touch: '病院を先に回る', mock: { route: true, points: [
    { name: '車庫', x: 8, y: 84, state: 'done', note: '7:30 出発' }, { name: 'A 工場', x: 22, y: 36, state: 'now', note: '廃プラ 2 箱' }, { name: 'B 倉庫', x: 48, y: 14, state: 'plan', note: '段ボール' }, { name: 'C 病院', x: 72, y: 40, state: 'warn', note: '10 時まで' }, { name: '処分場', x: 92, y: 78, state: 'plan', note: '15 時に閉まる' },
  ] } },
  { kind: 'map', data: 'max', title: '見回りの場所と今の様子', touch: '係に向かってもらう', mock: { route: false, points: [
    { name: '正面玄関の受付の横側', x: 0, y: 0, state: 'done', note: '施錠と照明を確認済みです' }, { name: '地下駐車場の入り口側', x: 100, y: 0, state: 'warn', note: '車止めが倒れたまま放置中' }, { name: '北側の非常用階段の下', x: 50, y: 20, state: 'done', note: '障害物が無いことを確認済' },
    { name: '三階の機械室の扉の前', x: 34, y: 52, state: 'now', note: '警備員が見回りをしている' }, { name: '屋上の貯水タンク周り', x: 64, y: 56, state: 'plan', note: '十四時から見回りする予定' }, { name: '東側の荷さばき場の奥', x: 100, y: 100, state: 'warn', note: '警報器の電池が切れる間近' }, { name: '従業員用の通用口の前', x: 0, y: 100, state: 'plan', note: '十五時から見回りする予定' },
  ] } },
  { kind: 'ledger', data: 'plain', title: '募集中の物件', touch: '更新の案内を送る', mock: { cols: ['物件', '賃料', '次の動き', '状態'], stateCol: 3, rows: [
    ['A 棟 203', '68,000 円', '12/27 内見', '募集中'], ['B 棟 101', '74,000 円', '審査の結果待ち', '申込あり'], ['C 棟 305', '59,000 円', '写真の撮り直し', '反響なし 30 日'], ['A 棟 402', '71,000 円', '鍵の受け渡し', '契約済み'], ['D 棟 202', '63,000 円', '更新の案内', '期限が近い'],
  ] } },
  { kind: 'ledger', data: 'max', title: '契約の更新と対応の一覧', touch: '更新の案内を出す', mock: { cols: ['契約者さまの名前', '契約の種類', '満期になる日', '対応の状態', '担当の募集人'], stateCol: 3, rows: [
    ['佐藤商店（屋号での契約あり）', '店舗の火災保険と賠償責任保険', '二〇二七年一月十五日の満期です', '更新の案内をまだ出していない', '第一営業課の鈴木主任が担当中'].map((s) => s.slice(0, 14)), ['高橋製作所（工場と倉庫の分）', '機械設備の保険と休業の補償', '二〇二七年一月二十日が満期日', '見積もりを提出して返事を待つ', '第一営業課の田中係長が担当中'].map((s) => s.slice(0, 14)),
    ['山田運送（車両十二台の契約）', '自動車保険の車両一括の契約', '二〇二七年二月一日が満期の日', '契約の更新の手続きまで済んだ', '第二営業課の伊藤さんが担当中'].map((s) => s.slice(0, 14)), ['中村さま（個人の住宅の契約）', '住宅の火災保険と地震の保険', '二〇二七年二月十日が満期の日', '更新の案内をまだ出していない', '第二営業課の渡辺さんが担当中'].map((s) => s.slice(0, 14)),
    ['小林農園（温室と農機具の分）', '農業用の施設と機具の保険分', '二〇二七年三月五日が満期の日', '来月になったら案内を送る予定', '第一営業課の鈴木主任が担当中'].map((s) => s.slice(0, 14)), ['加藤医院（建物と什器の契約）', '医療施設の賠償責任の保険分', '二〇二七年三月九日が満期の日', '契約の更新の手続きまで済んだ', '第二営業課の伊藤さんが担当中'].map((s) => s.slice(0, 14)),
  ] } },
  { kind: 'talk', data: 'plain', title: '予約の問い合わせ', touch: 'この返事を送る', mock: { from: '宿泊のお客さま', message: '1 月 10 日に大人 2 人と子ども 1 人で泊まれますか。子どもは卵アレルギーがあります。', draft: '1 月 10 日は和室にお泊まりいただけます。お子さまのお食事は、卵を使わない献立でご用意いたします。', refs: ['1/10 の空室', '卵なしの献立'] } },
  { kind: 'talk', data: 'max', title: '保守の問い合わせへの返事', touch: '一文足して返信する', mock: { from: '利用企業の情報担当者', message: '昨日の夕方から受注の画面を開くと読み込みが終わらず、注文の登録ができません。月末の締めがあるので、急ぎの対応を願います。', draft: 'ご不便をおかけしております。昨日の夕方に行った更新が原因と分かり、本日の正午までに元の版へ戻します。それまでは、以前の入力画面から注文を登録してお待ちください。', refs: ['昨日の更新の作業記録一式', '同じ症状への過去の対応票', '月末の締めの作業の手順書'] } },
  { kind: 'sheet', data: 'plain', title: '指導計画の作成', touch: '宿題の量を減らす', mock: { doc: '個別指導計画書', fields: [
    { label: '生徒', value: '中学 2 年 A さん' }, { label: '科目', value: '数学（週 2 回）' }, { label: '目標', value: '一次関数の文章題を解く' }, { label: '宿題', value: '1 日 20 分、計算を 10 問' }, { label: '次の面談', value: '1 月 16 日（土）' },
  ] } },
  { kind: 'sheet', data: 'max', title: '葬儀のお見積もりの作成', touch: '返礼品の数を減らす', mock: { doc: '家族葬儀一式のお見積もり明細', fields: [
    { label: 'ご依頼主のご氏名', value: '佐藤花子さま（故人さまのご長女さま）' }, { label: 'ご利用の式場の名', value: '中央会館の二階にある小ホールをご利用' }, { label: 'お通夜の日時の欄', value: '十二月二十八日の月曜日の午後六時から' },
    { label: '告別式の日時の欄', value: '十二月二十九日の火曜日の午前十時から' }, { label: '参列の人数の見込', value: 'ご親族さまを中心に三十名ほどの見込み' }, { label: 'お支払いのご方法', value: '葬儀のあと十日以内に銀行振込でお支払' },
  ], lines: [
    { name: '祭壇と生花の飾り付け一式の分', qty: 1, price: 1280000, amount: 1280000 }, { name: '会葬の御礼状と返礼品のご用意', qty: 1200, price: 12800, amount: 15360000 }, { name: '通夜ぶるまいのお料理とお飲物', qty: 30, price: 6500, amount: 195000 }, { name: '寝台車と霊柩車の運行と人員分', qty: 2, price: 48000, amount: 96000 },
  ], total: 16931000 } },
  { kind: 'sensor', data: 'plain', title: '冷蔵庫の温度', touch: '設定を 2 度下げる', mock: { gauges: [{ name: '冷蔵 1 号', value: 4.1, unit: '℃', low: 1, high: 8 }, { name: '冷蔵 2 号', value: 7.6, unit: '℃', low: 1, high: 8 }, { name: '冷凍庫', value: -21.5, unit: '℃', low: -26, high: -17 }], trend: [4.2, 4.4, 4.3, 4.9, 5.6, 5.8, 6.5, 7.1, 7.6], alert: '冷蔵 2 号の扉を見てください' } },
  { kind: 'sensor', data: 'max', title: '排水と水槽の水位の見守', touch: '排水ポンプを動かす', mock: { gauges: [{ name: '第一沈殿槽の水位計測', value: 1840, unit: 'ミリメートル', low: 1200, high: 2400 }, { name: '第二沈殿槽の水位計測', value: 2385, unit: 'ミリメートル', low: 1200, high: 2400 }, { name: '放流水の水素イオン値', value: 7.2, unit: 'ｐＨの測定値', low: 5.8, high: 8.6 }, { name: '送水ポンプの吐出圧力', value: 0.21, unit: 'メガパスカル', low: 0.2, high: 0.45 }], trend: [1650, 1690, 1720, 1880, 1960, 1940, 2050, 2170, 2230, 2290, 2340, 2385], alert: '第二沈殿槽の水位が三十分ほどで上限を超える見込み' } },
  { kind: 'timeline', data: 'plain', title: '利用者さんの記録', touch: '今日の記録を足す', mock: { subject: 'B さん（要介護 2）', events: [
    { date: '12/22', title: '入浴', detail: '体温 36.5 度。湯船に 5 分' }, { date: '12/23', title: '昼食', detail: '主食 8 割、副菜は全量' }, { date: '12/24', title: '歩行訓練', detail: '手すりで 20 m を 2 往復' }, { date: '12/26', title: '家族へ連絡', detail: '年末の外泊は 30 日から' },
  ] } },
  { kind: 'timeline', data: 'max', title: '建設機械の整備の記録簿', touch: '今回の整備を書き足す', mock: { subject: '油圧ショベル中型の七号機です', events: [
    { date: '26/12/25', title: '作動油の漏れを止める部品交換', detail: 'ブームの根元の継ぎ手に漏れがあり、部品を交換済み' }, { date: '26/10/08', title: '年に一度の特定自主検査を実施', detail: '検査の標章を貼り替え、記録の写しを事務所へ送った' }, { date: '26/08/19', title: '冷房の効きが弱くガスを補充中', detail: '補充の後も様子を見るよう、現場の責任者へ伝え済み' },
    { date: '26/06/02', title: '足まわりの履帯の張りを調整中', detail: '左側の張りがゆるく、基準の範囲に入るまで締め直し' }, { date: '26/04/11', title: 'エンジンの潤滑油とろ過器交換', detail: '稼働の時間が五百時間に達したため、まとめて交換済' }, { date: '26/01/20', title: '貸し出しから戻った後の全洗浄', detail: '操作レバーの傷みを見つけ、握りの部分だけ取り替え' },
  ] } },
  { kind: 'margin', data: 'plain', title: '1台ごとの収支表', touch: '高速代を運賃に足す', mock: { unit: '万円', parts: ['人件費', '燃料と高速', '車両と修理'], rows: [
    { name: '甲号車 大型', sales: 140, costs: [50, 41, 22] }, { name: '乙号車 大型', sales: 112, costs: [44, 50, 25], note: '高速代は自社持ち' }, { name: '丙号車 4t', sales: 90, costs: [37, 22, 16] }, { name: '丁号車 2t', sales: 58, costs: [30, 12, 12], note: '修理の月' },
  ] } },
  { kind: 'margin', data: 'max', title: '取引先と品目の採算の表', touch: '二つの単価を見直す', mock: { unit: '円/t', parts: ['採掘と運搬賃', '破砕と選別賃', '積込と諸経費'], rows: [
    { name: '北町の舗装工事の路盤材', sales: 14500, costs: [5200, 4100, 2300], note: '月に一万二千四百トン' }, { name: '生コン工場向け砕砂の細', sales: 15500, costs: [5200, 18700, 2300], note: '選別の手間が大きい品' }, { name: '生コン工場向け砕石の粗', sales: 17500, costs: [5200, 6800, 2300], note: '月に一万一千五百トン' },
    { name: '南町の宅地造成の埋戻材', sales: 11900, costs: [5200, 4100, 2300], note: '残りが薄い値段の契約' }, { name: '合材工場向けの単粒度品', sales: 19500, costs: [5200, 7700, 0], note: '積込は先方の手配です' }, { name: '庭園用の玉石を選んだ品', sales: 28800, costs: [6200, 12700, 2300], note: '春と秋だけの注文です' },
  ] } },
];

interface Press<K extends MockKind> { idle: string; say: string; touch?: string; change?(mock: MockData[K]): void; notice?: Pick<Notice, 'to' | 'text'>; doc?: Doc }
type Presses<K extends MockKind> = { plain: Press<K>; max: Press<K> } & Record<string, Press<K>>;
/** 押した後。change は、押す前の中身の写しを書き換える。plain と max のほかは、普通の例を使った端の形（?case=board-hop など） */
const PRESS: { [K in MockKind]: Presses<K> } = {
  board: {
    plain: { idle: '水曜の雨で、木曜は畑に入れません', say: '木曜の 2 件を金曜へずらし、組に知らせました', notice: { to: '畑の組', text: '水曜の雨で、防除と第 3 圃場は金曜からに変わりました' }, change(m) { m.rows[1].bars[2].from = 4; m.rows[3].bars[1].from = 4; } },
    max: { idle: '休憩が足りない乗務員がいて、午後の便がこのままでは出せません', say: '郊外の巡回を短くし、共同配送の午後便を一時間あとへ動かしました', notice: { to: '冷凍車の乗務員お二人', text: '休憩を十一時から取ってください。郊外の巡回は十三時に始まり、店の数は二つ減ります' }, change(m) { m.rows[1].bars[1] = { from: 3, span: 1, label: '休憩を一時間とる', state: 'plan' }; m.rows[1].bars[2] = { from: 5, span: 3, label: '郊外の店舗を巡回', state: 'plan' }; m.rows[0].bars[3].from = 5; } },
    hop: { touch: '代わりを入れる', idle: '第 2 圃場の人が、木曜に来られません', say: '防除をハウス A の人に頼みました', change(m) { m.rows[2].bars[1].from = 5; m.rows[2].bars.push({ ...m.rows[1].bars.pop()!, span: 1 }); m.rows[2].bars.at(-1)!.from = 3; } },
    row: { touch: '応援を呼ぶ', idle: '木曜の人手が足りません', say: '応援の 1 人が、定植に入りました', change(m) { m.rows.push({ name: '応援の人', bars: [{ from: 2, span: 2, label: '定植の手伝い', state: 'plan' }] }); m.rows[0].bars[1].label = '定植（2 人）'; } },
  },
  match: {
    plain: { idle: '薄力粉が 2 袋足りません', say: '不足の 2 袋は、明日の朝に届きます', notice: { to: '製粉会社', text: '薄力粉 25kg が 2 袋不足です。明日の朝の便でお願いします' }, change(m) { m.rows[1].right = 30; } },
    max: { idle: '始まりの日と保険料の二か所が申込書と登録で食い違っています', say: '登録の二か所を申込書どおりに直し、六項目がすべて一致しました', change(m) { m.rows[1].right = m.rows[1].left; m.rows[2].right = m.rows[2].left; } },
    bell: { touch: '仕入先に確かめる', idle: '薄力粉の数だけが違います', say: '違う 1 行だけを、仕入先に尋ねました', notice: { to: '製粉会社', text: '薄力粉が発注 30 に対し納品 28 です。残りの予定を教えてください' } },
  },
  capture: {
    plain: { idle: '確かめるのは「気になる点」だけです', say: '眠りの様子を書き足し、記録に入れました', change(m) { m.fields[3].value = '夜中に 2 回目が覚める'; } },
    max: { idle: '注文書の六つの欄を読み取りました。納品先だけ確かめてください', say: '納品先を裏口から正面へ直し、売り場の佐藤さんへ返事をしました', notice: { to: '精肉売り場の佐藤さん', text: 'ご注文を受けました。三十パックを十二月二十八日の朝八時までに正面の入り口へ届けます' }, change(m) { m.fields[3].value = '駅前通り店の正面にある入り口の前まで'; } },
    more: { touch: '家族の欄を足す', idle: '家族への連絡が、まだ入っていません', say: '「家族へ」の欄が 1 つ増えました', change(m) { m.fields.push({ label: '家族へ', value: '眠りの様子を電話で' }); } },
  },
  stock: {
    plain: { idle: '2 品が、最低の数を下回っています', say: '足りない 2 品を注文し、明日届きます', notice: { to: '部品商', text: 'ブレーキパッド 6 組とバッテリー 4 個を、明日の便でお願いします' }, change(m) { Object.assign(m.rows[1], { now: 9, out: '1 月下旬' }); Object.assign(m.rows[4], { now: 6, out: '1 月中旬' }); } },
    max: { idle: '冷凍えびと鶏もも肉の二品が、最低の数を大きく下回っています', say: '二品の発注が済み、明日の朝の便で冷凍庫と冷蔵庫に入ります', notice: { to: '食材の卸売会社の担当', text: '冷凍むきえびを五千九百五十パック、鶏もも肉を百八十四ふくろ、明日の朝にください' }, change(m) { Object.assign(m.rows[1], { now: 7200, out: '一月の十九日ごろまで' }); Object.assign(m.rows[3], { now: 270, out: '年明けの五日の朝まで' }); } },
    less: { touch: '2 個使う', idle: 'オイルフィルターは足りています', say: '2 個を使い、残りは 22 個です', change(m) { m.rows[0].now = 22; } },
  },
  inspect: {
    paper: { touch: '点検の報告書を作る', idle: 'ロープの伸びが、交換の目安に近づいています', say: '点検の報告書が 1 枚できました', doc: { title: '昇降機 点検報告書', lines: [{ label: '対象', value: '貨物用エレベーター' }, { label: '注意', value: 'ロープの伸び 2.8%' }] } },
    plain: { idle: 'ロープの伸びが、交換の目安に近づいています', say: 'ロープを替え、伸びは 0.1% に戻りました', change(m) { m.items[2] = { name: 'ロープの伸び', value: '0.1%', result: '良' }; } },
    max: { idle: 'タイヤの溝が足りず、潤滑油も下限に近いので出庫できません', say: 'タイヤを替えて潤滑油を足したので、三号車は予定の時刻に出ます', notice: { to: '運行の管理者の田中', text: '三号車のタイヤ交換と油の補充が終わりました。九時の便は予定どおりに出発できます' }, change(m) { m.items[1] = { ...m.items[1], value: '新品で八・五ミリの溝', result: '良' }; m.items[3] = { ...m.items[3], value: '上限の線まで補充した', result: '良' }; } },
    bell: { touch: '修理を頼む', idle: 'ロープの伸びに注意が 1 件あります', say: '保守の会社に、交換を頼みました', notice: { to: '保守の会社', text: '貨物用エレベーターのロープが 2.8% 伸びています。交換をお願いします' } },
  },
  forecast: {
    plain: { idle: '晴れの日の人数で見込んでいます', say: '雨の分を引くと、火曜は 131 人です', change(m) { m.forecast = [null, null, null, null, null, null, null, 152, 131, 188]; m.note = '雨の日は、来店が 2 割ほど減ります'; } },
    max: { idle: '午後三時ごろに、契約の上限をこえるおそれがある見込みです', say: '空調を一段しぼると、午後三時の山は十一万八千まで下がります', notice: { to: '工場の空調の担当の方', text: '午後二時から四時まで、事務所と倉庫の空調を一段しぼってください。上限の手前で収まります' }, change(m) { m.forecast = [96800, 105900, 111200, 119700, 111500, 120100, 117400, 118100, 115300, 114900, 119200, 108300]; m.note = '午後三時ごろの山が低くなり契約の上限の内側です'; } },
    swap: { touch: '部門別に見る', idle: '今期は、全社で 1,240 人の見込みです', say: '店ごとの来店の見込みに分けました', change(m) { m.labels = ['駅前', '本町', '南口', '港町', '空港']; m.actual = [820, 640, 710, 380, 560]; m.forecast = [1010, 790, 930, 420, 740]; m.note = '一番伸びるのは南口店です'; } },
  },
  map: {
    plain: { idle: 'C 病院に、10 時までに着けません', say: 'B 倉庫より先に回り、10 時に間に合います', notice: { to: 'C 病院', text: '本日の回収は 9 時 30 分ごろに伺います' }, change(m) { const [c] = m.points.splice(3, 1); m.points.splice(2, 0, { ...c, state: 'plan', note: '9:30 に着く' }); } },
    max: { idle: '車止めの倒れと、警報器の電池切れの二か所に、注意があります', say: '警備の二人が向かい、車止めを起こして警報器の電池を替えました', notice: { to: '巡回の警備員のお二人', text: '地下駐車場の車止めと、荷さばき場の奥の警報器の電池を、十五時までに直してください' }, change(m) { Object.assign(m.points[1], { state: 'done', note: '車止めを元の所に起こした' }); Object.assign(m.points[5], { state: 'done', note: '警報器の電池を取り替えた' }); } },
    add: { touch: '急な回収を入れる', idle: '車は A 工場にいます', say: '近くの D 商店を、次に入れました', change(m) { m.points.splice(2, 0, { name: 'D 商店', x: 40, y: 62, state: 'plan', note: '古紙 5 束' }); } },
    move: { touch: '今の場所を見る', idle: '車は B 倉庫へ向かっています', say: 'B 倉庫を出て、C 病院へ向かっています', change(m) { m.route = false; m.points[1].state = 'done'; Object.assign(m.points[2], { x: 60, y: 30, state: 'now', note: '9:20 に出発' }); } },
  },
  ledger: {
    plain: { idle: 'D 棟 202 の期限まで、あと 20 日です', say: '入居の方に、更新の案内を送りました', notice: { to: 'D 棟 202 の方', text: '契約の更新の時期です。続けて住まれるか、1 月 10 日までにお返事ください' }, change(m) { m.rows[4][3] = '案内を送った'; m.rows[4][2] = '1/10 返事の期限'; } },
    max: { idle: '更新の案内をまだ出していない契約が、二件そのままになっています', say: '佐藤商店と中村さまの二件に、更新の案内と申込書を送りました', notice: { to: '佐藤商店の佐藤花子様', text: '火災保険が一月十五日で満期です。同じ内容で続ける申込書をお送りしたので、ご覧ください' }, change(m) { m.rows[0][3] = '更新の案内と申込書を送った'; m.rows[3][3] = '更新の案内と申込書を送った'; } },
    sort: { touch: '急ぐ順に並べる', idle: '届いた順に並んでいます', say: '急ぐ 2 件が、上に来ました', change(m) { const r = m.rows; m.rows = [r[4], r[2], r[0], r[1], r[3]]; } },
    cut: { touch: '空きだけ見る', idle: '5 部屋を並べています', say: '入居者を探している 2 部屋だけです', change(m) { m.rows = [m.rows[0], m.rows[2]]; } },
    cols: { touch: '費用の中身を見る', idle: '賃料と次の動きを並べています', say: '広告費と、残る金額が出ました', change(m) { m.cols = ['物件', '賃料', '広告費', '残る額', '状態']; m.stateCol = 4; m.rows = m.rows.map((r, i) => [r[0], r[1], `${8 + i},000 円`, `${52 + i * 3},000 円`, r[3]]); } },
  },
  talk: {
    plain: { idle: '返事の下書きができています', say: '宿泊のお客さまに、返事を送りました', notice: { to: '宿泊のお客さま', text: '1 月 10 日は和室にお泊まりいただけます。お食事は卵を使いません' } },
    max: { idle: '更新の記録と過去の対応をもとに、返事の下書きができています', say: 'おわびの一文を足して、返事を情報担当者へ送りました', notice: { to: '利用企業の情報担当者', text: '正午までに元の版へ戻します。それまでは、以前の入力画面から注文を登録してください' }, change(m) { m.draft = 'ご不便をおかけし、おわびいたします。昨日の夕方に行った更新が原因と分かり、本日の正午までに元の版へ戻します。それまでは、以前の入力画面から登録してお待ちください。'; } },
    english: { touch: '英語にして送る', idle: '日本語の下書きができています', say: '英語の返事を送りました', change(m) { m.draft = 'We have a tatami room for you on January 10. We will prepare egg-free meals for your child.'; } },
  },
  sheet: {
    plain: { idle: '宿題が多く、続かない日があります', say: '宿題を 1 日 10 分にして、作り直しました', notice: { to: 'A さんの保護者', text: '宿題を 1 日 10 分に減らしました。新しい計画書をご覧ください' }, change(m) { m.fields[3].value = '1 日 10 分、計算を 5 問'; } },
    max: { idle: '参列の人数が三十名に決まり、返礼品の数が多すぎる見積もりです', say: '返礼品を千二百から百に減らし、合計が三百万円を下回りました', notice: { to: 'ご長女の佐藤花子さま', text: 'お見積もりを直しました。返礼品を百に減らし、合計は二百八十五万一千円になりました' }, change(m) { Object.assign(m.lines![1], { qty: 100, amount: 1280000 }); m.total = 2851000; m.fields[4].value = 'ご親族さまだけの三十名ちょうどに決定'; } },
    line: { touch: '送り状も出す', idle: '計画書だけができています', say: '計画書に、教材の代金が付きました', change(m) { m.doc = '計画書と教材のご案内'; m.lines = [{ name: '計算ドリル', qty: 1, price: 880, amount: 880 }]; m.total = 880; } },
  },
  sensor: {
    plain: { idle: '冷蔵 2 号が、上限の 8℃ に近づいています', say: '設定を下げ、冷蔵 2 号は 4.8℃ です', change(m) { m.gauges[1].value = 4.8; m.trend = [4.4, 4.3, 4.9, 5.6, 5.8, 6.5, 7.1, 7.6, 4.8]; m.alert = '冷蔵 2 号は、範囲の中に戻りました'; } },
    max: { idle: '第二沈殿槽の水位が、あと三十分ほどで上限をこえる見込みです', say: '排水ポンプを動かし、第二沈殿槽の水位は千九百まで下がりました', notice: { to: '夜勤の排水処理の担当', text: '第二沈殿槽の水位が上限に近づいたので、排水ポンプを動かしました。十分後に見てください' }, change(m) { m.gauges[1].value = 1900; m.gauges[3].value = 0.32; m.trend = [...m.trend, 2300, 2120, 1900]; m.alert = '第二沈殿槽の水位が下がり、上限まで五百の余裕がある'; } },
    bell: { touch: '当番に知らせる', idle: '冷蔵 2 号が 7.6℃ まで上がりました', say: '当番の人に、扉の確認を頼みました', notice: { to: '今夜の当番', text: '冷蔵 2 号が 7.6℃ です。扉が閉まっているか見てください' } },
  },
  timeline: {
    plain: { idle: '今日の記録は、まだありません', say: '今日の入浴の記録が、一番上に入りました', change(m) { m.events.push({ date: '12/27', title: '入浴', detail: '体温 36.4 度。湯船に 7 分' }); } },
    max: { idle: '漏れを直した後の、試運転の記録がまだ入っていない整備の記録です', say: '試運転の記録が加わり、七号機は明日から貸し出せるようになりました', notice: { to: '貸し出しの窓口の担当', text: '油圧ショベル七号機の試運転が終わりました。漏れは無く、明日の朝から貸し出しができます' }, change(m) { m.events.unshift({ date: '26/12/26', title: '試運転で漏れが無いことを確認', detail: '一時間の試運転をして、継ぎ手と油の量に変わりなし' }); } },
    edit: { touch: '家族の返事を足す', idle: '家族の返事を待っています', say: '外泊の日が、31 日に変わりました', change(m) { m.events[3].detail = '年末の外泊は 31 日から'; } },
  },
  margin: {
    plain: { idle: '乙号車は高速代がかさみ、今月 7 万円の赤字です', say: '高速代 12 万円を足した案なら、5 万円残ります', change(m) { Object.assign(m.rows[1], { sales: 124, note: '高速代を足した案' }); } },
    max: { idle: '砕砂は一万円を超える赤字で、宅地向けの埋戻材も残りが薄いままです', say: '砕砂と埋戻材の単価を見直し、二品とも一割より多く残る案にしました', notice: { to: '生コン工場の仕入の方', text: '来月からの砕砂の単価を見直したいので、案をお送りします。ご都合のよい日をお知らせください' }, change(m) { Object.assign(m.rows[1], { sales: 29500, note: '来月からの値上げの案' }); Object.assign(m.rows[3], { sales: 13500, note: '値段を見直した後の案' }); } },
    note: { touch: '売る車を選ぶ', idle: '丁号車は、残りが少ない月が続いています', say: '丁号車を、売る候補に選びました', change(m) { m.rows[3].note = '売る候補'; } },
    cost: { touch: '運び方を変える', idle: '乙号車は、費用が運賃を超えています', say: '下道にすると、乙号車は 9 万円残ります', change(m) { m.rows[1].costs[1] = 34; } },
  },
};

function pressed<K extends MockKind>(sample: Sample & { kind: K; mock: MockData[K] }, press: Press<K>): Sample {
  const mock = structuredClone(sample.mock);
  press.change?.(mock);
  return { ...sample, touch: press.touch ?? sample.touch, idle: press.idle, after: { say: press.say, mock: press.change && mock, notice: press.notice && { ...press.notice, button: '了解', back: `${press.notice.to}が見ました` }, doc: press.doc } } as Sample;
}
/** 端の形。[kind, 名前] の一覧（検査の x が使う） */
export const EXTRA = Object.entries(PRESS).flatMap(([kind, all]) => Object.keys(all).filter((k) => k !== 'plain' && k !== 'max').map((k) => [kind, k] as const));

/** ?case= の 1 つ。業種 id-番号なら本物の画面（../../../src/pages/dxmap/cases）、kind-名前なら端の形 */
async function pick(id: string): Promise<Sample> {
  const [, name, tail] = id.match(/^(.+)-([^-]+)$/)!;
  const base = BASE.find((s) => s.kind === name && s.data === 'plain');
  if (base) return pressed(base, PRESS[base.kind][tail] as Press<MockKind>);
  const files = import.meta.glob<Pick<IndustryCases, 'screens'>>('../../../src/pages/dxmap/cases/*.json', { import: 'default' });
  const { screens } = await files[`../../../src/pages/dxmap/cases/${name}.json`]();
  return { ...(screens.find((s) => s.id === id) as CaseScreen), data: 'plain' };
}

const q = new URLSearchParams(location.search), id = q.get('case');
/** &old は、after の無い画面（押すと見せ場が動く）にする */
export const SAMPLES: Sample[] = id ? [await pick(id)] : q.has('old') ? BASE : BASE.map((s) => pressed(s, PRESS[s.kind][s.data] as Press<MockKind>));
