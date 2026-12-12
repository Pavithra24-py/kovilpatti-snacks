import './globals.css';

export const metadata = {
  title: { default: 'Kovilpatti Snacks', template: '%s · Kovilpatti Snacks' },
  description: 'Traditional Kovilpatti sweets and snacks, delivered across Chennai.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
  appleWebApp: { capable: true, title: 'Kovilpatti Snacks', statusBarStyle: 'default' },
};

export const viewport = { themeColor: '#7A1515', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
