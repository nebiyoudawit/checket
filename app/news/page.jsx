import Header from '../../components/Header';
import NewsList from '../../components/NewsList';
import { sortKey, whenOf } from '../../lib/dates.mjs';
import { SHORT, newsOf, openJobs, profiles, section } from '../../lib/profiles.mjs';

export const metadata = { title: 'News and jobs | CheckET' };

export default function News() {
  const items = profiles.flatMap((p) => [
    ...newsOf(p).map((f) => ({ kind: 'News', when: whenOf(f), text: f.value, key: sortKey(whenOf(f)), f })),
    ...section(p, 8).map((f) => ({ kind: 'Jobs', when: 'Job advert', text: `${f.field}. ${f.value}`, key: sortKey(f.value), f })),
  ].map(({ f, ...rest }) => ({ ...rest, id: p.id, company: SHORT[p.id], sources: f.sources }))).sort((a, b) => b.key - a.key);
  const open = profiles.filter((p) => openJobs(p).length > 0).map((p) => SHORT[p.id]);
  return (
    <>
      <Header />
      <main className="plain">
        <h1>News and jobs</h1>
        <p className="lead">What these companies announced, where they are growing and who they were hiring. Newest first. {open.length ? `Only ${open.join(' and ')} had a job still open when we checked.` : 'We found no jobs that are still open.'}</p>
        <NewsList items={items} />
      </main>
    </>
  );
}
