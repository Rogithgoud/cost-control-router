// src/router_agent.js
/**
 * Rule-based router agent.
 * Exports classifyPrompt(prompt, metadata) -> { difficulty, reason }
 *
 * Difficulty values: "simple", "medium", "hard"
 *
 * Heuristics (intentionally simple so you understand & tune them):
 * - If prompt has explicit short-summary keywords OR is short -> simple
 * - If prompt asks to "write code" or contains "implement", "debug" -> medium
 * - If prompt asks for deep analysis, design, multi-step reasoning, or is long -> hard
 *
 * You can later replace this module with a small fine-tuned model.
 */

function countWords(s) {
  if (!s) return 0;
  return String(s).trim().split(/\s+/).filter(Boolean).length;
}

function containsAny(text, arr) {
  if (!text) return false;
  const t = text.toLowerCase();
  return arr.some((k) => t.includes(k));
}

async function classifyPrompt(prompt, metadata = {}) {
  // Normalize
  const p = String(prompt || '').trim();
  const words = countWords(p);

  // Keyword buckets
  const simpleKeywords = ['summarize', 'short summary', 'in brief', 'bullet', 'tl;dr', 'one-liner'];
  const mediumKeywords = ['write code', 'implement', 'debug', 'fix', 'algorithm', 'leetcode', 'optimize'];
  const hardKeywords = ['design', 'architecture', 'compare', 'analysis', 'research', 'long explanation', 'trade-off', 'pros and cons'];

  // 1) Very short prompts that ask to summarize -> simple
  if (words <= 30 && containsAny(p, simpleKeywords)) {
    return { difficulty: 'simple', reason: 'short + summary keyword' };
  }

  // 2) Medium: code/implementation requests or explicit "write a function"
  if (containsAny(p, mediumKeywords)) {
    return { difficulty: 'medium', reason: 'contains code/implementation keyword' };
  }

  // 3) Hard: explicit design/analysis requests or very long prompt
  if (containsAny(p, hardKeywords) || words > 200) {
    return { difficulty: 'hard', reason: words > 200 ? 'long prompt' : 'design/analysis keyword' };
  }

  // 4) Fallback: if user provides metadata hint (optional), use it
  if (metadata && metadata.difficulty) {
    const hint = String(metadata.difficulty).toLowerCase();
    if (['simple', 'medium', 'hard'].includes(hint)) {
      return { difficulty: hint, reason: 'metadata_hint' };
    }
  }

  // 5) Default: simple
  return { difficulty: 'simple', reason: 'default' };
}

module.exports = { classifyPrompt };
