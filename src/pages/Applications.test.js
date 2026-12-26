import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Applications, { applicationsToCsv } from "./Applications";
import { addExternalApplication, deleteApplication, getMyApplications, updateApplication } from "../services/api";
import { LOCAL_APPLICATIONS_KEY } from "../services/localApplications";

jest.mock("../services/api", () => ({
  addExternalApplication: jest.fn(),
  deleteApplication: jest.fn(),
  getMyApplications: jest.fn(),
  updateApplication: jest.fn()
}));

const exampleApplication = {
  id: 18,
  jobId: null,
  jobTitle: "Frontend Engineer",
  company: "Goodworks",
  status: "APPLIED",
  appliedAt: "2026-10-12T00:00:00",
  followUpDate: null,
  notes: "",
  sourceUrl: "https://example.com/jobs/18",
  updatedAt: "2026-10-12T00:00:00"
};

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.removeItem(LOCAL_APPLICATIONS_KEY);
  getMyApplications.mockResolvedValue([exampleApplication]);
});

test("updates a saved application's status and follow-up date", async () => {
  updateApplication.mockResolvedValue({
    ...exampleApplication,
    status: "INTERVIEW",
    followUpDate: "2026-10-20",
    updatedAt: "2026-10-14T00:00:00"
  });
  render(<Applications token="test-token" />);
  expect(screen.getByText(/apply on the employer or job-board website first/i)).toBeInTheDocument();

  fireEvent.change(await screen.findByLabelText("Status"), { target: { value: "INTERVIEW" } });
  fireEvent.change(screen.getByLabelText("Next follow-up"), { target: { value: "2026-10-20" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(updateApplication).toHaveBeenCalledWith("test-token", 18, {
    status: "INTERVIEW",
    appliedAt: "2026-10-12",
    followUpDate: "2026-10-20",
    notes: ""
  }));
  expect(await screen.findByText("Updated Frontend Engineer at Goodworks.")).toBeInTheDocument();
});

test("adds an application submitted outside CareerOS", async () => {
  addExternalApplication.mockResolvedValue({
    ...exampleApplication,
    id: 19,
    jobTitle: "Product Analyst",
    company: "Fieldwork",
    sourceUrl: null
  });
  render(<Applications token="test-token" />);
  fireEvent.click(screen.getAllByRole("button", { name: /add an application/i })[0]);

  fireEvent.change(screen.getByLabelText("Job title"), { target: { value: "Product Analyst" } });
  fireEvent.change(screen.getByLabelText("Company"), { target: { value: "Fieldwork" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to tracker" }));

  await waitFor(() => expect(addExternalApplication).toHaveBeenCalledWith("test-token", expect.objectContaining({
    jobTitle: "Product Analyst",
    company: "Fieldwork"
  })));
  expect(await screen.findByText("Product Analyst")).toBeInTheDocument();
});

test("adds, updates, and removes applications in browser storage without an account", async () => {
  render(<Applications />);
  fireEvent.click(screen.getAllByRole("button", { name: /add an application/i })[0]);
  fireEvent.change(screen.getByLabelText("Job title"), { target: { value: "Product Designer" } });
  fireEvent.change(screen.getByLabelText("Company"), { target: { value: "Northstar Labs" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to tracker" }));

  expect(await screen.findByText("Product Designer")).toBeInTheDocument();
  let stored = JSON.parse(window.localStorage.getItem(LOCAL_APPLICATIONS_KEY));
  expect(stored).toHaveLength(1);
  expect(stored[0]).toEqual(expect.objectContaining({
    jobTitle: "Product Designer",
    company: "Northstar Labs",
    status: "APPLIED"
  }));

  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "INTERVIEW" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await waitFor(() => {
    stored = JSON.parse(window.localStorage.getItem(LOCAL_APPLICATIONS_KEY));
    expect(stored[0].status).toBe("INTERVIEW");
  });

  window.confirm = jest.fn(() => true);
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  await waitFor(() => expect(JSON.parse(window.localStorage.getItem(LOCAL_APPLICATIONS_KEY))).toEqual([]));
});

test("removes an application from the tracker", async () => {
  deleteApplication.mockResolvedValue(null);
  window.confirm = jest.fn(() => true);
  render(<Applications token="test-token" />);

  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));

  await waitFor(() => expect(deleteApplication).toHaveBeenCalledWith("test-token", 18));
  expect(await screen.findByText(/start keeping track/i)).toBeInTheDocument();
});

test("exports CSV fields safely, including quotes and spreadsheet formulas", () => {
  expect(applicationsToCsv([{
    ...exampleApplication,
    jobTitle: '=HYPERLINK("https://example.com","click")',
    company: "Goodworks, Inc.",
    notes: "First line\nSecond line"
  }])).toBe([
    '"Job title","Company","Status","Date applied","Next follow-up","Job link","Notes"',
    `"'=HYPERLINK(""https://example.com"",""click"")","Goodworks, Inc.","Applied","2026-10-12","","https://example.com/jobs/18","First line\nSecond line"`
  ].join("\r\n"));
});
