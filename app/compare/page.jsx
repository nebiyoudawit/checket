import Link from 'next/link';
import companies from '../../data/companies.json';
import Badge from '../../components/Badge';
import Header from '../../components/Header';
import { Cell } from '../../components/Source';
import Weave from '../../components/Weave';
import { SHORT, getProfile } from '../../lib/profiles.mjs';

export const metadata = { title: 'Compare companies | CheckET' };

const sectors = [...new Set(companies.map((c) => c.sector))].filter((s) => companies.filter((c) => c.sector === s).length > 1);
const SKIP = ['name_en', 'name_am', 'company_type'];

export default async function Compare({ searchParams }) {
  const q = await searchParams;
  const ids = [q.c].flat().filter(Boolean).filter((id) => getProfile(id)).slice(0, 3);
  const sector = sectors.includes(q.sector) ? q.sector : sectors[0];
  const chosen = ids.length > 1 ? ids : companies.filter((c) => c.sector === sector).map((c) => c.id);
  const cols = chosen.map((id) => [companies.find((c) => c.id === id), getProfile(id)]);
  const keys = cols[0][1].common.filter((c) => !SKIP.includes(c.key));
  return (
    <>
      <Header />
      <main className="plain">
        <h1>Side by side</h1>
        <div className="tabs">
          {sectors.map((s) => <Link key={s} href={`/compare?sector=${encodeURIComponent(s)}`} aria-current={ids.length < 2 && s === sector ? 'page' : undefined}>{s}</Link>)}
        </div>
        <form className="pick" action="/compare">
          <span>Or choose any two or three:</span>
          {[0, 1, 2].map((i) => (
            <select key={i} name="c" aria-label={`Company ${i + 1}`} defaultValue={ids.length > 1 ? ids[i] ?? '' : ''}>
              <option value="">Company {i + 1}</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{SHORT[c.id]}</option>)}
            </select>
          ))}
          <button type="submit">Compare</button>
        </form>
        <div className="tablewrap" tabIndex={0} role="region" aria-label="Comparison table">
          <table>
            <thead><tr><td />{cols.map(([c]) => <th key={c.id} scope="col"><Badge company={c} large /><Link href={`/company/${c.id}`}>{SHORT[c.id]}</Link></th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">Main facts found</th>{cols.map(([c, p]) => <td key={c.id}><Weave found={p.common.map((x) => x.status !== 'not_found')} className="short" /><strong>{p.common.filter((x) => x.status !== 'not_found').length} of 20</strong></td>)}</tr>
              {keys.map((k) => <tr key={k.key}><th scope="row">{k.label}{k.key === 'market_share' && <span className="note"><br />Counted in different ways, so don&rsquo;t compare the figures directly.</span>}</th>{cols.map(([c, p]) => <td key={c.id}><Cell item={p.common.find((x) => x.key === k.key)} /></td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
