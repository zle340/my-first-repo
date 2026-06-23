/**
 * 模拟知识点生成器 — 当无 AI API key 时使用
 * 基于大纲文本中的标记（如 [重点]、[了解]）和关键词判断重要程度
 */
export function generateMockKnowledgePoints(
  chapterTitle: string,
  outline: string
): Array<{ name: string; importance: number; difficulty: "easy" | "medium" | "hard"; summary: string }> {
  const lines = outline
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"))

  const points: Array<{ name: string; importance: number; difficulty: "easy" | "medium" | "hard"; summary: string }> = []

  for (const line of lines) {
    // 提取知识点名称
    let name = line
      .replace(/^[-*]\s*/, "")
      .replace(/\[重点\]/g, "")
      .replace(/\[了解\]/g, "")
      .replace(/\[难点\]/g, "")
      .trim()

    if (!name || name.length < 2) continue

    // 判断重要程度
    let importance = 3
    if (line.includes("[重点]")) importance = 5
    else if (line.includes("[了解]")) importance = 1
    else if (line.includes("极限") || line.includes("导数") || line.includes("定理") || line.includes("公式")) {
      importance = 4
    }

    // 判断难度
    let difficulty: "easy" | "medium" | "hard" = "medium"
    if (line.includes("[难点]") || line.includes("高阶") || line.includes("隐函数") || line.includes("证明")) {
      difficulty = "hard"
    } else if (line.includes("概念") || line.includes("定义") || line.includes("[了解]")) {
      difficulty = "easy"
    }

    const summary = `${name}是${chapterTitle}中的${difficulty === "hard" ? "重要难点" : difficulty === "easy" ? "基础概念" : "核心内容"}，需要${difficulty === "hard" ? "深入理解并多做练习" : difficulty === "easy" ? "了解其基本定义" : "掌握其原理和应用"}`

    points.push({ name, importance, difficulty, summary })
  }

  // 按重要程度降序排列
  return points.sort((a, b) => b.importance - a.importance)
}

/**
 * 模拟解析生成
 */
export function generateMockExplanation(pointName: string): string {
  const templates: Record<string, string> = {
    default: `${pointName}是数学中一个重要的概念。简单来说，它描述了两个变量之间的对应关系——对于每一个输入，都有唯一的输出与之对应。

理解这个概念的关键在于抓住它的本质：在变化中寻找规律，在规律中把握本质。就像生活中的许多事情一样，看似复杂的变化背后，往往隐藏着简洁的数学规律。

建议结合具体的例题来加深理解，通过"从特殊到一般"的思维方式，逐步掌握这一知识点。`,
  }
  return templates.default || `这是关于「${pointName}」的通俗解释。`
}

/**
 * 模拟拓展（例题）生成
 */
export function generateMockExtension(
  pointName: string,
  _difficulty: string
): Array<{ question: string; answer: string }> {
  return [
    {
      question: `关于「${pointName}」的基础例题：请说明其定义并给出一个实际应用场景。`,
      answer: `【解析】${pointName}的定义因具体内容而异。在实际应用中，这一知识点常用于解决工程、物理、经济等领域的问题。建议回顾教材中的典型例题，并尝试独立完成课后习题来巩固理解。`,
    },
  ]
}