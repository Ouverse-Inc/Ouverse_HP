import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../components/layout/nav';

/** 「この業種（業務）を相談する」→ /contact */
export function ConsultLink({ what }: { what: 'industry' | 'job' }) {
  return <Link className="dxm-gold" to={CONTACT_PAGE_PATH}>{what === 'industry' ? 'この業種を相談する' : 'この業務を相談する'}</Link>;
}
