import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { OPEN_COOKIES, getConsent, saveConsent, useConsent } from '../lib/consent';

type Optional = 'analytics' | 'marketing';

/**
 * Cookie notice: appears until the visitor chooses, and again from the footer's
 * "Cookies" link. Accept and reject carry the same weight, as consent rules ask.
 * It does not block the page.
 */
export function CookieBanner() {
  const { t } = useI18n();
  const consent = useConsent();
  const [open, setOpen] = useState(() => !getConsent());
  const [settings, setSettings] = useState(false);
  const [pick, setPick] = useState<Record<Optional, boolean>>({ analytics: false, marketing: false });
  const box = useRef<HTMLDivElement>(null);
  const uid = useId();

  // the footer link reopens it, straight into the settings
  useEffect(() => {
    const reopen = () => {
      const c = getConsent();
      setPick({ analytics: c?.analytics ?? false, marketing: c?.marketing ?? false });
      setSettings(true);
      setOpen(true);
      requestAnimationFrame(() => box.current?.focus());
    };
    window.addEventListener(OPEN_COOKIES, reopen);
    return () => window.removeEventListener(OPEN_COOKIES, reopen);
  }, []);

  // Escape closes it only once a choice exists
  useEffect(() => {
    if (!open || !consent) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, consent]);

  if (!open) return null;

  const decide = (choice: Record<Optional, boolean>) => {
    saveConsent(choice);
    setOpen(false);
    setSettings(false);
  };
  const all = { analytics: true, marketing: true };
  const none = { analytics: false, marketing: false };

  return (
    <div className={`cookies ${settings ? 'is-settings' : ''}`} role="region" data-lenis-prevent aria-labelledby={`${uid}-t`} ref={box} tabIndex={-1}>
      <div className="cookies__head">
        <svg className="cookies__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3.6-3A3 3 0 0 1 15 5.4 3 3 0 0 1 12 3Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="8.5" cy="10" r="1.1" fill="currentColor" />
          <circle cx="12.5" cy="15" r="1.1" fill="currentColor" />
          <circle cx="8" cy="15.5" r="0.9" fill="currentColor" />
        </svg>
        <h2 id={`${uid}-t`}>{t.cookies.title}</h2>
        {consent && (
          <button type="button" className="icon-btn cookies__close" onClick={() => setOpen(false)} aria-label={t.cookies.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" fill="none" />
            </svg>
          </button>
        )}
      </div>

      <p className="cookies__text">{t.cookies.text}</p>

      {settings && (
        <ul className="cookies__list">
          <li>
            <div className="cookies__row">
              <span className="cookies__name">{t.cookies.necessary.name}</span>
              <span className="cookies__always">{t.cookies.always}</span>
            </div>
            <p>{t.cookies.necessary.body}</p>
          </li>
          {(['analytics', 'marketing'] as Optional[]).map((k) => (
            <li key={k}>
              <div className="cookies__row">
                <span className="cookies__name" id={`${uid}-${k}`}>
                  {t.cookies[k].name}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pick[k]}
                  aria-labelledby={`${uid}-${k}`}
                  className="toggle"
                  onClick={() => setPick((p) => ({ ...p, [k]: !p[k] }))}
                >
                  <span />
                </button>
              </div>
              <p>{t.cookies[k].body}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="cookies__actions">
        {settings ? (
          <>
            <button type="button" className="btn btn--ghost" onClick={() => decide(pick)}>
              {t.cookies.save}
            </button>
            <button type="button" className="btn btn--solid" onClick={() => decide(all)}>
              {t.cookies.acceptAll}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--ghost" onClick={() => decide(none)}>
              {t.cookies.necessaryOnly}
            </button>
            <button type="button" className="btn btn--solid" onClick={() => decide(all)}>
              {t.cookies.acceptAll}
            </button>
          </>
        )}
      </div>
      {!settings && (
        <button type="button" className="cookies__more" onClick={() => setSettings(true)}>
          {t.cookies.settings}
        </button>
      )}
    </div>
  );
}
