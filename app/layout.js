export const metadata = {
  title: 'PULSE – Coach & Challenges',
  description: 'PULSE V1 : objectifs personnels et défis collectifs de bien-être.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, background: '#F6F1E7', color: '#1E1B16' }}>{children}</body>
    </html>
  );
}
