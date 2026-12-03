'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { setLang as setGlobal, type Lang } from './lang';

export { getLang, num, tr, type Lang } from './lang';

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setState] = useState<Lang>('en');
  setGlobal(lang);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tm-lang');
      if (saved === 'id' || saved === 'en') setState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setGlobal(l);
    setState(l);
    try {
      localStorage.setItem('tm-lang', l);
    } catch {}
  }, []);

  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

/** Subscribe a component to language changes. Returns the tr() helper and the language. */
export function useT() {
  const { lang, setLang } = useContext(Ctx);
  setGlobal(lang);
  const t = useCallback((en: string, id: string) => (lang === 'id' ? id : en), [lang]);
  return { t, lang, setLang };
}

export function LangToggle() {
  const { lang, setLang } = useT();
  return (
    <div className="langtoggle" role="group" aria-label="Language">
      {(['en', 'id'] as Lang[]).map((l) => (
        <button key={l} type="button" className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
