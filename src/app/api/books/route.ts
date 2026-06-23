import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }
  const books = await prisma.book.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      chapters: {
        orderBy: { order: "asc" },
        include: { _count: { select: { knowledgePoints: true } } },
      },
    },
  })
  return NextResponse.json(books)
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }
  const data = await req.json()
  if (!data.title) {
    return NextResponse.json({ error: "书名不能为空" }, { status: 400 })
  }
  const book = await prisma.book.create({
    data: {
      userId: session.user.id,
      title: data.title,
      author: data.author,
      publisher: data.publisher,
      isbn: data.isbn,
      coverUrl: data.coverUrl,
    },
  })
  return NextResponse.json(book)
}