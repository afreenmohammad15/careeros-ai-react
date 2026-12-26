import { render, screen } from "@testing-library/react";
import App from "./App";

test("opens directly into the resume-only workspace", () => {
  window.localStorage.removeItem("careeros.resumeText");
  render(<App />);

  expect(screen.getByRole("heading", { name: /make your experience easier to see/i })).toBeInTheDocument();
  expect(screen.getByLabelText("Or paste your resume text")).toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "Resume tools" })).toBeInTheDocument();
  expect(screen.queryByText(/discover roles|applications|interview practice/i)).not.toBeInTheDocument();
});
