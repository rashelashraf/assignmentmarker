/**
 * LLM Service — Assignment Feedback Generator
 *
 * Providers: gemini (free), anthropic, groq (free), openrouter (free)
 * Set LLM_PROVIDER in .env
 */

function buildSystemPrompt(totalMarks) {
  return `You are an experienced university assessor providing detailed, constructive feedback on student assignments. You assess work against a provided rubric with grade columns: HD (High Distinction), D (Distinction), C (Credit), P (Pass), and F (Fail).

GRADING SCALE:
- HD (High Distinction): 85-100% of criterion marks — Outstanding, exceeds expectations
- D (Distinction): 75-84% — Very good, above average quality  
- C (Credit): 65-74% — Good, competent work meeting expectations
- P (Pass): 50-64% — Satisfactory, meets minimum requirements
- F (Fail): 0-49% — Does not meet minimum requirements

TOTAL MARKS for this assessment: ${totalMarks}

Analyze the student's submission against EACH criterion in the rubric. Return ONLY a valid JSON object with this exact structure:

{
  "criterion_scores": [
    {
      "criterion_name": "Name of criterion from rubric",
      "criterion_number": 1,
      "max_marks": <marks allocated for this criterion>,
      "awarded_grade": "HD|D|C|P|F",
      "awarded_marks": <numeric marks awarded>,
      "feedback": "2-3 sentences explaining why this grade was given, referencing specific aspects of the student's work",
      "strengths": ["specific strength 1", "specific strength 2"],
      "improvements": ["specific actionable improvement 1", "specific actionable improvement 2"]
    }
  ],
  "overall_comment": "A comprehensive 3-5 sentence summary of the student's performance across all criteria, acknowledging key strengths and providing an encouraging but honest assessment of areas for growth"
}

IMPORTANT RULES:
- The sum of all max_marks across criteria MUST equal ${totalMarks}
- awarded_marks must not exceed max_marks for any criterion
- Be specific — reference actual content from the student's work in feedback
- Provide actionable, constructive improvement suggestions
- Maintain a professional, encouraging, and educational tone
- If the rubric has mark allocations per criterion, follow them exactly
- If no mark allocations are given, distribute ${totalMarks} marks equally across criteria
- Return ONLY valid JSON — no markdown, no explanation, no preamble`;
}

// ── Helpers ─────────────────────────────────
function truncate(text, max = 30000) {
  return text.length > max ? text.substring(0, max) + "\n[... truncated ...]" : text;
}

function extractJSON(raw) {
  try {
    return JSON.parse(raw.replace(/```json\s*/g, "").replace(/```/g, "").trim());
  } catch {}
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) return JSON.parse(match[0]);
  throw new Error("Failed to parse LLM JSON response: " + raw.substring(0, 500));
}

function sanitizeResult(parsed, totalMarks) {
  const result = {
    criterion_scores: [],
    overall_comment: parsed.overall_comment || "",
  };

  if (Array.isArray(parsed.criterion_scores)) {
    result.criterion_scores = parsed.criterion_scores.map((c, idx) => ({
      criterion_name: c.criterion_name || `Criterion ${idx + 1}`,
      criterion_number: c.criterion_number || idx + 1,
      max_marks: typeof c.max_marks === "number" ? c.max_marks : 0,
      awarded_grade: ["HD", "D", "C", "P", "F"].includes(c.awarded_grade) ? c.awarded_grade : "P",
      awarded_marks: typeof c.awarded_marks === "number" ? Math.min(c.awarded_marks, c.max_marks || totalMarks) : 0,
      feedback: c.feedback || "",
      strengths: Array.isArray(c.strengths) ? c.strengths.map(String) : [],
      improvements: Array.isArray(c.improvements) ? c.improvements.map(String) : [],
    }));
  }

  return result;
}

