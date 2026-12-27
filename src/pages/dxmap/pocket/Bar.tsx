import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../../components/layout/nav';
import { Logo } from '../../../components/ui/Logo';
import type { Bound } from '../page';
import { Icon } from './parts';

/** 戻る先の名前。name: 画面の例の業種 */
const backTo = (key: Bound['key'], name = ''): Back => ({ of: key === 'industry' ? '中小企業DXマップ' : undefined, ...{ industry: ALL, mine: ALL, find: ALL, same: { to: '戻る', label: '前の場所に戻る' }, listed: { to: '一覧', label: '一覧に戻る' }, screen: { to: '業務の一覧', label: `${name && `${name}の`}業務の一覧に戻る` } }[key] });
const ALL = { to: '全24業種', label: '全24業種に戻る' };
interface Back { /** 広い画面でだけ添える */ of?: string; to: string; label: string }
interface Props {
  /** 今いる段。無ければ入口。HTML に書き込むときは全部を渡し、shell.tsx が 1 つだけ残す */
  at: readonly Bound['key'][];
  name?: string;
  onBack(): void;
  /** 「うちもこれ」の数。0 なら出さない */
  chosen: number;
  onChosen(): void;
  onFind?(): void;
}
/** 上の帯 */
export function Bar({ at, name, onBack, chosen, onChosen, onFind }: Props) {
  return (
    <header className="pk-bar" data-deep={at.length ? '' : undefined}>
      <Link className="pk-logo" to="/" aria-label="株式会社オウバースのトップページ"><Logo /></Link>
      {at.map((key) => { const back = backTo(key, name); return <button key={key} type="button" className="pk-back" data-for={key} aria-label={back.label} onClick={onBack}><Icon is="back" />{back.of && <span>{back.of}</span>}{back.to}</button>; })}
      {chosen > 0 && <button type="button" className="pk-trip" aria-label={`うちもこれに入れた画面 ${chosen}つ`} onClick={onChosen}><Icon is="flag" /><b key={chosen}>{chosen}</b></button>}
      {onFind && <button type="button" className="pk-find" data-for="sky industry mine same" aria-label="画面の例を探す" onClick={onFind}><Icon is="find" /></button>}
      <Link className="pk-cta" to={CONTACT_PAGE_PATH}>相談する</Link>
    </header>
  );
}
