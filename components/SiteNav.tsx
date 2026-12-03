'use client';

import Link from 'next/link';
import { LangToggle, useT } from '@/lib/i18n';

export type NavKey = 'home' | 'arena' | 'crowd' | 'critic' | 'how';

const ITEMS: { key: NavKey; href: string; label: string }[] = [
  { key: 'home', href: '/', label: 'Home' },
  { key: 'arena', href: '/uji', label: 'Arena' },
  { key: 'crowd', href: '/crowd', label: 'Crowd' },
  { key: 'critic', href: '/critic', label: 'Critic' },
  { key: 'how', href: '/how-it-works', label: 'How it works' },
];

export function CoinLogo() {
  return (
    <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#F59E0B" />
      <circle cx="20" cy="20" r="14" fill="none" stroke="#92400E" strokeWidth="2" />
      <text x="20" y="25" textAnchor="middle" fontSize="13" fontWeight="800" fill="#78350F" fontFamily="inherit">
        Rp
      </text>
    </svg>
  );
}

export default function SiteNav({ active }: { active: NavKey }) {
  useT();
  return (
    <nav className="lnav" aria-label="Main menu">
      <Link href="/" className="brand">
        <CoinLogo />
        <span className="logo">
          Testi<span>money</span>
        </span>
      </Link>
      <div className="lnav-links">
        {ITEMS.map((it) => (
          <Link key={it.key} href={it.href} className={`navpill ${active === it.key ? 'on' : ''}`} aria-current={active === it.key ? 'page' : undefined}>
            {it.label}
            {it.key === 'arena' && <span className="live-dot" aria-hidden="true" />}
          </Link>
        ))}
      </div>
      <div className="nav-right">
        <LangToggle />
        <Link href="/uji" className="btn sm cta-amber">
          Test my content
        </Link>
      </div>
    </nav>
  );
}
