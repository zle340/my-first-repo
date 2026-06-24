import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// 间隔复习排期算法 (类似 SM-2 简化版)
function calcNextReview(status: string, reviewCount: number): { nextReviewAt: Date; reviewCount: number } {
  const now = new Date()
  let days = 0
  
  switch (status) {
    case "basic":    days = 1;  break   // 略懂 → 1天后
    case "mastered": days = 3;  break   // 掌握 → 3天后
    case "proficient": days = 7; break  // 熟练 → 7天后
    default:         days = 0;  break   // 未复习 → 立即
  }
  
  // 每多复习一次，间隔延长（上限30天）
  if (reviewCount > 0 && status === "mastered") days = Math.min(days + reviewCount * 2, 14)
  if (reviewCount > 0 && status === "proficient") days = Math.min(days + reviewCount * 3, 30)
  
  const nextReviewAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
  return { nextReviewAt, reviewCount: reviewCount + 1 }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ kpId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }

  const { kpId } = await params
  const { status } = await req.json()

  const validStatuses = ["unreviewed", "basic", "mastered", "proficient"]
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "无效状态" }, { status: 400 })
  }

  // 获取当前进度
  const existing = await prisma.reviewProgress.findUnique({
    where: {
      userId_knowledgePointId: {
        userId: session.user.id,
        knowledgePointId: kpId,
      },
    },
  })

  const reviewCount = existing?.reviewCount ?? 0
  const { nextReviewAt } = calcNextReview(status, reviewCount)

  await prisma.reviewProgress.upsert({
    where: {
      userId_knowledgePointId: {
        userId: session.user.id,
        knowledgePointId: kpId,
      },
    },
    create: {
      userId: session.user.id,
      knowledgePointId: kpId,
      status,
      reviewCount: 1,
      nextReviewAt,
      lastReviewedAt: new Date(),
    },
    update: {
      status,
      reviewCount: reviewCount + 1,
      nextReviewAt,
      lastReviewedAt: new Date(),
    },
  })

  return NextResponse.json({ ok: true, nextReviewAt })
}