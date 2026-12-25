import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '../../../../components/Header';
import PrintButton from '../../../../components/PrintButton';
import { Cell, Sources } from '../../../../components/Source';
import { showDate } from '../../../../lib/dates.mjs';
import { SHORT, getProfile, profiles, section } from '../../../../lib/profiles.mjs';

export const dynamicParams = false;
export const generateStaticParams = () => profiles.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }) {
  const p = getProfile((await params).id);
  return p ? { title: `${SHORT[p.id]}: one-page check | CheckET` } : {};
}

export default async function Report({ params }) {
  const p = getProfile((await params).id);
  if (!p) notFound();
  const ask = [...section(p, 10).map((f) => [f.field, f.value, f.sources]), ...p.conflicts.map((c) => [c.field, `Sources disagree: ${c.versions.map((v) => v.value).join(' / ')}`, c.versions.map((v) => v.source)])];
  return (
    <>
      <Header />
      <main className="report">
        <div className="noprint reportbar"><Link href={`/company/${p.id}`}>Back to {SHORT[p.id]}</Link><PrintButton /></div>
        <h1>{p.name_en}</h1>
        {p.name_am && <p className="am" lang="am">{p.name_am}</p>}
        <p>Supplier check from public pages, read {showDate(p.checked_on)}. This is not a credit rating or legal advice.</p>
        <h2>Ask about these first</h2>
        {ask.length ? <ul className="asks">{ask.map(([a, b, s]) => <li key={a}><strong>{a}.</strong> {b} <Sources list={s} /></li>)}</ul> : <p>We found no warnings or disagreements in public pages. That doesn&rsquo;t prove there are none.</p>}
        <h2>The 20 main facts</h2>
        <dl>{p.common.map((c) => <div key={c.key}><dt>{c.label}</dt><dd><Cell item={c} /></dd></div>)}</dl>
        <h2>Not found</h2>
        <p>{p.not_found.join('. ')}.</p>
      </main>
    </>
  );
}
