import "./globals.css";

export const metadata = { title: "Nova — AI Chatbot", description: "Chat with Nova, your AI assistant." };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-800 dark:bg-slate-950 dark:text-slate-100">{children}</body>
    </html>
  );
}
