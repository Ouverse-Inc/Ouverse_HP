import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../components/layout/nav';
import { contactPath, useTrip } from './go/trip';

/** 「この業種（業務）を相談する」→ /contact。screen: 見ている画面の番地。先頭にして、「うちもこれ」の画面と一緒に渡す */
export function ConsultLink({ what, screen }: { what: 'industry' | 'job'; screen?: string }) {
  const { list } = useTrip();
  return <Link className="dxm-gold" to={screen ? contactPath(CONTACT_PAGE_PATH, [screen, ...list.filter((id) => id !== screen)]) : CONTACT_PAGE_PATH}>{what === 'industry' ? 'この業種を相談する' : 'この業務を相談する'}</Link>;
}
