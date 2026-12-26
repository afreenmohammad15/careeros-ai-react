import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { analyzeResume } from "../services/api";
import ResumeAnalyzer from "./ResumeAnalyzer";

jest.mock("../services/api", () => ({
  analyzeResume: jest.fn()
}));

const resumeWithEvidence = [
  "Professional Summary",
  "Frontend engineer building accessible products.",
  "Experience",
  "- Built a design system used by 5 teams and improved load time by 30%.",
  "- Led delivery of a dashboard for 2,000 customers.",
  "Education",
  "BSc Computer Science",
  "Skills",
  "React, TypeScript, accessibility"
].join("\n");

const sampleAnalysis = {
  wordCount: 40,
  sections: ["Professional summary", "Experience", "Education", "Skills"],
  quantifiedStatements: 2,
  quantifiedExamples: [
    "- Built a design system used by 5 teams and improved load time by 30%",
    "- Led delivery of a dashboard for 2,000 customers"
  ],
  actionVerbCount: 3,
  bulletCount: 2,
  recommendations: ["Review each result for context and make sure the most relevant details are easy to find."]
};

beforeEach(() => {
  window.localStorage.removeItem("careeros.resumeText");
  window.localStorage.removeItem("careeros.resumeVersions");
  analyzeResume.mockReset().mockResolvedValue(sampleAnalysis);
});

test("sends pasted resume text to the backend and renders its review", async () => {
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: resumeWithEvidence } });
  fireEvent.click(screen.getByRole("button", { name: /review resume/i }));

  await waitFor(() => expect(analyzeResume).toHaveBeenCalledWith(resumeWithEvidence, ""));
  expect(await screen.findByText("REVIEW COMPLETE")).toBeInTheDocument();
  expect(screen.getByText("Structure")).toBeInTheDocument();
  expect(screen.getByText("Next improvements")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Review notes" })).getByText(/improved load time by 30%/i)).toBeInTheDocument();
  expect(screen.getByText(/not an ATS score or hiring prediction/i)).toBeInTheDocument();
});

test("shows a local review when the backend is unavailable", async () => {
  const unavailableError = new Error("Could not connect to CareerOS backend.");
  unavailableError.name = "BackendUnavailableError";
  analyzeResume.mockRejectedValueOnce(unavailableError);
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: resumeWithEvidence } });
  fireEvent.click(screen.getByRole("button", { name: /review resume/i }));

  expect(await screen.findByText("REVIEW COMPLETE")).toBeInTheDocument();
  expect(screen.getByText("Local text guidance")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(/backend did not respond/i);
});

test("shows backend validation errors instead of silently using local analysis", async () => {
  analyzeResume.mockRejectedValueOnce(new Error("Resume text is too short."));
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: resumeWithEvidence } });
  fireEvent.click(screen.getByRole("button", { name: /review resume/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Resume text is too short.");
  expect(screen.queryByText("REVIEW COMPLETE")).not.toBeInTheDocument();
});

test("saves the resume draft in browser storage", () => {
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: "Experience\nBuilt a useful tool." } });
  fireEvent.click(screen.getAllByRole("button", { name: /save draft/i })[0]);

  expect(window.localStorage.getItem("careeros.resumeText")).toBe("Experience\nBuilt a useful tool.");
  expect(screen.getByRole("status")).toHaveTextContent("Draft saved in this browser.");
});

test("compares the current resume with a job description", async () => {
  const jobMatch = {
    matchedKeywords: ["react", "accessibility"],
    missingKeywords: ["typescript"],
    keywordCount: 3,
    overlapPercent: 67
  };
  analyzeResume.mockResolvedValueOnce({ ...sampleAnalysis, jobMatch });
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: resumeWithEvidence } });
  fireEvent.click(screen.getByRole("button", { name: "Job description match" }));
  fireEvent.change(screen.getByLabelText("Job description"), { target: { value: "React accessibility TypeScript" } });
  fireEvent.click(screen.getByRole("button", { name: /compare resume to role/i }));

  await waitFor(() => expect(analyzeResume).toHaveBeenCalledWith(resumeWithEvidence, "React accessibility TypeScript"));
  expect(await screen.findByText(/67/)).toBeInTheDocument();
  expect(screen.getByText("typescript")).toBeInTheDocument();
  expect(screen.getByText(/not an ATS score/i)).toBeInTheDocument();
});

test("updates the builder preview and prints the selected layout", () => {
  const print = jest.spyOn(window, "print").mockImplementation(() => {});
  render(<ResumeAnalyzer />);
  fireEvent.click(screen.getByRole("button", { name: "Resume builder" }));
  fireEvent.change(screen.getByLabelText("Resume content"), { target: { value: "Avery Example\nExperience\nBuilt a helpful tool." } });

  expect(screen.getByLabelText("Resume print preview")).toHaveTextContent("Avery Example");
  fireEvent.click(screen.getByRole("button", { name: "Startup" }));
  expect(screen.getByLabelText("Resume print preview")).toHaveClass("template-startup");
  fireEvent.click(screen.getByRole("button", { name: "Classic" }));
  expect(screen.getByRole("button", { name: "Classic" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: /print \/ save pdf/i }));
  expect(print).toHaveBeenCalledTimes(1);
  print.mockRestore();
});

test("saves, loads, and deletes named resume versions", () => {
  const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
  render(<ResumeAnalyzer />);
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: "Experience\nBuilt the original tool." } });
  fireEvent.click(screen.getByRole("button", { name: /Saved versions/ }));
  fireEvent.change(screen.getByLabelText("Version name"), { target: { value: "Frontend roles" } });
  fireEvent.click(screen.getByRole("button", { name: "Save version" }));

  expect(screen.getByText("Frontend roles")).toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem("careeros.resumeVersions"))).toHaveLength(1);

  fireEvent.click(screen.getByRole("button", { name: "Resume review" }));
  fireEvent.change(screen.getByLabelText("Or paste your resume text"), { target: { value: "Experience\nChanged draft." } });
  fireEvent.click(screen.getByRole("button", { name: /Saved versions/ }));
  fireEvent.click(screen.getByRole("button", { name: "Load" }));
  expect(screen.getByLabelText("Or paste your resume text")).toHaveValue("Experience\nBuilt the original tool.");

  fireEvent.click(screen.getByRole("button", { name: /Saved versions/ }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(screen.queryByText("Frontend roles")).not.toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem("careeros.resumeVersions"))).toHaveLength(0);
  confirm.mockRestore();
});
