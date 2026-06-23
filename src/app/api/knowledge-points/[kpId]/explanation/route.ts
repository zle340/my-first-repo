import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateExplanation } from "@/lib/ai/client"
import { NextResponse } from "next/server"

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ kpId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }

  const { kpId } = await params
  const kp = await prisma.knowledgePoint.findUnique({
    where: { id: kpId },
    include: {
      cache: true,
      chapter: { include: { book: { select: { userId: true, title: true } } } },
    },
  })

  if (!kp || kp.chapter.book.userId !== session.user.id) {
    return NextResponse.json({ error: "知识点不存在" }, { status: 404 })
  }

  // 检查缓存
  if (kp.cache?.explanation) {
    return NextResponse.json({ explanation: kp.cache.explanation })
  }

  try {
    const text = await generateExplanation(
      kp.chapter.book.title,
      kp.chapter.title,
      kp.name,
      kp.difficulty
    )

    // 写入缓存
    await prisma.knowledgePointCache.upsert({
      where: { knowledgePointId: kpId },
      create: { knowledgePointId: kpId, explanation: text, explanationAt: new Date() },
      update: { explanation: text, explanationAt: new Date() },
    })

    return NextResponse.json({ explanation: text })
  } catch {
    return NextResponse.json({ error: "生成失败" }, { status: 500 })
  }
}