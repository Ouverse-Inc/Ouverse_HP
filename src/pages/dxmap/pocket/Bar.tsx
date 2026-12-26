import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../../components/layout/nav';
import { Logo } from '../../../components/ui/Logo';
import { Icon } from './parts';

interface Props {
  /** 戻る先の名前。無ければ入口 */
  back?: { /** 広い画面でだけ添える */ of?: string; to: string; label: string };
  onBack(): void;
  /** 「うちもこれ」の数。0 なら出さない */
  chosen: number;
  onChosen(): void;
  onFind?(): void;
}
/** 上の帯 */
export function Bar({ back, onBack, chosen, onChosen, onFind }: Props) {
  return (
    <header className="pk-bar" data-deep={back ? '' : undefined}>
      <Link className="pk-logo" to="/" aria-label="株式会社オウバースのトップページ"><Logo /></Link>
      {back && <button type="button" className="pk-back" aria-label={back.label} onClick={onBack}><Icon is="back" />{back.of && <span>{back.of}</span>}{back.to}</button>}
      {chosen > 0 && <button type="button" className="pk-trip" aria-label={`うちもこれに入れた画面 ${chosen}つ`} onClick={onChosen}><Icon is="flag" /><b key={chosen}>{chosen}</b></button>}
      {onFind && <button type="button" className="pk-find" aria-label="画面の例を探す" onClick={onFind}><Icon is="find" /></button>}
      <Link className="pk-cta" to={CONTACT_PAGE_PATH}>相談する</Link>
    </header>
  );
}
