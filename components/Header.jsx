import Link from 'next/link';
import CompanySearch from './CompanySearch';
import Logo from './Logo';

export function Nav() {
  return (
    <nav aria-label="Main">
      <Link href="/companies">Companies</Link>
      <Link href="/compare">Compare</Link>
      <Link href="/owners">Owners</Link>
      <Link href="/news">News and jobs</Link>
    </nav>
  );
}

export default function Header() {
  return (
    <header className="bar">
      <Link href="/" aria-label="CheckET home"><Logo /></Link>
      <CompanySearch compact id="top" />
      <Nav />
    </header>
  );
}
