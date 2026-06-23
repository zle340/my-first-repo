import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, BookOpen, ChevronRight } from "lucide-react"

export default async function BooksPage() {
  const session = await auth()
  if (!session?.user?.id) { redirect("/login") }

  const books = await prisma.book.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      chapters: {
        include: {
          knowledgePoints: {
            include: {
              progress: {
                where: { userId: session.user.id },
              },
            },
          },
        },
      },
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">我的书籍</h1>
        <Link href="/books/new">
          <Button size="sm" className="gap-1">
            <Plus className="h-4 w-4" />
            添加书籍
          </Button>
        </Link>
      </div>

      {books.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <BookOpen className="h-12 w-12 text-stone-300 mb-3" />
            <p className="text-muted-foreground mb-4">还没有添加任何书籍</p>
            <Link href="/books/new">
              <Button>添加第一本书</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {books.map((book) => {
            const totalPoints = book.chapters.reduce(
              (sum, ch) => sum + ch.knowledgePoints.length,
              0
            )
            const completedPoints = book.chapters.reduce(
              (sum, ch) =>
                sum +
                ch.knowledgePoints.filter((kp) =>
                  kp.progress.some(
                    (p) => p.status === "mastered" || p.status === "proficient"
                  )
                ).length,
              0
            )
            const progress = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0

            return (
              <Link key={book.id} href={`/books/${book.id}`}>
                <Card className="hover:border-emerald-200 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    {book.coverUrl ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="h-16 w-12 object-cover rounded shadow-sm"
                      />
                    ) : (
                      <div className="h-16 w-12 bg-stone-200 rounded flex items-center justify-center">
                        <BookOpen className="h-5 w-5 text-stone-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{book.title}</h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {book.author || "未知作者"} · {book.publisher || ""}
                      </p>
                      {totalPoints > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">{progress}%</span>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {book.chapters.length} 个章节 · {totalPoints} 个知识点
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-stone-300" />
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}