export default function manifest() {
  return {
    name: 'Kovilpatti Snacks',
    short_name: 'Kovilpatti',
    description: 'Traditional Kovilpatti sweets and snacks, delivered across Chennai.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBF3E4',
    theme_color: '#7A1515',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
