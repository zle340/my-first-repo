import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { BookOpen, Brain, TrendingUp, Clock, ChevronRight } from "lucide-react"

export default async function Home() {
  const session = await auth()
  
  if (!session?.user?.id) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 bg-gradient-to-b from-emerald-50 to-white">
        <div className="text-center max-w-lg">
          <div className="mb-6">
            <Brain className="h-16 w-16 text-emerald-600 mx-auto mb-2" />
            <h1 className="text-3xl font-bold text-stone-800">复习助手</h1>
            <p className="text-stone-500 mt-2">用间隔复习和主动回忆，真正掌握知识</p>
          </div>
          <div className="flex gap-3 justify-center">
            <Link href="/login">
              <Button size="lg" className="px-8">登录</Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="px-8">注册</Button>
            </Link>
          </div>
          <div className="mt-12 grid grid-cols-3 gap-4 text-left">
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <BookOpen className="h-5 w-5 text-emerald-600 mb-2" />
              <h3 className="font-medium text-sm">上传大纲</h3>
              <p className="text-xs text-stone-500 mt-1">文本粘贴或图片识别</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <Brain className="h-5 w-5 text-emerald-600 mb-2" />
              <h3 className="font-medium text-sm">AI 生成</h3>
              <p className="text-xs text-stone-500 mt-1">自动提取知识点</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <TrendingUp className="h-5 w-5 text-emerald-600 mb-2" />
              <h3 className="font-medium text-sm">间隔复习</h3>
              <p className="text-xs text-stone-500 mt-1">科学安排复习</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 已登录：显示统计面板
  const books = await prisma.book.findMany({
    where: { userId: session.user.id },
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
    orderBy: { createdAt: "desc" },
  })

  const totalKps = books.reduce((s, b) => s + b.chapters.reduce((s2, c) => s2 + c.knowledgePoints.length, 0), 0)
  const now = new Date()
  
  const dueKps = books.flatMap(b => b.chapters.flatMap(c => 
    c.knowledgePoints.filter(kp => 
      kp.progress[0]?.nextReviewAt && new Date(kp.progress[0].nextReviewAt) <= now
    ).map(kp => ({
      ...kp,
      bookTitle: b.title,
      chapterTitle: c.title,
      chapterId: c.id,
      bookId: b.id,
    }))
  )).slice(0, 5)

  const mastered = books.reduce((s, b) => s + b.chapters.reduce((s2, c) => 
    s2 + c.knowledgePoints.filter(kp => 
      kp.progress[0]?.status === "mastered" || kp.progress[0]?.status === "proficient"
    ).length, 0
  ), 0)

  const chaptersWithContent = books.filter(b => b.chapters.length > 0)

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">我的学习</h1>
        <Link href="/books/new">
          <Button size="sm" className="gap-1">
            <BookOpen className="h-4 w-4" />
            添加书籍
          </Button>
        </Link>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-emerald-700">{books.length}</p>
            <p className="text-xs text-muted-foreground">书籍</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-emerald-700">{totalKps}</p>
            <p className="text-xs text-muted-foreground">知识点</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{dueKps.length}</p>
            <p className="text-xs text-muted-foreground">待复习</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-blue-700">{mastered}</p>
            <p className="text-xs text-muted-foreground">已掌握</p>
          </CardContent>
        </Card>
      </div>

      {/* 到期待复习 */}
      {dueKps.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600" />
            <h2 className="font-semibold text-sm">待复习知识点</h2>
          </div>
          <div className="space-y-1.5">
            {dueKps.map((kp) => (
              <Link key={kp.id} href={`/books/${kp.bookId}/chapters/${kp.chapterId}`}>
                <Card className="hover:border-amber-200 transition-colors cursor-pointer">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{kp.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {kp.bookTitle} · {kp.chapterTitle}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-stone-300 shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 书籍快速入口 */}
      {chaptersWithContent.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-sm">快速复习</h2>
          <div className="space-y-1.5">
            {chaptersWithContent.slice(0, 5).map((book) => (
              <Link key={book.id} href={`/books/${book.id}`}>
                <Card className="hover:border-emerald-200 transition-colors cursor-pointer">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{book.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {book.chapters.length} 个章节 · {
                          book.chapters.reduce((s, c) => s + c.knowledgePoints.length, 0)
                        } 个知识点
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-stone-300 shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {books.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <BookOpen className="h-12 w-12 text-stone-300 mb-3" />
            <p className="text-muted-foreground mb-4">还没有添加任何书籍</p>
            <Link href="/books/new">
              <Button>添加第一本书</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}