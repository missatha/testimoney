import { CoinLogo } from './SiteNav';

export default function SiteFooter() {
  return (
    <footer className="lfoot">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <CoinLogo />
        <div>
          <div className="logo">
            Testi<span>money</span>
          </div>
          <p className="small">testimoni dulu, cuan kemudian</p>
        </div>
      </div>
      <p className="small">
        Prototipe untuk Innovation in AIction 2026. Warga sintetis, bukan orang sungguhan. Data penduduk: BPS. Peta: BAKOSURTANAL & Dukcapil.
      </p>
    </footer>
  );
}
