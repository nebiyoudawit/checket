import map from '../data/map.json';
import Reveal from './Reveal';
import { Sources } from './Source';

const N = '#0f2747', G = '#0b8f5a', Y = '#f2b632';

const Glass = () => (
  <svg viewBox="0 0 120 150" width="104" height="130" aria-hidden="true">
    <path className="fill" d="M17.4 24L26 136Q27 142 33 142H75Q81 142 82 136L90.6 24Z" fill={Y} />
    <path d="M16 20Q14 8 26 9Q32 0 44 5Q54 -2 64 5Q76 0 82 9Q94 8 92 20Q92 29 83 27Q76 33 68 27Q56 34 46 27Q36 33 29 27Q17 30 16 20Z" fill="#fff" stroke={N} strokeWidth="4" />
    <path d="M16 22L25 136Q26 145 34 145H74Q82 145 83 136L92 22M90 48H100Q112 48 111 62L108 92Q107 104 96 104H86" fill="none" stroke={N} strokeWidth="6" strokeLinecap="round" />
  </svg>
);

const SHAPES = {
  gold: ['0 0 90 50', <g key="g"><path d="M20 6H70L86 44H4Z" fill={Y} stroke={N} strokeWidth="4" strokeLinejoin="round" /><path d="M28 17H62" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></g>, 92],
  bottle: ['0 0 30 80', <g key="b"><path d="M11 4H19V20Q27 28 27 40V70Q27 76 21 76H9Q3 76 3 70V40Q3 28 11 20Z" fill={G} stroke={N} strokeWidth="3.4" strokeLinejoin="round" /><path d="M3 44H27V58H3Z" fill="#fff" stroke={N} strokeWidth="3" /></g>, 28],
  car: ['0 0 70 40', <g key="c"><path d="M4 30V20L14 17L22 6H46L56 17L66 20V30Z" fill={G} stroke={N} strokeWidth="3.4" strokeLinejoin="round" /><circle cx="18" cy="31" r="6.5" fill="#fff" stroke={N} strokeWidth="3.4" /><circle cx="52" cy="31" r="6.5" fill="#fff" stroke={N} strokeWidth="3.4" /></g>, 54],
  ship: ['0 0 80 50', <g key="s"><path d="M22 26V12H38V26M42 26V17H60V26" fill={Y} stroke={N} strokeWidth="3.4" strokeLinejoin="round" /><path d="M4 26H76L66 44H14Z" fill={G} stroke={N} strokeWidth="3.4" strokeLinejoin="round" /></g>, 58],
  bean: ['0 0 30 38', <g key="k"><ellipse cx="15" cy="19" rx="11.5" ry="16" fill="#7a4a2b" /><path d="M16 4Q9 13 15 19T14 34" fill="none" stroke="#fff" strokeWidth="2.6" /></g>, 21],
};

function Bars({ rows }) {
  const top = Math.max(...rows.map((r) => r[2]));
  return (
    <div className="bars">
      {rows.map(([name, value, n], i) => (
        <div key={name}><span>{name}</span><i style={{ width: `${Math.max(3, (n / top) * 100)}%`, background: i === rows.length - 1 ? G : Y }} /><strong>{value}</strong></div>
      ))}
    </div>
  );
}

/** 100 upright threads. The green ones are the share. */
function Share({ n, was, upto }) {
  const colour = (i) => (i < (was ?? n) ? N : i < n ? G : i < (upto ?? n) ? Y : '#d3dce6');
  return <svg className="hundred" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <path key={i} style={{ animationDelay: `${i * 9}ms` }} d={`M${i * 4 + 2} 4V66`} stroke={colour(i)} strokeWidth="2.3" strokeLinecap="round" />)}</svg>;
}

export function Size({ s, sources }) {
  const [box, art, wide] = SHAPES[s.shape] ?? [];
  return (
    <Reveal className="size">
      <h3>{s.title}</h3>
      {s.kind === 'bars' && <Bars rows={s.rows} />}
      {s.kind === 'share' && <><Share {...s} /><p><strong>{s.about && 'About '}{s.over && 'Over '}{s.n}%{s.upto && ` to ${s.upto}%`}</strong> {s.text}</p></>}
      {s.kind === 'glass' && <div className="glass"><Glass /><p><strong>{s.n}%</strong> {s.text}</p></div>}
      {s.kind === 'count' && <><div className="many" aria-hidden="true">{Array.from({ length: s.n }, (_, i) => <svg key={i} viewBox={box} width={wide} style={{ animationDelay: `${i * 60}ms` }}>{art}</svg>)}</div><p><strong>{s.big}</strong> {s.text}</p></>}
      {s.note && <p className="note">{s.note}</p>}
      <Sources list={sources} />
    </Reveal>
  );
}

export function Places({ places }) {
  const [x0, y0, w, h] = map.box;
  const at = places.map(([name, lat, lng, , side]) => ({ name, side, x: (lng - map.west) * map.scale, y: ((map.north - lat) * map.scale) / map.squash }));
  const near = ([x, y]) => at.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < 24 ** 2);
  return (
    <figure className="map">
      <svg viewBox={`${x0} ${y0} ${w} ${h}`} role="img" aria-label={`Map of Ethiopia showing ${places.map((p) => p[0]).join(', ')}`}>
        <path d={map.dots.filter((d) => !near(d)).map(([x, y]) => `M${x - 4.3} ${y}a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0Z`).join('')} fill="#b9c6d3" />
        {at.map((p, i) => <g key={p.name}><circle className="pulse" style={{ animationDelay: `${i * 300}ms` }} cx={p.x} cy={p.y} r="17" fill={G} /><circle cx={p.x} cy={p.y} r="10" fill={G} /></g>)}
        {at.map((p) => { const right = p.x < 460 && p.side !== 'left'; return <text key={p.name} x={p.x + (right ? 19 : -19)} y={p.y + 9} textAnchor={right ? 'start' : 'end'}>{p.name}</text>; })}
      </svg>
      <figcaption>Dots are placed by town or area, so they are approximate.</figcaption>
    </figure>
  );
}

export const Sign = ({ good }) => (
  <svg className="sign" viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
    <circle cx="15" cy="15" r="15" fill={good ? G : Y} />
    {good
      ? <path d="M8.5 15.5L13 20L21.5 10.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      : <><path d="M11 11.5Q11.2 8 15 8Q19 8 19 11.4Q19 13.6 16.8 14.7Q15 15.7 15 17.6" fill="none" stroke={N} strokeWidth="2.8" strokeLinecap="round" /><circle cx="15" cy="22" r="1.9" fill={N} /></>}
  </svg>
);
