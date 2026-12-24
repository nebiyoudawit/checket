import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/noto-sans-ethiopic/400.css';
import '@fontsource/noto-sans-ethiopic/600.css';
import './globals.css';

export const metadata = {
  title: 'CheckET: check an Ethiopian company',
  description: 'Search Ethiopian companies in Amharic or English. Every fact shows its source and date.',
};
export const viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
