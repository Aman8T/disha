import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Disha — Student public-service guidance',
  description: 'An independent student information assistant for India.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
