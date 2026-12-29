import { assistantConfig, type FollowUpCategory } from "@/content";

const CATEGORY_RULES: Array<{ category: FollowUpCategory; pattern: RegExp }> = [
  {
    category: "contact",
    pattern:
      /\b(contact|email|e-mail|reach|linkedin|github|connect|get in touch|hire|hiring process|interview)\b/i,
  },
  {
    category: "roles",
    pattern:
      /\b(role|roles|hiring|hire|recruiter|fit|candidate|forward deployed|fde|position|job|opportunit\w*|strongest|skill\w*|career)\b/i,
  },
  {
    category: "production",
    pattern:
      /\b(production|limitation\w*|test\w*|evaluat\w*|reliab\w*|safety|guardrail\w*|ready|risk\w*|fail\w*|security)\b/i,
  },
  {
    category: "agents",
    pattern:
      /\b(agent\w*|langgraph|langchain|mcp|router|routing|tool\w*|orchestrat\w*|workflow\w*)\b/i,
  },
  {
    category: "rag",
    pattern: /\b(rag|retriev\w*|citation\w*|knowledge base|grounding|grounded|embedding\w*|bm25|vector\w*)\b/i,
  },
  {
    category: "architecture",
    pattern:
      /\b(architecture|architect\w*|pipeline|design|diagram|under the hood|how does .* work|how is .* built|system design)\b/i,
  },
];

/**
 * Strips URLs and markdown link targets before matching so that an answer
 * citing github.com (for example) is not mistaken for a contact question.
 */
function stripLinks(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/gi, " ");
}

export function categorizeQuestion(text: string): FollowUpCategory {
  const subject = stripLinks(text);
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(subject)) return rule.category;
  }
  return "general";
}

/**
 * Picks two contextual follow-up questions for the conversation so far.
 * Choosing from a fixed, pre-approved list keeps every chip on-topic and
 * prevents generated text from injecting arbitrary prompt suggestions.
 */
export function pickFollowUps(text: string, max = 2): string[] {
  if (max <= 0) return [];
  const category = categorizeQuestion(text);
  const pool = assistantConfig.followUps[category];
  const fallback = assistantConfig.followUps.general;
  const combined = [...pool, ...fallback];
  const unique: string[] = [];
  for (const item of combined) {
    if (unique.length >= max) break;
    if (!unique.includes(item)) unique.push(item);
  }
  return unique;
}
