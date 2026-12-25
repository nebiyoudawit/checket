import { sourceDate } from '../lib/dates.mjs';

export function Source({ s }) {
  return <a className="src" href={s.url} target="_blank" rel="noreferrer">{s.title}, {sourceDate(s)}</a>;
}

export function Sources({ list }) {
  const unique = [...new Map(list.map((s) => [s.url, s])).values()];
  return <span className="srcs">{unique.map((s) => <Source key={s.url} s={s} />)}</span>;
}

/** The exact words on the page that prove a live fact. */
function Proof({ list }) {
  const proofs = list.filter((s) => s.quote);
  if (!proofs.length) return null;
  return <details className="proof"><summary>See the proof</summary>{proofs.map((s) => <blockquote key={s.url + s.quote}>{s.quote}</blockquote>)}</details>;
}

export function Fact({ label, value, sources }) {
  return (
    <div className="fact">
      <span className="flabel">{label}</span>
      <strong>{value}</strong>
      <Sources list={sources} />
    </div>
  );
}

// "Chief executive in Jan 2024" says more than "Top leader", so show a label unless it only repeats the field.
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** One of the 20 main facts: found, sources disagree, or not found. */
export function Cell({ item }) {
  if (!item || item.status === 'not_found') return <span className="nf">Not found</span>;
  const clash = item.items.filter((i) => i.conflict), rest = item.items.filter((i) => !i.conflict);
  return (
    <>
      {rest.map((i) => <div key={i.label + i.value} className="cellfact">{!same(i.label, item.label) && <span className="flabel">{i.label}</span>}<strong>{i.value}</strong>{i.warning && <span className="warn">{i.warning}</span>}<Sources list={i.sources} /><Proof list={i.sources} /></div>)}
      {clash.length > 0 && (
        <div className="clash">
          <b>Sources disagree</b>
          {clash.map((i, n) => <div key={i.label + i.value}>{!same(i.label, item.label) && i.label !== clash[n - 1]?.label && <span className="flabel">{i.label}</span>}<strong>{i.value}</strong>{i.warning && <span className="warn">{i.warning}</span>}<Sources list={i.sources} /><Proof list={i.sources} /></div>)}
        </div>
      )}
    </>
  );
}
