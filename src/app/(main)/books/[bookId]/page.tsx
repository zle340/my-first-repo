import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, FileText } from "lucide-react"
import { notFound } from "next/navigation"

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  const { bookId } = await params
  const session = await auth()
  if (!session?.user?.id) { redirect("/login") }

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.user.id },
    include: {
      chapters: {
        orderBy: { order: "asc" },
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

  if (!book) notFound()

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/books">
          <Button variant="ghost" size="icon">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold truncate">{book.title}</h1>
          <p className="text-sm text-muted-foreground truncate">
            {book.author || "未知作者"} · {book.publisher || ""}
          </p>
        </div>
      </div>

      {book.chapters.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <FileText className="h-12 w-12 text-stone-300 mb-3" />
            <p className="text-muted-foreground mb-4">还没有上传大纲</p>
            <Link href={`/books/${book.id}/upload`}>
              <Button>上传大纲</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">章节列表</h2>
            <Link href={`/books/${book.id}/upload`}>
              <Button variant="outline" size="sm">更新大纲</Button>
            </Link>
          </div>
          {book.chapters.map((chapter) => {
            const total = chapter.knowledgePoints.length
            const completed = chapter.knowledgePoints.filter((kp) =>
              kp.progress.some(
                (p) => p.status === "mastered" || p.status === "proficient"
              )
            ).length
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0

            // 计算到期待复习数量
            const now = new Date()
            const dueCount = chapter.knowledgePoints.filter((kp) =>
              kp.progress[0]?.nextReviewAt && new Date(kp.progress[0].nextReviewAt) <= now
            ).length

            return (
              <Link key={chapter.id} href={`/books/${book.id}/chapters/${chapter.id}`}>
                <Card className="hover:border-emerald-200 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-sm truncate">{chapter.title}</h3>
                        {chapter.pointsGenerated && (
                          <Badge variant="secondary" className="text-xs">已生成</Badge>
                        )}
                        {dueCount > 0 && (
                          <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[10px] px-1.5">
                            {dueCount} 待复习
                          </Badge>
                        )}
                      </div>
                      {chapter.pointsGenerated && total > 0 ? (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {completed}/{total} · {pct}%
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-1">
                          {chapter.pointsGenerated ? `${total} 个知识点` : "点击生成知识点"}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-5 w-5 text-stone-300 shrink-0" />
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