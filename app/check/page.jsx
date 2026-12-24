import Header from '../../components/Header';
import LiveCheck from '../../components/LiveCheck';

export const metadata = { title: 'Live check | CheckET' };

export default async function Check({ searchParams }) {
  const { name } = await searchParams;
  const typed = String([name].flat()[0] ?? '').trim().slice(0, 120);
  return (
    <>
      <Header />
      <main className="plain live"><LiveCheck key={typed} name={typed} /></main>
    </>
  );
}
