const SECTIONS = [
  ["Professional summary", /\b(summary|profile|objective|about me)\b/i],
  ["Experience", /\b(experience|employment|work history|professional history)\b/i],
  ["Education", /\b(education|academic background|qualifications)\b/i],
  ["Skills", /\b(skills|technical skills|core competencies)\b/i],
  ["Projects", /\b(projects|selected projects|personal projects)\b/i]
];

const ACTION_VERBS = [
  "analyzed", "automated", "built", "collaborated", "created", "delivered", "designed",
  "developed", "directed", "drove", "improved", "increased", "launched", "led", "managed",
  "mentored", "optimized", "organized", "reduced", "resolved", "secured", "streamlined",
  "supported", "transformed"
];

const IMPACT_SIGNAL = /[$€£]\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:%|percent\b|x\b|users?\b|customers?\b|clients?\b|hours?\b|days?\b|weeks?\b|months?\b|years?\b|projects?\b|people\b|teams?\b|revenue\b)/i;
const BULLET = /^(?:[-*•▪]|\d+[.)])\s+/;
const STOP_WORDS = new Set([
  "about", "above", "after", "again", "against", "along", "also", "among", "and", "any",
  "are", "because", "been", "before", "being", "between", "both", "but", "can", "could",
  "during", "each", "for", "from", "have", "into", "its", "more", "most", "must", "not",
  "our", "over", "role", "should", "some", "such", "than", "that", "their", "then", "there",
  "these", "they", "this", "those", "through", "under", "use", "using", "very", "was",
  "were", "what", "when", "where", "which", "while", "will", "with", "within", "work",
  "you", "your", "the", "who", "how", "why", "all", "per", "via"
]);

function countWords(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function extractTerms(text) {
  return new Set((text.toLowerCase().match(/[a-z][a-z0-9+#.]{2,}/g) || [])
    .map((term) => term.replace(/[^a-z0-9+#]/g, ""))
    .filter((term) => term.length >= 3 && !STOP_WORDS.has(term) && !/^\d+$/.test(term)));
}

function matchJobDescription(resumeText, jobDescription) {
  const frequencies = new Map();
  const matcher = /[a-z][a-z0-9+#.]{2,}/gi;
  for (const match of jobDescription.matchAll(matcher)) {
    const term = match[0].toLowerCase().replace(/[^a-z0-9+#]/g, "");
    if (term.length >= 3 && !STOP_WORDS.has(term) && !/^\d+$/.test(term)) {
      frequencies.set(term, (frequencies.get(term) || 0) + 1);
    }
  }

  const keywords = [...frequencies.entries()]
    .sort(([termA, countA], [termB, countB]) => countB - countA || termA.localeCompare(termB))
    .slice(0, 20)
    .map(([term]) => term);
  const resumeTerms = extractTerms(resumeText);
  const matchedKeywords = keywords.filter((term) => resumeTerms.has(term));
  const missingKeywords = keywords.filter((term) => !resumeTerms.has(term));

  return {
    keywordCount: keywords.length,
    overlapPercent: keywords.length ? Math.round(matchedKeywords.length * 100 / keywords.length) : 0,
    matchedKeywords,
    missingKeywords
  };
}

export function analyzeResumeLocally(resumeText, jobDescription = "") {
  const text = resumeText.trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const words = text.split(/\s+/);
  const sections = SECTIONS
    .filter(([, pattern]) => pattern.test(text))
    .map(([label]) => label);
  const quantifiedExamples = lines.filter((line) => IMPACT_SIGNAL.test(line));
  const lowerText = text.toLowerCase();
  const actionVerbCount = ACTION_VERBS.reduce((count, verb) => {
    const matches = lowerText.match(new RegExp(`\\b${verb}\\b`, "g"));
    return count + (matches?.length || 0);
  }, 0);
  const bulletCount = lines.filter((line) => BULLET.test(line)).length;
  const recommendations = [];

  if (!sections.includes("Professional summary")) {
    recommendations.push("Add a brief professional summary that reflects your experience and the roles you want.");
  }
  if (!sections.includes("Experience")) {
    recommendations.push("Add a clearly labeled Experience section so employers can find your work history quickly.");
  }
  if (!sections.includes("Skills")) {
    recommendations.push("Add a focused Skills section with tools and capabilities you can demonstrate.");
  }
  if (quantifiedExamples.length === 0) {
    recommendations.push("Where accurate, show the scale or result of your work with concrete numbers.");
  }
  if (actionVerbCount < 3) {
    recommendations.push("Start experience statements with specific action verbs to make your contribution clearer.");
  }
  if (bulletCount === 0 && words.length > 80) {
    recommendations.push("Break dense paragraphs into concise bullets to make the resume easier to scan.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Review each result for context and make sure the most relevant details are easy to find.");
  }

  return {
    wordCount: countWords(text),
    sections,
    quantifiedStatements: quantifiedExamples.length,
    quantifiedExamples: quantifiedExamples.slice(0, 3),
    actionVerbCount,
    bulletCount,
    recommendations,
    jobMatch: jobDescription.trim() ? matchJobDescription(text, jobDescription) : null
  };
}
