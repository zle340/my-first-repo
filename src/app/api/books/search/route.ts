import { NextResponse } from "next/server"
import { searchBook } from "@/lib/books/search"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")
  const type = searchParams.get("type") as "isbn" | "title"

  if (!q || !type) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 })
  }

  const results = await searchBook(q, type)
  return NextResponse.json(results)
}