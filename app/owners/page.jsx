import Link from 'next/link';
import companies from '../../data/companies.json';
import Badge from '../../components/Badge';
import GroupThreads from '../../components/GroupThreads';
import Header from '../../components/Header';
import { Sources } from '../../components/Source';
import { GROUPS, SHORT, field, getProfile, profiles } from '../../lib/profiles.mjs';

export const metadata = { title: 'Who owns whom | CheckET' };

export default function Owners() {
  const placed = new Set(GROUPS.flatMap((g) => g.members));
  const loose = profiles.filter((p) => !placed.has(p.id));
  return (
    <>
      <Header />
      <main className="plain">
        <h1>Who owns whom</h1>
        <p className="lead">Threads tie companies to the group behind them. Four of our companies belong to MIDROC.</p>
        {GROUPS.map((g) => (
          <GroupThreads key={g.name} name={g.name}>
            {g.members.map((id) => {
              const c = companies.find((x) => x.id === id), proof = field(getProfile(id), 'group').items[0];
              return (
                <div className="member" data-member key={id}>
                  <Badge company={c} />
                  <div><Link href={`/company/${id}`}>{SHORT[id]}</Link><span>{proof.label}: {proof.value}</span><Sources list={proof.sources} /></div>
                </div>
              );
            })}
          </GroupThreads>
        ))}
        <h2>No parent group found</h2>
        <ul className="rows">
          {loose.map((p) => { const o = field(p, 'owner').items[0]; return <li key={p.id} className="loose"><Badge company={companies.find((c) => c.id === p.id)} /><div className="member"><div><Link href={`/company/${p.id}`}>{SHORT[p.id]}</Link><span>{o.label}: {o.value}</span><Sources list={o.sources} /></div></div></li>; })}
        </ul>
        <h2>Shared board members</h2>
        <p className="nf">Not found. We have full board names for Habesha Breweries only, so we can&rsquo;t say whether boards overlap.</p>
      </main>
    </>
  );
}
