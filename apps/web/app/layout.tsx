import "./globals.css";

export const metadata = { title: "Игротека" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="igroteka">{children}</body>
    </html>
  );
}
