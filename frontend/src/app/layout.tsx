import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Cadence | A Personal Archive of Human Conversations",
  description:
    "Voice intelligence, speaker diarization, and structured synthesized memory.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bgApp text-textMain antialiased flex flex-col transition-colors duration-200">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          {children}
        </main>
        <footer className="border-t border-borderApp/50 py-6 text-center text-[11px] text-textSubtle font-mono">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            <span>CADENCE № ARCHIVE</span>
            <span>VOICE INTELLIGENCE & SYNTHESIZED MEMORY</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
