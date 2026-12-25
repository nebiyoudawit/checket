import Link from 'next/link';
import { notFound } from 'next/navigation';
import companies from '../../../data/companies.json';
import Badge from '../../../components/Badge';
import Header from '../../../components/Header';
import { Fact, Source, Sources } from '../../../components/Source';
import { Family, OpenOwners } from '../../../components/Links';
import OwnThreads from '../../../components/OwnThreads';
import { Places, Sign, Size } from '../../../components/Pictures';
import Weave from '../../../components/Weave';
import { SHORT, field, getProfile, newsOf, openJobs, profiles, section, sourcesOf } from '../../../lib/profiles.mjs';
import { PICTURES, proof } from '../../../lib/pictures.mjs';
import { showDate } from '../../../lib/dates.mjs';

export const dynamicParams = false;
export const generateStaticParams = () => profiles.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }) {
  const p = getProfile((await params).id);
  return p ? { title: `${p.name_en} | CheckET`, description: `Who owns ${p.name_en}, what it does and what we could not find, with a source for every fact.` } : {};
}

// "10.33 billion birr, up 33.1%" → a large part and a small part.
const split = (v) => { const m = v.match(/^(.*?)(?:, | \(|; |\. )(.*)$/); return m ? [m[1], m[2].includes('(') ? m[2] : m[2].replace(/\)$/, '')] : [v, '']; };

const Rows = ({ facts }) => facts.map((f) => <Fact key={f.field + f.value} label={f.field} value={f.value} sources={f.sources} />);

const Signs = ({ good, children }) => <div className="signrow"><Sign good={good} />{children}</div>;

function Block({ id, title, children }) {
  return <section id={id} className="block"><h2>{title}</h2>{children}</section>;
}

export default async function Company({ params }) {
  const p = getProfile((await params).id);
  if (!p) notFound();
  const card = companies.find((c) => c.id === p.id);
  const peers = companies.filter((c) => c.sector === card.sector && c.id !== p.id);
  const found = p.common.map((c) => c.status !== 'not_found');
  const count = found.filter(Boolean).length;
  const missing = p.common.filter((c) => c.status === 'not_found').map((c) => c.label.toLowerCase().replace(/^(english|amharic)/, (w) => w[0].toUpperCase() + w.slice(1)));
  const does = field(p, 'what_it_does').items[0];
  const stats = ['revenue', 'capacity', 'market_share', 'staff']
    .map((k) => field(p, k)).filter((c) => c.status === 'found').map((c) => c.items[0]).slice(0, 3);
  const sources = sourcesOf(p);
  const pic = PICTURES[p.id] ?? { places: [], sizes: [] };
  const drawn = new Set([...pic.sizes.flatMap((s) => s.from), ...stats.map((s) => s.label)]);
  const alsoSize = section(p, 6).filter((f) => !drawn.has(f.field));
  const nav = [['owners', 'Owners'], ['size', 'Size'], ['where', 'Where'], ['news', 'News and jobs'], ['check', 'Before you do business'], p.conflicts.length && ['disagree', 'Sources disagree'], ['gaps', 'Not found'], ['sources', 'Sources']].filter(Boolean);

  return (
    <>
      <Header />
      <main className="company">
        <section className="intro">
          <div>
            <h1>{SHORT[p.id]}</h1>
            {p.name_am && <p className="am" lang="am">{p.name_am}</p>}
            <p className="does">{does.value.replace(/\.$/, '')}. <Sources list={does.sources} /></p>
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
              return <div key={s.label}><span className="flabel">{s.label}</span><strong className={main.length > 40 ? 'long' : undefined}>{main}</strong>{extra && <span className="extra">{extra}</span>}<Sources list={s.sources} /></div>;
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

        <section id="owners" className="soft">
          <h2>{(pic.shares && !pic.shares.versions && pic.shares.title) || pic.links?.title || 'Who owns it'}</h2>
          {pic.shares && (
            <>
              {pic.shares.versions && <h3>{pic.shares.title}</h3>}
              <OwnThreads shares={pic.shares} logo={card.logo} name={SHORT[p.id]} dark={card.logoOn === 'dark'} />
              {pic.shares.story && <p>{pic.shares.story}</p>}
              <Sources list={proof(p, pic.shares.from)} />
            </>
          )}
          {!pic.shares && !pic.links && !pic.family && <p className="nf">Owner: not found</p>}
          {pic.links && <><OpenOwners id={p.id} picture={pic.links} /><p>{pic.links.note}{pic.links.open && ' Dotted threads mean we can’t confirm it for today.'}</p><Sources list={proof(p, pic.links.from)} /></>}
          {pic.family && (
            <>
              {pic.shares && <h3 className="next">The group it belongs to</h3>}
              <Family id={p.id} via={pic.via} />
              <Sources list={[...(pic.via ? proof(p, pic.via.from) : []), ...field(p, 'group').items.flatMap((i) => i.sources)]} />
            </>
          )}
        </section>

        <section id="size" className="block wide">
          <h2>How big it is</h2>
          {pic.sizes.length > 0 && <div className={`sizes of-${pic.sizes.length}`}>{pic.sizes.map((s) => <Size key={s.title} s={s} sources={[...proof(p, s.from), ...(s.also ?? []).flatMap(([id, name]) => proof(getProfile(id), [name]))]} />)}</div>}
          {!pic.sizes.length && !alsoSize.length && <p className="nf">Size: not found</p>}
          {alsoSize.length > 0 && <div className="grid"><Rows facts={alsoSize} /></div>}
        </section>

        <div className="two" id="where">
          <Block title="Where it is">
            {pic.places.length > 0 && <Places places={pic.places} />}
            <Rows facts={section(p, 5)} />
          </Block>
          <div>
            <Block title="Who owns and runs it">
              <Rows facts={[...section(p, 3), ...section(p, 4)]} />
              {section(p, 4).length === 0 && <p className="nf">Leaders: not found</p>}
              {field(p, 'owner').status === 'sources_disagree' && <p className="note"><a href="#disagree">Sources disagree about the owner&rsquo;s share</a></p>}
              {[['top_leader', 'who leads it'], ['board', 'the board']].filter(([k]) => field(p, k).status === 'sources_disagree').map(([k, what]) => <p key={k} className="note"><a href="#disagree">Sources disagree about {what}</a></p>)}
            </Block>
            <Block title="What it makes or sells"><Rows facts={section(p, 2)} /></Block>
          </div>
        </div>

        <div className="two" id="news">
          <Block title="What happened lately">{newsOf(p).length ? <Rows facts={newsOf(p)} /> : <p className="nf">News: not found</p>}</Block>
          <Block title="Jobs">
            <Rows facts={section(p, 8)} />
            {openJobs(p).length === 0 && <p className="nf">Jobs open today: not found</p>}
          </Block>
        </div>

        <section id="check" className="soft">
          <h2>Before you do business with it</h2>
          <div className="two">
            <div><h3>Good signs</h3>{section(p, 9).length === 0 && <p className="nf">Not found</p>}{section(p, 9).map((f) => <Signs good key={f.field}><Rows facts={[f]} /></Signs>)}</div>
            <div>
              <h3>Ask them about</h3>
              {section(p, 10).map((f) => <Signs key={f.field}><Rows facts={[f]} /></Signs>)}
              {p.not_found.filter((n) => /court|certificate/i.test(n)).map((n) => (
                <Signs key={n}><div className="fact"><strong>{n}</strong><span>We found none in public pages. That doesn&rsquo;t prove there are none.</span></div></Signs>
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
