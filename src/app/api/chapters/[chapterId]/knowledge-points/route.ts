import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ chapterId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }

  const { chapterId } = await params
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      book: { select: { userId: true } },
      knowledgePoints: {
        orderBy: { order: "asc" },
        include: {
          cache: true,
          progress: {
            where: { userId: session.user.id },
          },
        },
      },
    },
  })

  if (!chapter || chapter.book.userId !== session.user.id) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 })
  }

  const points = chapter.knowledgePoints.map((kp) => ({
    id: kp.id,
    name: kp.name,
    importance: kp.importance,
    difficulty: kp.difficulty,
    summary: kp.summary,
    order: kp.order,
    reviewStatus: kp.progress[0]?.status || "unreviewed",
    hasExplanation: !!kp.cache?.explanation,
    hasExtension: !!kp.cache?.extension,
    nextReviewAt: kp.progress[0]?.nextReviewAt?.toISOString() || null,
    reviewCount: kp.progress[0]?.reviewCount || 0,
  }))

  return NextResponse.json({
    chapterTitle: chapter.title,
    generated: chapter.pointsGenerated,
    points,
  })
}