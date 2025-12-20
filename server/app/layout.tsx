import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Playmat Control Panel',
  description: 'Manage and control your IoT sound playback devices',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-serif antialiased bg-gray-50">
        {children}
      </body>
    </html>
  );
}
