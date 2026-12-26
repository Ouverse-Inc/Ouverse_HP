import type { Mock } from '../../../src/pages/dxmap/mocks/types';

/** plain: 普通の例。max: 字数・行数が上限いっぱい（validate.mjs の上限） */
export type Sample = Mock & { data: 'plain' | 'max'; title: string; touch: string };

export const SAMPLES: Sample[] = [
  { kind: 'board', data: 'plain', title: '作業の割り当て表', touch: '雨の日にずらす', mock: { unit: '日', cols: ['月', '火', '水', '木', '金', '土'], rows: [
    { name: '第 1 圃場', bars: [{ from: 0, span: 2, label: '畝立て', state: 'done' }, { from: 2, span: 2, label: '定植', state: 'plan' }] },
    { name: '第 2 圃場', bars: [{ from: 1, span: 1, label: '追肥', state: 'now' }, { from: 2, span: 1, label: '雨の予報', state: 'warn' }, { from: 3, span: 2, label: '防除', state: 'plan' }] },
    { name: 'ハウス A', bars: [{ from: 0, span: 3, label: '収穫', state: 'now' }, { from: 4, span: 1, label: '出荷', state: 'plan' }] },
    { name: 'トラクター', bars: [{ from: 0, span: 2, label: '第 1 圃場', state: 'done' }, { from: 3, span: 2, label: '第 3 圃場', state: 'plan' }] },
  ] } },
  { kind: 'board', data: 'max', title: '乗務員と車両の割り当て表', touch: '組み直した表を配る', mock: { unit: '時間', cols: ['8 時', '9 時', '10 時', '11 時', '12 時', '13 時', '14 時', '15 時', '16 時', '17 時'], rows: [
    { name: '冷凍四トン車一号', bars: [{ from: 0, span: 1, label: '倉庫積み込み作業', state: 'done' }, { from: 1, span: 1, label: '北側市場への配送', state: 'now' }, { from: 2, span: 1, label: '店舗へ追加の納品', state: 'plan' }, { from: 4, span: 2, label: '共同配送の午後便', state: 'plan' }, { from: 7, span: 3, label: '翌日の分の積込み', state: 'plan' }] },
    { name: '冷凍四トン車二号', bars: [{ from: 0, span: 3, label: '南側の店舗を巡回', state: 'now' }, { from: 3, span: 1, label: '休憩の時間が不足', state: 'warn' }, { from: 4, span: 5, label: '郊外の店舗を巡回', state: 'plan' }] },
    { name: '平車の十トン一号', bars: [{ from: 0, span: 10, label: '長距離の幹線輸送', state: 'now' }] },
    { name: '平車の十トン二号', bars: [{ from: 0, span: 2, label: '車検前の車両点検', state: 'warn' }, { from: 2, span: 1, label: '鋼材の引き取り便', state: 'plan' }, { from: 3, span: 1, label: '鋼材を現場へ納品', state: 'plan' }, { from: 4, span: 1, label: '鋼材の返却と回収', state: 'plan' }] },
    { name: '軽貨物の応援車両', bars: [{ from: 1, span: 1, label: '緊急の部品の配送', state: 'done' }, { from: 8, span: 2, label: '書類と伝票の回収', state: 'plan' }] },
    { name: '予備の代替の車両', bars: [{ from: 5, span: 1, label: 'タイヤの交換作業', state: 'plan' }, { from: 9, span: 1, label: '洗車と給油の作業', state: 'plan' }] },
  ] } },
  { kind: 'match', data: 'plain', title: '納品書の照らし合わせ', touch: '発注と照らす', mock: { left: '発注書', right: '納品書', rows: [
    { item: '上白糖 20kg', left: 12, right: 12 }, { item: '薄力粉 25kg', left: 30, right: 28 }, { item: 'サラダ油 16kg', left: 8, right: 8 }, { item: '食塩 25kg', left: 4, right: 4 },
  ] } },
  { kind: 'match', data: 'max', title: '申込書と契約内容の照合', touch: '申込書と照らし合わす', mock: { left: '申込書の記入内容です', right: '契約システムの登録値', rows: [
    { item: 'ご契約者さまの氏名の表記', left: '佐藤花子（旧姓での記入あり）', right: '佐藤花子（旧姓での記入あり）' }, { item: '保険期間の始まりの年月日', left: '2026年11月10日から', right: '2026年11月01日から' },
    { item: '一年あたりの保険料の合計', left: 1284000, right: 1248000 }, { item: '保険金の受取人のお名前欄', left: '配偶者さまお一人だけのご指定', right: '配偶者さまお一人だけのご指定' },
    { item: '特約の付け方と日数の上限', left: '入院六十日型の特約つきの契約', right: '入院六十日型の特約つきの契約' }, { item: '払込方法と口座振替の日付', left: '毎月二十七日の口座振替で払い', right: '毎月二十七日の口座振替で払い' },
  ] } },
  { kind: 'capture', data: 'plain', title: '往診の記録', touch: '声から書き起こす', mock: { source: '音声', sourceText: '血圧 128 の 76、体温 36.4 度。食欲あり、夜の眠りが浅いとのこと', fields: [
    { label: '血圧', value: '128／76' }, { label: '体温', value: '36.4 度' }, { label: '食欲', value: 'あり' }, { label: '気になる点', value: '夜の眠りが浅い' },
  ], review: '気になる点' } },
  { kind: 'capture', data: 'max', title: 'ＦＡＸ注文書の読み取り', touch: '注文書の欄を読み取る', mock: { source: 'FAX', sourceText: '国産牛バラ切り落とし二百グラム三十パック、十二月二十八日の午前八時までに納品希望', fields: [
    { label: 'ご注文の商品名欄', value: '国産牛バラ切り落としを二百グラム詰め' }, { label: 'ご注文の数量合計', value: '三十パック（六キログラム）の合計の量' }, { label: '納品希望の日付欄', value: '十二月二十八日の月曜日の午前八時まで' },
    { label: '納品先の店舗名欄', value: '駅前通り店の裏口にある冷蔵庫の前まで' }, { label: '発注の担当者名欄', value: '精肉売り場の主任の佐藤さんからの注文' }, { label: '備考欄の書き込み', value: '欠品のときは前日までに電話で連絡する' },
  ], review: '納品先の店舗名欄' } },
  { kind: 'stock', data: 'plain', title: '部品の在庫', touch: '発注の数を出す', mock: { rows: [
    { name: 'オイルフィルター', now: 24, min: 10, unit: '個', out: '1 月下旬' }, { name: 'ブレーキパッド', now: 3, min: 6, unit: '組', out: '12/29 ごろ' },
    { name: 'エンジンオイル', now: 48, min: 40, unit: 'L', out: '1/8 ごろ' }, { name: 'ワイパーゴム', now: 18, min: 12, unit: '本', out: '1 月中旬' }, { name: 'バッテリー', now: 2, min: 4, unit: '個', out: '12/28 ごろ' },
  ] } },
  { kind: 'stock', data: 'max', title: '食材と消耗品の在庫一覧', touch: '足りない分を発注する', mock: { rows: [
    { name: '業務用サラダ油の一斗缶入', now: 12800, min: 9600, unit: 'ケース', out: '一月の二十日ごろまで' }, { name: '冷凍むきえび特大サイズ品', now: 1250, min: 4800, unit: 'パック', out: '十二月の二十九日ごろ' },
    { name: '持ち帰り容器の深型ふた付', now: 24000, min: 12000, unit: 'セット', out: '二月の上旬の終わり迄' }, { name: '国産の鶏もも肉二キロ詰め', now: 86, min: 180, unit: 'ふくろ', out: '明日の昼の仕込みまで' },
    { name: '食器洗浄機用の洗剤詰替え', now: 15, min: 0, unit: 'ボトル', out: '一月の末日の夕方まで' }, { name: '使い捨て手袋のＭサイズ品', now: 640, min: 600, unit: 'ハコ入', out: '一月の六日の昼ごろ迄' },
  ] } },
  { kind: 'inspect', data: 'plain', title: '朝の設備点検', touch: '点検の結果を見る', mock: { target: '貨物用エレベーター', items: [
    { name: '扉の開閉', value: '異音なし', result: '良' }, { name: '停止の位置', value: '4 mm', result: '良' }, { name: 'ロープの伸び', value: '2.8%', result: '注意' }, { name: '非常通話', value: 'つながる', result: '良' }, { name: '照明', value: '点灯', result: '良' },
  ] } },
  { kind: 'inspect', data: 'max', title: '車両の出庫前の点検記録', touch: '点検の結果をまとめる', mock: { target: '大型の貨物自動車三号車と牽引車両', items: [
    { name: '制動装置のブレーキ液の残り量', value: '基準内の七十五ミリ台', result: '良' }, { name: 'タイヤの溝の深さと空気の圧力', value: '残りは二・九ミリだけ', result: '不良' }, { name: '方向指示器と制動灯の点灯具合', value: '左右とも点灯を確認済', result: '良' },
    { name: 'エンジンの潤滑油の量と汚れ方', value: '下限に近い量で黒い色', result: '注意' }, { name: '運転席の計器と警報の表示の灯', value: '警告の表示はないまま', result: '良' }, { name: '荷台の扉と固縛ベルトの傷み方', value: 'ほつれや割れは見えず', result: '良' },
  ] } },
  { kind: 'forecast', data: 'plain', title: '来店の見込み', touch: '来週を予測する', mock: { unit: '人', labels: ['月', '火', '水', '木', '金', '土', '日', '月', '火', '水'], actual: [182, 164, 175, 190, 236, 318, 294, null, null, null], forecast: [null, null, null, null, null, null, null, 176, 158, 214], note: '水曜は近くの催しで増える見込み' } },
  { kind: 'forecast', data: 'max', title: '電力の使用量と需要予測', touch: '次の半日分を予測する', mock: { unit: 'キロワット', labels: ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'], actual: [98200, 104500, 112800, 118400, 109600, 121300, null, null, null, null, null, null], forecast: [96800, 105900, 111200, 119700, 111500, 120100, 126400, 128900, 124200, 117800, 121600, 108300], note: '午後三時ごろに契約の上限へ近づく見込みになります' } },
  { kind: 'map', data: 'plain', title: '今日の収集の順番', touch: '順番を決める', mock: { route: true, points: [
    { name: '車庫', x: 8, y: 84, state: 'done', note: '7:30 出発' }, { name: 'A 工場', x: 22, y: 36, state: 'now', note: '廃プラ 2 箱' }, { name: 'B 倉庫', x: 48, y: 14, state: 'plan', note: '段ボール' }, { name: 'C 病院', x: 72, y: 40, state: 'warn', note: '10 時まで' }, { name: '処分場', x: 92, y: 78, state: 'plan', note: '15 時に閉まる' },
  ] } },
  { kind: 'map', data: 'max', title: '見回りの場所と今の様子', touch: '気になる所だけにする', mock: { route: false, points: [
    { name: '正面玄関の受付の横側', x: 0, y: 0, state: 'done', note: '施錠と照明を確認済みです' }, { name: '地下駐車場の入り口側', x: 100, y: 0, state: 'warn', note: '車止めが倒れたまま放置中' }, { name: '北側の非常用階段の下', x: 50, y: 20, state: 'done', note: '障害物が無いことを確認済' },
    { name: '三階の機械室の扉の前', x: 34, y: 52, state: 'now', note: '警備員が見回りをしている' }, { name: '屋上の貯水タンク周り', x: 64, y: 56, state: 'plan', note: '十四時から見回りする予定' }, { name: '東側の荷さばき場の奥', x: 100, y: 100, state: 'warn', note: '警報器の電池が切れる間近' }, { name: '従業員用の通用口の前', x: 0, y: 100, state: 'plan', note: '十五時から見回りする予定' },
  ] } },
  { kind: 'ledger', data: 'plain', title: '募集中の物件', touch: '急ぐ順に並べる', mock: { cols: ['物件', '賃料', '次の動き', '状態'], stateCol: 3, rows: [
    ['A 棟 203', '68,000 円', '12/27 内見', '募集中'], ['B 棟 101', '74,000 円', '審査の結果待ち', '申込あり'], ['C 棟 305', '59,000 円', '写真の撮り直し', '反響なし 30 日'], ['A 棟 402', '71,000 円', '鍵の受け渡し', '契約済み'], ['D 棟 202', '63,000 円', '更新の案内', '期限が近い'],
  ] } },
  { kind: 'ledger', data: 'max', title: '契約の更新と対応の一覧', touch: '更新の近い順に並べる', mock: { cols: ['契約者さまの名前', '契約の種類', '満期になる日', '対応の状態', '担当の募集人'], stateCol: 3, rows: [
    ['佐藤商店（屋号での契約あり）', '店舗の火災保険と賠償責任保険', '二〇二七年一月十五日の満期です', '更新の案内をまだ出していない', '第一営業課の鈴木主任が担当中'].map((s) => s.slice(0, 14)), ['高橋製作所（工場と倉庫の分）', '機械設備の保険と休業の補償', '二〇二七年一月二十日が満期日', '見積もりを提出して返事を待つ', '第一営業課の田中係長が担当中'].map((s) => s.slice(0, 14)),
    ['山田運送（車両十二台の契約）', '自動車保険の車両一括の契約', '二〇二七年二月一日が満期の日', '契約の更新の手続きまで済んだ', '第二営業課の伊藤さんが担当中'].map((s) => s.slice(0, 14)), ['中村さま（個人の住宅の契約）', '住宅の火災保険と地震の保険', '二〇二七年二月十日が満期の日', '更新の案内をまだ出していない', '第二営業課の渡辺さんが担当中'].map((s) => s.slice(0, 14)),
    ['小林農園（温室と農機具の分）', '農業用の施設と機具の保険分', '二〇二七年三月五日が満期の日', '来月になったら案内を送る予定', '第一営業課の鈴木主任が担当中'].map((s) => s.slice(0, 14)), ['加藤医院（建物と什器の契約）', '医療施設の賠償責任の保険分', '二〇二七年三月九日が満期の日', '契約の更新の手続きまで済んだ', '第二営業課の伊藤さんが担当中'].map((s) => s.slice(0, 14)),
  ] } },
  { kind: 'talk', data: 'plain', title: '予約の問い合わせ', touch: '返事を下書きする', mock: { from: '宿泊のお客さま', message: '1 月 10 日に大人 2 人と子ども 1 人で泊まれますか。子どもは卵アレルギーがあります。', draft: '1 月 10 日は和室にお泊まりいただけます。お子さまのお食事は、卵を使わない献立でご用意いたします。', refs: ['1/10 の空室', '卵なしの献立'] } },
  { kind: 'talk', data: 'max', title: '保守の問い合わせへの返事', touch: '返事の下書きをつくる', mock: { from: '利用企業の情報担当者', message: '昨日の夕方から受注の画面を開くと読み込みが終わらず、注文の登録ができません。月末の締めがあるので、急ぎの対応を願います。', draft: 'ご不便をおかけしております。昨日の夕方に行った更新が原因と分かり、本日の正午までに元の版へ戻します。それまでは、以前の入力画面から注文を登録してお待ちください。', refs: ['昨日の更新の作業記録一式', '同じ症状への過去の対応票', '月末の締めの作業の手順書'] } },
  { kind: 'sheet', data: 'plain', title: '指導計画の作成', touch: '計画書を作る', mock: { doc: '個別指導計画書', fields: [
    { label: '生徒', value: '中学 2 年 A さん' }, { label: '科目', value: '数学（週 2 回）' }, { label: '目標', value: '一次関数の文章題を解く' }, { label: '宿題', value: '1 日 20 分、計算を 10 問' }, { label: '次の面談', value: '1 月 16 日（土）' },
  ] } },
  { kind: 'sheet', data: 'max', title: '葬儀のお見積もりの作成', touch: '見積書を自動でつくる', mock: { doc: '家族葬儀一式のお見積もり明細', fields: [
    { label: 'ご依頼主のご氏名', value: '佐藤花子さま（故人さまのご長女さま）' }, { label: 'ご利用の式場の名', value: '中央会館の二階にある小ホールをご利用' }, { label: 'お通夜の日時の欄', value: '十二月二十八日の月曜日の午後六時から' },
    { label: '告別式の日時の欄', value: '十二月二十九日の火曜日の午前十時から' }, { label: '参列の人数の見込', value: 'ご親族さまを中心に三十名ほどの見込み' }, { label: 'お支払いのご方法', value: '葬儀のあと十日以内に銀行振込でお支払' },
  ], lines: [
    { name: '祭壇と生花の飾り付け一式の分', qty: 1, price: 1280000, amount: 1280000 }, { name: '会葬の御礼状と返礼品のご用意', qty: 1200, price: 12800, amount: 15360000 }, { name: '通夜ぶるまいのお料理とお飲物', qty: 30, price: 6500, amount: 195000 }, { name: '寝台車と霊柩車の運行と人員分', qty: 2, price: 48000, amount: 96000 },
  ], total: 16931000 } },
  { kind: 'sensor', data: 'plain', title: '冷蔵庫の温度', touch: '温度の動きを見る', mock: { gauges: [{ name: '冷蔵 1 号', value: 4.1, unit: '℃', low: 1, high: 8 }, { name: '冷蔵 2 号', value: 7.6, unit: '℃', low: 1, high: 8 }, { name: '冷凍庫', value: -21.5, unit: '℃', low: -26, high: -17 }], trend: [4.2, 4.4, 4.3, 4.9, 5.6, 5.8, 6.5, 7.1, 7.6], alert: '冷蔵 2 号の扉を見てください' } },
  { kind: 'sensor', data: 'max', title: '排水と水槽の水位の見守', touch: '一日の動きをたどって', mock: { gauges: [{ name: '第一沈殿槽の水位計測', value: 1840, unit: 'ミリメートル', low: 1200, high: 2400 }, { name: '第二沈殿槽の水位計測', value: 2385, unit: 'ミリメートル', low: 1200, high: 2400 }, { name: '放流水の水素イオン値', value: 7.2, unit: 'ｐＨの測定値', low: 5.8, high: 8.6 }, { name: '送水ポンプの吐出圧力', value: 0.21, unit: 'メガパスカル', low: 0.2, high: 0.45 }], trend: [1650, 1690, 1720, 1880, 1960, 1940, 2050, 2170, 2230, 2290, 2340, 2385], alert: '第二沈殿槽の水位が三十分ほどで上限を超える見込み' } },
  { kind: 'timeline', data: 'plain', title: '利用者さんの記録', touch: '今日の記録を足す', mock: { subject: 'B さん（要介護 2）', events: [
    { date: '12/22', title: '入浴', detail: '体温 36.5 度。湯船に 5 分' }, { date: '12/23', title: '昼食', detail: '主食 8 割、副菜は全量' }, { date: '12/24', title: '歩行訓練', detail: '手すりで 20 m を 2 往復' }, { date: '12/26', title: '家族へ連絡', detail: '年末の外泊は 30 日から' },
  ] } },
  { kind: 'timeline', data: 'max', title: '建設機械の整備の記録簿', touch: '今回の整備を書き足す', mock: { subject: '油圧ショベル中型の七号機です', events: [
    { date: '26/12/25', title: '作動油の漏れを止める部品交換', detail: 'ブームの根元の継ぎ手に漏れがあり、部品を交換済み' }, { date: '26/10/08', title: '年に一度の特定自主検査を実施', detail: '検査の標章を貼り替え、記録の写しを事務所へ送った' }, { date: '26/08/19', title: '冷房の効きが弱くガスを補充中', detail: '補充の後も様子を見るよう、現場の責任者へ伝え済み' },
    { date: '26/06/02', title: '足まわりの履帯の張りを調整中', detail: '左側の張りがゆるく、基準の範囲に入るまで締め直し' }, { date: '26/04/11', title: 'エンジンの潤滑油とろ過器交換', detail: '稼働の時間が五百時間に達したため、まとめて交換済' }, { date: '26/01/20', title: '貸し出しから戻った後の全洗浄', detail: '操作レバーの傷みを見つけ、握りの部分だけ取り替え' },
  ] } },
];
