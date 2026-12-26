import { loadLocalApplications, LOCAL_APPLICATIONS_KEY, saveLocalApplications } from "./localApplications";

beforeEach(() => {
  window.localStorage.removeItem(LOCAL_APPLICATIONS_KEY);
});

test("reads and writes valid application records in browser storage", () => {
  const applications = [{
    id: "application-1",
    jobTitle: "Product Designer",
    company: "Northstar Labs",
    status: "APPLIED",
    appliedAt: "2026-12-26"
  }];

  saveLocalApplications(applications);

  expect(loadLocalApplications()).toEqual(applications);
});

test("reports malformed saved application data instead of hiding it", () => {
  window.localStorage.setItem(LOCAL_APPLICATIONS_KEY, "{invalid");

  expect(() => loadLocalApplications()).toThrow(/could not be read/i);
});
