// ビルドの前に動かす（npm run build の 1 つ目）。/terms と /sns-privacy に埋まっていない値（src/legal/sns-values.js の null）が
// 残っていたら、Netlify の本番のビルドを止める（今公開しているページはそのまま残る）。
// 手元のビルドと Deploy Preview では、知らせるだけで止めない。CONTEXT は Netlify がビルドのときに入れる環境変数。
import { SNS_LEGAL_MISSING } from '../src/legal/sns-values.js';

if (SNS_LEGAL_MISSING.length) {
  console.warn(`/terms・/sns-privacy に埋まっていない値があります: ${SNS_LEGAL_MISSING.join(' ')}（src/legal/sns-values.js）`);
  if (process.env.CONTEXT === 'production') {
    console.error('本番のビルドを止めました。値を埋めてから公開してください。');
    process.exit(1);
  }
}
