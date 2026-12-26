import { analyzeResumeLocally } from "./localResumeAnalysis";

test("extracts resume evidence and role keywords without a backend", () => {
  const result = analyzeResumeLocally(
    [
      "Professional Summary",
      "Product engineer",
      "Experience",
      "- Built an onboarding flow for 5,000 users and improved activation by 24%.",
      "Skills",
      "React, TypeScript, accessibility"
    ].join("\n"),
    "React, TypeScript, accessibility, analytics"
  );

  expect(result.sections).toEqual(["Professional summary", "Experience", "Skills"]);
  expect(result.quantifiedStatements).toBe(1);
  expect(result.quantifiedExamples[0]).toContain("24%");
  expect(result.bulletCount).toBe(1);
  expect(result.jobMatch.matchedKeywords).toEqual(["accessibility", "react", "typescript"]);
  expect(result.jobMatch.missingKeywords).toEqual(["analytics"]);
});

test("returns no job match when no description was provided", () => {
  expect(analyzeResumeLocally("Experience\nBuilt a useful tool.").jobMatch).toBeNull();
});
