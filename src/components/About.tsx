import { useEffect, useRef, useState } from 'react';
import { BRAND } from '../data/product';
import { useI18n } from '../i18n';

/* globe geometry: an orthographic view tilted so Sofia sits upper right */
const R = 200;
const C = 240;
const TILT = (24 * Math.PI) / 180; // the globe leans back so the north pole shows
const LON0 = (8 * Math.PI) / 180; // the centre meridian, a little west of Sofia
const SOFIA = { lat: 42.7, lon: 23.32 };

/** Project latitude/longitude (degrees) onto the tilted globe; null on the far side. */
function project(latD: number, lonD: number): [number, number] | null {
  const lat = (latD * Math.PI) / 180;
  const lon = (lonD * Math.PI) / 180 - LON0;
  const x = Math.cos(lat) * Math.sin(lon);
  const y = Math.sin(lat);
  const z = Math.cos(lat) * Math.cos(lon);
  // tilt round the x axis
  const y2 = y * Math.cos(TILT) - z * Math.sin(TILT);
  const z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
  if (z2 < -0.02) return null;
  return [C + x * R, C - y2 * R];
}

/** A path through points, breaking where the line goes round the back. */
function line(points: [number, number][]) {
  let d = '';
  let pen = false;
  for (const [la, lo] of points) {
    const p = project(la, lo);
    if (!p) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)} `;
    pen = true;
  }
  return d;
}

const range = (a: number, b: number, step: number) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);

const MERIDIANS = range(-180, 150, 30).map((lo) => line(range(-90, 90, 3).map((la) => [la, lo] as [number, number])));
const PARALLELS = [-60, -30, 0, 30, 60].map((la) => line(range(-180, 180, 4).map((lo) => [la, lo] as [number, number])));
const SOFIA_MERIDIAN = line(range(-90, 90, 2).map((la) => [la, SOFIA.lon] as [number, number]));
const SOFIA_PARALLEL = line(range(-180, 180, 3).map((lo) => [SOFIA.lat, lo] as [number, number]));
const SOFIA_PT = project(SOFIA.lat, SOFIA.lon) ?? [C, C];

function Globe({ label, lat, lon, city, on }: { label: string; lat: string; lon: string; city: string; on: boolean }) {
  return (
    <svg className={`globe ${on ? 'is-on' : ''}`} viewBox="0 0 480 480" role="img" aria-label={label}>
      <defs>
        <radialGradient id="globe-shade" cx="0.62" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#1d1f24" />
          <stop offset="1" stopColor="#0d0e10" />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={R} fill="url(#globe-shade)" />
      <g className="globe__grid" fill="none">
        {MERIDIANS.map((d, i) => (
          <path key={`m${i}`} d={d} />
        ))}
        {PARALLELS.map((d, i) => (
          <path key={`p${i}`} d={d} />
        ))}
      </g>
      <circle cx={C} cy={C} r={R} fill="none" className="globe__rim" />
      {/* Sofia's parallel, faint, and its meridian drawn in orange */}
      <path d={SOFIA_PARALLEL} className="globe__parallel" fill="none" />
      <path d={SOFIA_MERIDIAN} className="globe__meridian" fill="none" pathLength={1} />
      <g className="globe__pin">
        <circle cx={SOFIA_PT[0]} cy={SOFIA_PT[1]} r="20" className="globe__halo" />
        <circle cx={SOFIA_PT[0]} cy={SOFIA_PT[1]} r="7" />
      </g>
      <g className="globe__labels">
        <text x={SOFIA_PT[0] + 22} y={SOFIA_PT[1] - 16} className="globe__city">
          {city}
        </text>
        <text x={SOFIA_PT[0] + 22} y={SOFIA_PT[1] + 10}>{lat}</text>
        <text x={SOFIA_PT[0] + 22} y={SOFIA_PT[1] + 34}>{lon}</text>
      </g>
    </svg>
  );
}

export function About() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  // draw the meridian once, the first time the globe comes into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="section about" id="about" aria-labelledby="about-title">
      <div className="wrap about__grid">
        <div className="about__copy">
          <p className="eyebrow">{t.about.eyebrow}</p>
          <h2 className="h2" id="about-title">
            {t.about.title1} <em>{t.about.title2}</em>
          </h2>
          {t.about.body.map((p, i) => (
            <p className="lead" key={i}>
              {p(t.brand.street)}
            </p>
          ))}
          <a className="about__write" href={`mailto:${BRAND.email}`}>
            {t.about.write} <span>{BRAND.email}</span>
          </a>
        </div>

        <div className="about__globe" ref={ref}>
          <Globe label={t.about.globe} lat={t.about.lat} lon={t.about.lon} city={t.brand.city} on={on} />
        </div>

        <ol className="about__principles">
          {t.about.principles.map((p, i) => (
            <li key={p.title}>
              <span className="about__n" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
