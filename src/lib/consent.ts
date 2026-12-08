import { useEffect, useState } from 'react';

/**
 * Cookie consent. Necessary storage (the bag, the language, this choice) is
 * always on. Analytics and marketing stay off until the visitor allows them:
 * anything that sets such cookies must check `useConsent()` (or `getConsent()`)
 * before it loads.
 */

export interface Consent {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  /** when the choice was made, ISO date */
  date: string;
}

export const CONSENT_KEY = 'merid.consent.v1';
const CHANGE = 'merid:consent';
/** fire this to reopen the cookie settings (the footer link does) */
export const OPEN_COOKIES = 'merid:cookies-open';

export function getConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<Consent>;
    if (typeof c.analytics !== 'boolean' || typeof c.marketing !== 'boolean') return null;
    return { necessary: true, analytics: c.analytics, marketing: c.marketing, date: String(c.date ?? '') };
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const c: Consent = { necessary: true, ...choice, date: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(c));
  } catch {
    /* storage blocked: the choice holds for this visit only */
  }
  window.dispatchEvent(new CustomEvent<Consent>(CHANGE, { detail: c }));
  return c;
}

/** The visitor's current choice; null until they have made one. */
export function useConsent() {
  const [consent, setConsent] = useState<Consent | null>(getConsent);
  useEffect(() => {
    const on = (e: Event) => setConsent((e as CustomEvent<Consent>).detail);
    window.addEventListener(CHANGE, on);
    return () => window.removeEventListener(CHANGE, on);
  }, []);
  return consent;
}
