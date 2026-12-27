import type { Which } from '../../three/dxmap/gate';
import { captionOf } from './dial';
import './ring.css';

/** 読み込みの盤の入れ物。絵は dial.ts が canvas に描く。出す・満たすは、gate.ts が html の属性で決める */
export const Ring = ({ which }: { which: Which }) => (
  <div className="dxm-gate" data-which={which} role="progressbar" aria-label="読み込んでいます" aria-valuemin={0} aria-valuemax={100} style={{ '--c': captionOf(which).toFixed(4) } as React.CSSProperties}>
    <p aria-hidden="true">読み込んでいます</p>
  </div>
);
