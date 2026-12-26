export const LOCAL_APPLICATIONS_KEY = "careeros.applications";

function isApplicationRecord(application) {
  return application
    && (typeof application.id === "string" || typeof application.id === "number")
    && typeof application.jobTitle === "string"
    && typeof application.company === "string"
    && typeof application.status === "string"
    && typeof application.appliedAt === "string";
}

export function loadLocalApplications() {
  const stored = window.localStorage.getItem(LOCAL_APPLICATIONS_KEY);
  if (!stored) return [];

  let applications;
  try {
    applications = JSON.parse(stored);
  } catch {
    throw new Error("Saved applications could not be read. Export or clear the invalid browser data before continuing.");
  }

  if (!Array.isArray(applications) || !applications.every(isApplicationRecord)) {
    throw new Error("Saved applications have an invalid format. Export or clear the invalid browser data before continuing.");
  }

  return applications;
}

export function saveLocalApplications(applications) {
  if (!Array.isArray(applications) || !applications.every(isApplicationRecord)) {
    throw new Error("Applications could not be saved because the data is invalid.");
  }
  window.localStorage.setItem(LOCAL_APPLICATIONS_KEY, JSON.stringify(applications));
}
