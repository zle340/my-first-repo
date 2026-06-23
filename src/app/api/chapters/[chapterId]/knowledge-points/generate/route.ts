import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateKnowledgePoints } from "@/lib/ai/client"
import { NextResponse } from "next/server"

export async function POST(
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
    include: { book: { select: { userId: true, title: true } } },
  })

  if (!chapter || chapter.book.userId !== session.user.id) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 })
  }

  if (chapter.pointsGenerated) {
    return NextResponse.json({ error: "知识点已生成" }, { status: 400 })
  }

  // 使用章节已存储的大纲内容
  const outline = chapter.outline || chapter.title

  try {
    const result = await generateKnowledgePoints(
      chapter.book.title,
      chapter.title,
      outline
    )

    // 批量写入知识点
    const points = result.knowledgePoints
    // 按重要程度降序排列
    points.sort((a, b) => b.importance - a.importance)

    for (let i = 0; i < points.length; i++) {
      await prisma.knowledgePoint.create({
        data: {
          chapterId,
          name: points[i].name,
          importance: points[i].importance,
          difficulty: points[i].difficulty,
          summary: points[i].summary,
          order: i + 1,
        },
      })
    }

    await prisma.chapter.update({
      where: { id: chapterId },
      data: { pointsGenerated: true },
    })

    return NextResponse.json({ count: points.length })
  } catch (err) {
    console.error("AI generation failed:", err)
    return NextResponse.json({ error: "生成失败，请重试" }, { status: 500 })
  }
}