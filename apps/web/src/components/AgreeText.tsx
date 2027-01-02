import { Link } from 'react-router';
import { t } from '../lib/i18n';

const linkClass = 'text-emerald-strong underline underline-offset-2 dark:text-emerald';

/** "I agree to the Terms of Service and Privacy Policy", each a link in a tab of its own. */
export function AgreeText({ before }: { before: string }) {
  return (
    <>
      {before}{' '}
      <Link to="/legal/terms" target="_blank" className={linkClass}>
        {t('Terms of Service')}
      </Link>{' '}
      {t('and')}{' '}
      <Link to="/legal/privacy" target="_blank" className={linkClass}>
        {t('Privacy policy')}
      </Link>
    </>
  );
}
