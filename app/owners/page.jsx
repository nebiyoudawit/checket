import Link from 'next/link';
import companies from '../../data/companies.json';
import Badge from '../../components/Badge';
import Header from '../../components/Header';
import OwnThreads from '../../components/OwnThreads';
import Ropes from '../../components/Ropes';
import { Sources } from '../../components/Source';
import { GROUPS, SHORT, field, getProfile, profiles } from '../../lib/profiles.mjs';
import { PICTURES, proof } from '../../lib/pictures.mjs';

export const metadata = { title: 'Who owns whom | CheckET' };

export default function Owners() {
  const placed = new Set(GROUPS.flatMap((g) => g.members));
  const loose = profiles.filter((p) => !placed.has(p.id));
  const habesha = PICTURES['habesha-breweries'].shares, logo = companies.find((c) => c.id === 'habesha-breweries').logo;
  return (
    <>
      <Header />
      <main className="plain">
        <h1>Who owns whom</h1>
        <section className="soft feature">
          <h2>{habesha.title}</h2>
          <OwnThreads shares={habesha} logo={logo} name="Habesha Breweries" big />
          <p>{habesha.story} <Link href="/company/habesha-breweries">Open the company page</Link></p>
          <Sources list={proof(getProfile('habesha-breweries'), habesha.from)} />
        </section>
        <h2>Four of our companies belong to one group</h2>
        {GROUPS.map((g) => (
          <Ropes key={g.name} className="group" links={g.members.map((id) => ['root', id])}>
            <h3><span data-node="root">{g.name}</span></h3>
            <div className="members">
            {g.members.map((id) => {
              const c = companies.find((x) => x.id === id), proof = field(getProfile(id), 'group').items[0];
              return (
                <div className="member" key={id}>
                  <span data-node={id}><Badge company={c} /></span>
                  <div><Link href={`/company/${id}`}>{SHORT[id]}</Link><span>{proof.label}: {proof.value}</span><Sources list={proof.sources} /></div>
                </div>
              );
            })}
          </div>
          </Ropes>
        ))}
        <h2>No parent group found</h2>
        <ul className="rows">
          {loose.map((p) => { const o = field(p, 'owner').items[0] ?? { label: 'Owner', value: 'Not found', sources: [] }; return <li key={p.id} className="loose"><Badge company={companies.find((c) => c.id === p.id)} /><div className="member"><div><Link href={`/company/${p.id}`}>{SHORT[p.id]}</Link><span>{o.label}: {o.value}</span><Sources list={o.sources} /></div></div></li>; })}
        </ul>
        <h2>Shared board members</h2>
        <p className="nf">Not found. We have full board names for Habesha Breweries only, so we can&rsquo;t say whether boards overlap.</p>
      </main>
    </>
  );
}
