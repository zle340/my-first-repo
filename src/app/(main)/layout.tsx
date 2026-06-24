"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { BookOpen, Home, User, LogOut } from "lucide-react"

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const tabs = [
    { href: "/", label: "首页", icon: Home },
    { href: "/books", label: "书籍", icon: BookOpen },
    { href: "/profile", label: "我的", icon: User },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 bg-white border-b border-stone-200">
        <div className="flex items-center justify-between px-4 h-14 max-w-4xl mx-auto w-full">
          <Link href="/" className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-700" />
            <span className="font-semibold text-lg">复习助手</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 pb-16 max-w-4xl mx-auto w-full px-4 py-4">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-stone-200">
        <div className="flex items-center justify-around max-w-4xl mx-auto h-14">
          {tabs.map((tab) => {
            const active = pathname.startsWith(tab.href)
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-0.5 px-4 py-1 ${
                  active ? "text-emerald-700" : "text-stone-400"
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span className="text-xs">{tab.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}