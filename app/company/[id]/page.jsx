import Link from 'next/link';
import { notFound } from 'next/navigation';
import companies from '../../../data/companies.json';
import Badge from '../../../components/Badge';
import Header from '../../../components/Header';
import { Fact, Source, Sources } from '../../../components/Source';
import Weave from '../../../components/Weave';
import { SHORT, field, getProfile, groupOf, profiles, section, sourcesOf } from '../../../lib/profiles.mjs';
import { showDate } from '../../../lib/dates.mjs';

export const dynamicParams = false;
export const generateStaticParams = () => profiles.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }) {
  const p = getProfile((await params).id);
  return p ? { title: `${p.name_en} | CheckET`, description: `Who owns ${p.name_en}, what it does and what we could not find, with a source for every fact.` } : {};
}

// "10.33 billion birr, up 33.1%" → a large part and a small part.
const split = (v) => { const m = v.match(/^(.*?)(?:, | \(|; )(.*)$/); return m ? [m[1], m[2].replace(/\)$/, '')] : [v, '']; };

const Rows = ({ facts }) => facts.map((f) => <Fact key={f.field + f.value} label={f.field} value={f.value} sources={f.sources} />);

function Block({ id, title, children }) {
  return <section id={id} className="block"><h2>{title}</h2>{children}</section>;
}

export default async function Company({ params }) {
  const p = getProfile((await params).id);
  if (!p) notFound();
  const card = companies.find((c) => c.id === p.id);
  const group = groupOf(p.id);
  const relatives = group ? group.members.filter((m) => m !== p.id) : [];
  const peers = companies.filter((c) => c.sector === card.sector && c.id !== p.id);
  const found = p.common.map((c) => c.status !== 'not_found');
  const count = found.filter(Boolean).length;
  const missing = p.common.filter((c) => c.status === 'not_found').map((c) => c.label.toLowerCase());
  const does = field(p, 'what_it_does').items[0];
  const stats = ['revenue', 'capacity', 'market_share', 'staff']
    .map((k) => field(p, k)).filter((c) => c.status === 'found').map((c) => c.items[0]).slice(0, 3);
  const sources = sourcesOf(p);
  const nav = [['owners', 'Owners'], ['size', 'Size and places'], ['news', 'News and jobs'], ['check', 'Before you do business'], p.conflicts.length && ['disagree', 'Sources disagree'], ['gaps', 'Not found'], ['sources', 'Sources']].filter(Boolean);

  return (
    <>
      <Header />
      <main className="company">
        <section className="intro">
          <div>
            <h1>{SHORT[p.id]}</h1>
            <p className="am" lang="am">{p.name_am}</p>
            <p className="does">{does.value}. <Sources list={does.sources} /></p>
            <div className="actions">
              <Link className="btn solid" href={`/company/${p.id}/report`}>One-page check</Link>
              {peers.length > 0 && <Link className="btn" href={`/compare?sector=${encodeURIComponent(card.sector)}`}>Compare with {peers.length === 1 ? SHORT[peers[0].id] : 'similar companies'}</Link>}
            </div>
          </div>
          <figure>
            <Badge company={card} large />
            {p.logo.note && <figcaption>{p.logo.note}</figcaption>}
          </figure>
        </section>

        {stats.length > 0 && (
          <section className="stats">
            {stats.map((s) => {
              const [main, extra] = split(s.value);
              return <div key={s.label}><span className="flabel">{s.label}</span><strong>{main}</strong>{extra && <span className="extra">{extra}</span>}<Sources list={s.sources} /></div>;
            })}
          </section>
        )}

        <section className="complete">
          <Weave found={found} />
          <div>
            <h2>We found {count} of the 20 main facts</h2>
            <p>{p.facts.length} facts in total, from {sources.length} public pages. Checked on {showDate(p.checked_on)}.{missing.length > 0 && ` Still missing: ${missing.join(', ')}.`}</p>
          </div>
        </section>

        <nav className="jump" aria-label="On this page">{nav.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

        <div className="two">
          <Block id="owners" title="Who owns it">
            <Rows facts={section(p, 3)} />
            {field(p, 'owner').status === 'sources_disagree' && <p className="note"><a href="#disagree">Sources disagree about the owner&rsquo;s share</a></p>}
            {relatives.length > 0 && (
              <p className="note">Also part of {group.name}: {relatives.map((r, i) => <span key={r}>{i > 0 && ', '}<Link href={`/company/${r}`}>{SHORT[r]}</Link></span>)}. <Link href="/owners">See the group</Link></p>
            )}
          </Block>
          <Block title="Who runs it">
            {section(p, 4).length ? <Rows facts={section(p, 4)} /> : <p className="nf">Leaders: not found</p>}
          </Block>
        </div>

        <div className="two" id="size">
          <Block title="How big it is">{section(p, 6).length ? <Rows facts={section(p, 6)} /> : <p className="nf">Size: not found</p>}</Block>
          <Block title="Where it is, and what it makes"><Rows facts={[...section(p, 5), ...section(p, 2)]} /></Block>
        </div>

        <div className="two" id="news">
          <Block title="What happened lately">{section(p, 7).length ? <Rows facts={section(p, 7)} /> : <p className="nf">News: not found</p>}</Block>
          <Block title="Jobs">
            <Rows facts={section(p, 8)} />
            <p className="nf">Jobs open today: not found</p>
          </Block>
        </div>

        <section id="check" className="soft">
          <h2>Before you do business with it</h2>
          <div className="two">
            <div><h3 className="good">Good signs</h3><Rows facts={section(p, 9)} /></div>
            <div>
              <h3 className="ask">Ask them about</h3>
              <Rows facts={section(p, 10)} />
              {p.not_found.filter((n) => /court|certificate/i.test(n)).map((n) => (
                <div key={n} className="fact"><strong>{n}</strong><span>We found none in public pages. That doesn&rsquo;t prove there are none.</span></div>
              ))}
            </div>
          </div>
        </section>

        {p.conflicts.length > 0 && (
          <section id="disagree" className="block wide">
            <h2>Where the sources disagree</h2>
            <p className="lead">We show every version instead of picking one.</p>
            <div className="clashes">
              {p.conflicts.map((c) => (
                <div className="clash" key={c.field}>
                  <b>{c.field}</b>
                  {c.versions.map((v) => <div key={v.value + v.source.url}><strong>{v.value}</strong><Source s={v.source} /></div>)}
                  {c.note && <p>{c.note}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="two">
          <Block title="Names it goes by">
            <Rows facts={section(p, 1)} />
            <p className="note">Search also accepts: {p.aliases.join(', ')}</p>
          </Block>
          {section(p, 11).length > 0 && <Block title="Others in its market"><Rows facts={section(p, 11)} /></Block>}
        </div>

        <section id="gaps" className="gaps">
          <div><h2>What we couldn&rsquo;t find</h2><p>We leave these empty instead of guessing.</p></div>
          <ul>{p.not_found.map((n) => <li key={n}>{n}</li>)}</ul>
        </section>

        <section id="sources" className="block wide">
          <h2>Where this comes from</h2>
          <ul className="srclist">
            {sources.map((s) => <li key={s.url}><Source s={s} /><span>{s.type}</span><span>{s.count} {s.count === 1 ? 'fact' : 'facts'}</span></li>)}
          </ul>
        </section>
      </main>
    </>
  );
}
