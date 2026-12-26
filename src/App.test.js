import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

test("opens in the career overview with navigation to the workspace tools", () => {
  window.localStorage.removeItem("careeros.resumeText");
  window.localStorage.removeItem("careeros.profile");
  render(<App />);

  expect(screen.getByRole("heading", { name: /welcome back, there/i })).toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "CareerOS navigation" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /discover roles/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /applications/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /career studio/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /interview practice/i })).toBeInTheDocument();
  expect(screen.queryByLabelText("Or paste your resume text")).not.toBeInTheDocument();
});

test("workspace navigation opens jobs, tracking, resume, career, and interview tools", () => {
  render(<App />);

  fireEvent.click(screen.getByRole("button", { name: /discover roles/i }));
  expect(screen.getByRole("heading", { name: "Find real openings" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /applications/i }));
  expect(screen.getByRole("heading", { name: "Application tracker" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Resume review" }));
  expect(screen.getByLabelText("Or paste your resume text")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Career Studio" }));
  expect(screen.getByRole("heading", { name: "Career Studio" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Interview practice" }));
  expect(screen.getByRole("heading", { name: "Interview questions" })).toBeInTheDocument();
});

test("legacy workspace links route to their connected pages", async () => {
  window.history.replaceState(null, "", `${window.location.pathname}#applications`);
  render(<App />);
  expect(screen.getByRole("heading", { name: "Application tracker" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: /find openings in india/i }));
  expect(await screen.findByRole("heading", { name: "Find real openings" })).toBeInTheDocument();
  window.history.replaceState(null, "", window.location.pathname);
});
