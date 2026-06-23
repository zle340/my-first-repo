import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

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
    },
    update: { status },
  })

  return NextResponse.json({ ok: true })
}