'use client';

/**
 * Full-screen stacked story: each step is a sticky panel. The next panel wipes in over the previous one
 * with a slanted edge, while the previous panel shrinks and dims. A floating pill nav tracks the step.
 */
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { STEPS_EN, STEPS_ID, StoryCard } from './HowStory';

export default function WipeStory() {
  const { lang, t } = useT();
  const STEPS = lang === 'id' ? STEPS_ID : STEPS_EN;
  const wrap = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const box = wrap.current?.getBoundingClientRect();
      if (box) setInView(box.top < vh * 0.6 && box.bottom > vh * 0.4);
      let act = 0;
      panels.current.forEach((el, i) => {
        if (!el) return;
        // Natural (non-sticky) position of this panel = wrapper top + i * vh.
        const top = (box?.top ?? 0) + i * vh;
        const enter = Math.min(1, Math.max(0, 1 - top / vh)); // 0 = below screen, 1 = fully arrived
        const nextTop = (box?.top ?? 0) + (i + 1) * vh;
        const covered = i < panels.current.length - 1 ? Math.min(1, Math.max(0, 1 - nextTop / vh)) : 0;
        if (enter > 0.5) act = i;
        if (reduce) return;
        const slant = i === 0 ? 0 : (1 - enter) * 14;
        el.style.clipPath = `polygon(0 ${slant}%, 100% 0, 100% 100%, 0 100%)`;
        const inner = el.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.transform = `scale(${1 - covered * 0.07}) translateY(${covered * -30}px)`;
          inner.style.opacity = String(1 - covered * 0.55);
        }
      });
      setActive(act);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (i: number) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    window.scrollTo({ top: window.scrollY + box.top + i * window.innerHeight + 2, behavior: 'smooth' });
  };

  return (
    <div className="wipe" ref={wrap}>
      {STEPS.map((s, i) => (
        <div key={s.tag} ref={(el) => { panels.current[i] = el; }} className={`wpanel ${i % 2 ? 'light' : 'dark'}`} style={{ zIndex: i + 1 }}>
          <div className="wpanel-in">
            <div className="wcopy">
              <span className="wnum">
                {String(i + 1).padStart(2, '0')} / {s.tag.toUpperCase()}
              </span>
              <h3 className="wtitle">{s.title}</h3>
              <p className="wbody">{s.body}</p>
            </div>
            <div className="wart">
              <div className="story-card">
                <StoryCard i={i} />
                <span className="stamp">{s.stamp}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
      <nav className={`wnav ${inView ? 'show' : ''}`} aria-label={t('Story steps', 'Langkah cerita')}>
        {STEPS.map((s, i) => (
          <button key={s.tag} className={i === active ? 'on' : ''} onClick={() => go(i)} aria-current={i === active ? 'step' : undefined}>
            <span>{String(i + 1).padStart(2, '0')}</span> {s.tag}
          </button>
        ))}
      </nav>
    </div>
  );
}
