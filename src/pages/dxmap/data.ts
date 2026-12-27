/* DX マップの業種の一覧。業種の中身（業務と画面の例）は content.ts が、業種に入るときに読む */

export const GROUPS = ['つくる・運ぶ', '売る・貸す・つなぐ', '会社を支える', '暮らし・人'] as const;
export const PER_GROUP = 6;

/** id は、模型（src/assets/dxmap/<id>.*.glbz）と中身（cases/<id>.json）のファイル名と同じ */
export interface Industry { id: string; name: string; /** オウバースの開発案件がある（試作・開発中を含む）。球に印が付く */ dev?: true }

/** 並びはここだけで決める。番号・一覧・目盛り・軌道（1 まとまり 6 業種 = 1 つの軌道）は、どれもこの順から出す。
    まとまりを越えて動かしたときは、design-proposals/_tools/dxmap-place.mjs で球の角度を探し直す */
export const INDUSTRIES: readonly Industry[] = [
  { id: 'agriculture', name: '農林水産業' },
  { id: 'mining', name: '鉱業・採石業' },
  { id: 'construction', name: '建設・工事業', dev: true },
  { id: 'manufacturing', name: '製造業', dev: true },
  { id: 'utilities', name: '電気・ガス・水道業' },
  { id: 'logistics', name: '運輸・交通・物流業', dev: true },

  { id: 'wholesale', name: '卸売業', dev: true },
  { id: 'retail', name: '小売業', dev: true },
  { id: 'automotive', name: '自動車販売・整備業', dev: true },
  { id: 'realestate', name: '不動産業' },
  { id: 'rental', name: 'リース・レンタル業', dev: true },
  { id: 'it', name: '情報通信・IT業' },

  { id: 'media', name: '広告・制作・メディア業', dev: true },
  { id: 'finance', name: '金融・保険業' },
  { id: 'professional', name: '士業・専門サービス業' },
  { id: 'staffing', name: '人材・業務受託業' },
  { id: 'facility', name: '施設管理・警備業' },
  { id: 'recycling', name: '廃棄物・リサイクル業' },

  { id: 'food', name: '飲食・給食業' },
  { id: 'hotel', name: '宿泊・観光・レジャー業' },
  { id: 'medical', name: '医療・薬局業' },
  { id: 'care', name: '介護・福祉・保育業' },
  { id: 'education', name: '教育・学習支援業' },
  { id: 'life', name: '生活関連・冠婚葬祭業', dev: true },
];

/** 01〜24 の番号 */
export const numberOf = (index: number) => String(index + 1).padStart(2, '0');

/** 手のひらの版で、最初に手前へ出す業種（建設・工事業） */
export const FIRST = 2;
