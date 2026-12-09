import { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRIES, SHIP_CUTOFF_HOUR } from '../data/product';
import { countryName, useI18n } from '../i18n';
import { addWorkingDays, deliveryWindow, sameDay } from '../lib/shipping';
import { Select } from './Select';

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export function Delivery() {
  const { t } = useI18n();
  const fmt = t.shortDate;
  const dayWord = (d: Date, now: Date) => (sameDay(d, now) ? t.delivery.today : sameDay(d, addDays(now, 1)) ? t.delivery.tomorrow : fmt(d));
  const countries = useMemo(
    () => [...COUNTRIES].sort((a, b) => countryName(t, a).localeCompare(countryName(t, b), t.locale)),
    [t],
  );
  const [country, setCountry] = useState('Bulgaria');
  const [open, setOpen] = useState<number | null>(0);
  const [run, setRun] = useState(0); // restarts the parcel animation
  const ref = useRef<HTMLElement>(null);

  const plan = useMemo(() => deliveryWindow(country), [country]);
  const zone = plan.zone;

  // play the parcel's trip the first time the section comes into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setRun((r) => (r === 0 ? 1 : r));
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pick = (c: string) => {
    setCountry(c);
    setRun((r) => r + 1);
  };

  return (
    <section className="section delivery" id="delivery" ref={ref}>
      <div className="wrap delivery__wrap">
        <div className="delivery__head">
          <h2 className="h2">{t.delivery.title}</h2>
          <p className="lead">{t.delivery.lead(t.brand.street)}</p>
        </div>

        <div className="delivery__grid">
          {/* estimator */}
          <div className="eta">
            <div className="eta__top">
              <Select label={t.delivery.deliverTo} value={country} options={countries} format={(c) => countryName(t, c)} placeholder={t.common.choose} onChange={pick} />
              <p className="eta__fee">
                <span>{t.common.delivery}</span>
                <strong className={zone.fee ? '' : 'is-free'}>{zone.fee ? t.money(zone.fee) : t.common.free}</strong>
              </p>
            </div>

            <p className="eta__when" aria-live="polite">
              {t.delivery.when(sameDay(plan.leaves, plan.now))}
              <strong>
                {fmt(plan.earliest)} – {fmt(plan.latest)}
              </strong>
            </p>

            <ol className={`route ${run ? 'is-run' : ''}`} key={run}>
              <span className="route__line" aria-hidden="true">
                <span className="route__fill" />
                <span className="route__parcel">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
              <li>
                <span className="route__dot" />
                <strong>{t.delivery.packed}</strong>
                <span>{dayWord(plan.leaves, plan.now)}</span>
              </li>
              <li>
                <span className="route__dot" />
                <strong>{t.delivery.courier}</strong>
                <span>{dayWord(addWorkingDays(plan.leaves, 1), plan.now)}</span>
              </li>
              <li>
                <span className="route__dot" />
                <strong>{t.delivery.door}</strong>
                <span>
                  {fmt(plan.earliest)} – {fmt(plan.latest)}
                </span>
              </li>
            </ol>

            <p className="eta__note">
              {zone.duties ? t.delivery.duties : t.delivery.cutoff(SHIP_CUTOFF_HOUR)}
            </p>
          </div>

          {/* promises: one panel, a big figure beside each promise */}
          <ul className="promises">
            {t.delivery.promises.map((p) => (
              <li key={p.title}>
                <span className="promises__fig">
                  <strong>{p.num}</strong>
                  {p.unit && <em>{p.unit}</em>}
                </span>
                <span className="promises__text">
                  <span className="promises__title">{p.title}</span>
                  <span className="promises__body">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="faq">
          {t.delivery.faq.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className={`faq__item ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button className="faq__q" aria-expanded={isOpen} aria-controls={`faq-${i}`} id={`faq-q-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                    {f.q}
                    <span className="faq__icon" aria-hidden="true" />
                  </button>
                </h3>
                <div className="faq__a" id={`faq-${i}`} role="region" aria-labelledby={`faq-q-${i}`}>
                  <div>
                    <p>{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
