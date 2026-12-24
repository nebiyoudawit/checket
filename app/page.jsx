import Hero from '../components/Hero';
import { profiles } from '../lib/profiles.mjs';

export default function Home() {
  return <Hero facts={profiles.reduce((n, p) => n + p.facts.length, 0)} companies={profiles.length} />;
}