function buildUserMessage(rubricText, answerText) {
  return `RUBRIC:\n${truncate(rubricText)}\n\n---\n\nSTUDENT SUBMISSION:\n${truncate(answerText)}`;
}

// ═══════════════════════════════════════════════
// PROVIDER: Google Gemini (FREE)
// ═══════════════════════════════════════════════
async function callGemini(systemPrompt, userMessage) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set. Get free key: https://aistudio.google.com/apikey");

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts: [{ text: userMessage }] }],
      generationConfig: { maxOutputTokens: 8192, temperature: 0.3 },
    }),
  });

  if (!res.ok) throw new Error(`Gemini error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";

  return {
    text,
    input_tokens: data.usageMetadata?.promptTokenCount || 0,
    output_tokens: data.usageMetadata?.candidatesTokenCount || 0,
    model: `gemini/${model}`,
  };
}

// ═══════════════════════════════════════════════
// PROVIDER: Anthropic Claude (PAID)
// ═══════════════════════════════════════════════
async function callAnthropic(systemPrompt, userMessage) {
  const Anthropic = require("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const msg = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514",
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return {
    text,
    input_tokens: msg.usage?.input_tokens || 0,
    output_tokens: msg.usage?.output_tokens || 0,
    model: msg.model || "claude-sonnet",
  };
}

// ═══════════════════════════════════════════════
// PROVIDER: Groq (FREE)
// ═══════════════════════════════════════════════
async function callGroq(systemPrompt, userMessage) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not set. Get free key: https://console.groq.com");

  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model, max_tokens: 8192, temperature: 0.3,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }],
    }),
  });

  if (!res.ok) throw new Error(`Groq error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content || "",
    input_tokens: data.usage?.prompt_tokens || 0,
    output_tokens: data.usage?.completion_tokens || 0,
    model: `groq/${model}`,
  };
}

// ═══════════════════════════════════════════════
// PROVIDER: OpenRouter (FREE models)
// ═══════════════════════════════════════════════
async function callOpenRouter(systemPrompt, userMessage) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not set. Get free key: https://openrouter.ai/keys");

  const model = process.env.OPENROUTER_MODEL || "deepseek/deepseek-r1:free";

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model, max_tokens: 8192, temperature: 0.3,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }],
    }),
  });

  if (!res.ok) throw new Error(`OpenRouter error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content || "",
    input_tokens: data.usage?.prompt_tokens || 0,
    output_tokens: data.usage?.completion_tokens || 0,
    model: `openrouter/${model}`,
  };
}

// ═══════════════════════════════════════════════
// MAIN ENTRY POINT
// ═══════════════════════════════════════════════
async function analyzeAssignment(rubricText, answerText, totalMarks = 20) {
  const provider = (process.env.LLM_PROVIDER || "gemini").toLowerCase();
  console.log(`  → LLM Provider: ${provider}`);

  const systemPrompt = buildSystemPrompt(totalMarks);
  const userMessage = buildUserMessage(rubricText, answerText);
  const startTime = Date.now();

  let llmResult;
  switch (provider) {
    case "gemini": case "google": llmResult = await callGemini(systemPrompt, userMessage); break;
    case "anthropic": case "claude": llmResult = await callAnthropic(systemPrompt, userMessage); break;
    case "groq": llmResult = await callGroq(systemPrompt, userMessage); break;
    case "openrouter": llmResult = await callOpenRouter(systemPrompt, userMessage); break;
    default: throw new Error(`Unknown LLM_PROVIDER: "${provider}". Use: gemini, anthropic, groq, openrouter`);
  }

  const processingTime = Date.now() - startTime;
  const parsed = extractJSON(llmResult.text);
  const result = sanitizeResult(parsed, totalMarks);

  return {
    ...result,
    rawResponse: llmResult.text,
    input_tokens: llmResult.input_tokens,
    output_tokens: llmResult.output_tokens,
    model: llmResult.model,
    processingTime,
  };
}

module.exports = { analyzeAssignment };
