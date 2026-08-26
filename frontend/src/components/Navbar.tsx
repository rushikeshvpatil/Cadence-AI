import Link from "next/link";
import { Mic, Radio, History, PlusCircle } from "lucide-react";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-surfaceBorder bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform">
            <Mic className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              Cadence <span className="text-primary">AI</span>
            </span>
            <span className="text-[10px] text-zinc-400 block -mt-1 tracking-wider uppercase">
              Meeting Intelligence
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:text-white hover:bg-surface transition-colors"
          >
            <History className="w-4 h-4" />
            <span>Meetings</span>
          </Link>
          <Link
            href="/upload"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Meeting</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
