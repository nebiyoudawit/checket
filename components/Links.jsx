import Link from 'next/link';
import companies from '../data/companies.json';
import { GROUPS, SHORT } from '../lib/profiles.mjs';
import Badge from './Badge';
import Ropes from './Ropes';

const card = (id) => companies.find((c) => c.id === id);
const Mark = ({ id }) => <span className="mark" data-node="me"><Badge company={card(id)} large /></span>;

/** The company, the group behind it and the group's other companies. */
export function Family({ id, via }) {
  const group = GROUPS.find((g) => g.members.includes(id)), others = group.members.filter((m) => m !== id);
  const links = [...(via ? [['me', 'via'], ['via', 'group']] : [['me', 'group']]), ...others.map((m) => ['group', m])];
  return (
    <Ropes links={links} className={via ? 'chain four' : 'chain'}>
      <Mark id={id} />
      {via && <span className="hub" data-node="via"><strong>{via.name}</strong><span>{via.note}</span></span>}
      <span className="hub" data-node="group"><strong>{group.name}</strong><span>The group behind it</span></span>
      <ul className="kin">{others.map((m) => <li key={m}><Link href={`/company/${m}`} data-node={m}><Badge company={card(m)} /><span>{SHORT[m]}</span></Link></li>)}</ul>
    </Ropes>
  );
}

/** Owners whose exact shares nobody has published. */
export function OpenOwners({ id, picture }) {
  return (
    <Ropes links={picture.owners.map((_, i) => ['me', `o${i}`, picture.open])} className="chain two-ends">
      <Mark id={id} />
      <ul className="kin tall">{picture.owners.map(([name, note], i) => <li key={name}><span className="hub" data-node={`o${i}`}><strong>{name}</strong><span>{note}</span></span></li>)}</ul>
    </Ropes>
  );
}
