import { NextResponse } from "next/server";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

const baseURL = process.env.DEEPSEEK_BASE_URL || "https://apihub.agnes-ai.com/v1";
const apiKey = process.env.DEEPSEEK_API_KEY;
const MODEL_NAME = "agnes-2.0-flash";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "请上传图片" }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "图片超过 10MB 限制" }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "请上传图片文件" }, { status: 400 });
    if (!apiKey) return NextResponse.json({ error: "未配置 AI API Key" }, { status: 500 });

    const model = createOpenAI({ apiKey, baseURL });
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");
    const dataUrl = "data:" + file.type + ";base64," + base64;

    const result = await generateText({
      model: model(MODEL_NAME),
      messages: [{
        role: "user",
        content: [
          { type: "text", text: "请提取这张教材目录图片中的所有文字，保持原有的章节层级结构。输出格式：用 # 表示一级标题（章），## 表示二级标题（节），- 表示知识点。只输出文字内容，不要额外解释。" },
          { type: "image", image: dataUrl },
        ],
      }],
      maxOutputTokens: 2000,
      temperature: 0.1,
    });

    const text = result.text || "";
    if (text.includes("# ") || text.includes("- ")) return NextResponse.json({ text });

    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    const formatted = lines.map(l => {
      if (l.match(/^第.*[章节部编]/)) return "# " + l;
      if (l.match(/^[一二三四五六七八九十]+、/)) return "## " + l;
      if (l.match(/^\d+\./)) return "## " + l;
      return "- " + l;
    }).join("\n");

    return NextResponse.json({ text: formatted });
  } catch (err: any) {
    console.error("OCR error:", err);
    return NextResponse.json({ error: "AI 文字识别失败：" + (err?.message || "未知错误"), text: "" });
  }
}
