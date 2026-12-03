import CrowdExplorer from '@/components/CrowdExplorer';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';

export const metadata = { title: 'Crowd · Testimoney' };

export default function CrowdPage() {
  return (
    <>
      <SiteNav active="crowd" />
      <CrowdExplorer />
      <SiteFooter />
    </>
  );
}
