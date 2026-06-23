import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ error: "邮箱和密码为必填" }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "密码至少8位" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: "该邮箱已注册" }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    await prisma.user.create({
      data: { email, passwordHash, name: name || email.split("@")[0] },
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 })
  }
}