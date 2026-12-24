import companies from '../data/companies.json';
import taxpayers from '../data/taxpayers.json';
import Hero from '../components/Hero';

export default function Home() {
  return <Hero companies={companies} taxpayers={taxpayers} />;
}
