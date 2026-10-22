/* シーンの一覧。<StageView scene="…" /> の名前と、作る関数の対応 */

import type { Kit } from '../kit';
import type { SceneApi, SceneHandle, SceneKind } from '../types';
import { buildChat, buildTraining, buildWeb } from './approach';
import { buildContact } from './contact';
import { buildFuture } from './future';
import { buildHero } from './hero';
import { buildData, buildFlow, buildPath } from './services';
import { buildTerrain } from './terrain';

export const BUILDERS: Record<SceneKind, (kit: Kit, api: SceneApi) => SceneHandle> = {
  hero: buildHero,
  data: buildData,
  flow: buildFlow,
  path: buildPath,
  terrain: buildTerrain,
  chat: buildChat,
  training: buildTraining,
  web: buildWeb,
  contact: buildContact,
  future: buildFuture,
  // /identity のページの頭: 地形を橋本市の上から見下ろす構図で固定する
  terrainTop: (kit, api) => buildTerrain(kit, api, { top: true }),
};
