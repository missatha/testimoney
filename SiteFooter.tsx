'use client';

import { CoinLogo } from './SiteNav';
import { useT } from '@/lib/i18n';

export default function SiteFooter() {
  const { t } = useT();
  return (
    <footer className="lfoot">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <CoinLogo />
        <div>
          <div className="logo">
            Testi<span>money</span>
          </div>
          <p className="small">{t('testimonials first, profit later', 'testimoni dulu, cuan kemudian')}</p>
        </div>
      </div>
      <p className="small">
        {t(
          'Prototype for Innovation in AIction 2026. Synthetic shoppers, not real people. Population data: BPS. Map: 38 provinces (2023 boundaries).',
          'Prototipe untuk Innovation in AIction 2026. Warga sintetis, bukan orang sungguhan. Data penduduk: BPS. Peta: 38 provinsi (batas 2023).'
        )}
      </p>
    </footer>
  );
}
