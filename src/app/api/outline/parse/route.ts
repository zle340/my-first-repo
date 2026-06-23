import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 })
  }

  const { bookId, markdown } = await req.json()
  if (!bookId || !markdown) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 })
  }

  // 验证书籍归属
  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.user.id },
  })
  if (!book) {
    return NextResponse.json({ error: "书籍不存在" }, { status: 404 })
  }

  // 解析 Markdown：H1 = 章节，其他内容作为大纲
  const lines = markdown.split("\n")
  const chapters: { title: string; outline: string }[] = []
  let currentChapter: { title: string; outline: string } | null = null

  // 识别章节标题的正则：支持 # 标题、第X章/节/讲/部/篇、数字序号标题
  const chapterRegex = /^(?:#\s+|第[一二三四五六七八九十百千万\d]+[章节讲部篇编]|[一二三四五六七八九十]+[、．.]|\d+[、．.])/

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const chapterMatch = trimmed.match(chapterRegex)
    if (chapterMatch) {
      if (currentChapter) chapters.push(currentChapter)
      // 去除序号前缀作为章节名
      const title = trimmed.replace(/^(?:#\s+|第[一二三四五六七八九十百千万\d]+[章节讲部篇编]|[一二三四五六七八九十]+[、．.]|\d+[、．.])\s*/, "")
      currentChapter = { title: title || trimmed, outline: "" }
    } else if (currentChapter) {
      currentChapter.outline += trimmed + "\n"
    }
  }
  if (currentChapter) chapters.push(currentChapter)

  // 如果还是没检测到，把整个文本当作一个章节
  if (chapters.length === 0) {
    // 如果所有行都无法识别为章节结构，将全部内容作为一个章节
    const allText = lines.map((l: string) => l.trim()).filter((l: string) => l).join("\n")
    if (allText.length > 0) {
      chapters.push({ title: "全部内容", outline: allText })
    } else {
      return NextResponse.json({ error: "未检测到章节结构，请确保输入不为空" }, { status: 400 })
    }
  }

  // 删除旧章节，创建新章节
  await prisma.chapter.deleteMany({ where: { bookId } })

  for (let i = 0; i < chapters.length; i++) {
    await prisma.chapter.create({
      data: {
        bookId,
        title: chapters[i].title,
        outline: chapters[i].outline.trim(),
        order: i + 1,
      },
    })
  }

  return NextResponse.json({ chapters: chapters.length })
}