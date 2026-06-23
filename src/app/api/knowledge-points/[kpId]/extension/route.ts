import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateExtension } from "@/lib/ai/client"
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
  if (kp.cache?.extension) {
    try {
      return NextResponse.json({ extension: JSON.parse(kp.cache.extension) })
    } catch {
      // fallback
    }
  }

  try {
    const items = await generateExtension(
      kp.chapter.book.title,
      kp.chapter.title,
      kp.name,
      kp.difficulty
    )

    const extensionJson = JSON.stringify(items)
    await prisma.knowledgePointCache.upsert({
      where: { knowledgePointId: kpId },
      create: { knowledgePointId: kpId, extension: extensionJson, extensionAt: new Date() },
      update: { extension: extensionJson, extensionAt: new Date() },
    })

    return NextResponse.json({ extension: items })
  } catch {
    return NextResponse.json({ error: "生成失败" }, { status: 500 })
  }
}