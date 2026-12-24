import Link from 'next/link';
import companies from '../../data/companies.json';
import taxpayers from '../../data/taxpayers.json';
import Badge from '../../components/Badge';
import Header from '../../components/Header';
import { showDate } from '../../lib/dates.mjs';

export const metadata = { title: 'Companies | CheckET' };

export default function Companies() {
  return (
    <>
      <Header />
      <main className="plain">
        <h1>Companies</h1>
        <p className="lead">{companies.length} companies with a full page.</p>
        <ul className="rows">
          {companies.map((c) => (
            <li key={c.id}><Link href={`/company/${c.id}`}>
              <Badge company={c} />
              <span className="who"><strong>{c.name}</strong><span lang="am">{c.nameAm}</span></span>
              <span>{c.sector}</span><span>{c.facts} facts</span>
            </Link></li>
          ))}
        </ul>
        <h2>On the ministry&rsquo;s award list</h2>
        <p className="lead">{taxpayers.companies.length} more companies that won a platinum or gold taxpayer award for 2017 E.C. This is not a ranking by tax paid. From the <a href={taxpayers.source} target="_blank" rel="noreferrer">Ministry of Revenues newspaper</a>, {showDate(taxpayers.published)}. Choose one to check it live.</p>
        <ul className="listed">
          {taxpayers.companies.map((c) => <li key={c.no}><Link prefetch={false} href={`/check?name=${encodeURIComponent(c.name)}`}>{c.name}</Link><span>{c.level}</span></li>)}
        </ul>
      </main>
    </>
  );
}
