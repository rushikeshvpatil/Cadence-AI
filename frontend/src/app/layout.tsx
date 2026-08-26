import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import SessionProvider from "@/components/SessionProvider";

export const metadata: Metadata = {
  title: "Cadence AI | Voice Intelligence & Automated Meeting Minutes",
  description:
    "Real-time voice intelligence, speaker diarization, and structured Minutes of Meeting (MOM) generator.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-zinc-100 antialiased flex flex-col">
        <SessionProvider>
          <Navbar />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
          <footer className="border-t border-surfaceBorder py-6 text-center text-xs text-zinc-500">
            Cadence AI — Voice Intelligence & Meeting Synthesis Engine
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
