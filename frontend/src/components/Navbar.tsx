"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Mic, History, PlusCircle, LogIn, LogOut, User } from "lucide-react";

export default function Navbar() {
  const { data: session } = useSession();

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

          {/* User Auth Section */}
          {session?.user ? (
            <div className="flex items-center gap-3 pl-2 border-l border-surfaceBorder">
              <div className="flex items-center gap-2">
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="w-8 h-8 rounded-full border border-primary/50"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                    {session.user.name?.[0] || "U"}
                  </div>
                )}
                <span className="text-xs font-medium text-zinc-300 hidden sm:inline">
                  {session.user.name?.split(" ")[0]}
                </span>
              </div>

              <button
                onClick={() => signOut()}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-surface transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:text-white hover:bg-surface border border-surfaceBorder transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
