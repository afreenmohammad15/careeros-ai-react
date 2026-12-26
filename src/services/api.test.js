import { analyzeResume } from "./api";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test("posts resume text to the unauthenticated analysis endpoint", async () => {
  const result = {
    wordCount: 3,
    sections: ["Experience"],
    quantifiedStatements: 0,
    quantifiedExamples: [],
    actionVerbCount: 1,
    bulletCount: 1,
    recommendations: ["Add a summary."]
  };
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify(result)
  });

  await expect(analyzeResume("Experience\nBuilt a tool.")).resolves.toEqual(result);
  expect(global.fetch).toHaveBeenCalledWith("http://localhost:8080/api/resume/analyze", expect.objectContaining({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resumeText: "Experience\nBuilt a tool." })
  }));
});

test("reports backend validation failures to the user", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 400,
    text: async () => JSON.stringify({ resumeText: "Resume text is required" })
  });

  await expect(analyzeResume("")).rejects.toThrow("Resume text is required");
});

test("reports when the backend cannot be reached", async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

  await expect(analyzeResume("Resume text")).rejects.toMatchObject({
    name: "BackendUnavailableError",
    message: expect.stringMatching(/Could not connect to CareerOS backend/)
  });
});

test("includes a job description only when matching is requested", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify({ jobMatch: { keywordCount: 1 } })
  });

  await analyzeResume("Resume text", "Java developer");

  expect(global.fetch).toHaveBeenCalledWith("http://localhost:8080/api/resume/analyze", expect.objectContaining({
    body: JSON.stringify({ resumeText: "Resume text", jobDescription: "Java developer" })
  }));
});
