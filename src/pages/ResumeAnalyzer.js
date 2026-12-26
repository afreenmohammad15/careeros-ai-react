import React, { useEffect, useState } from "react";
import Dashboard from "../Dashboard";
import Interview from "../Interview";
import Applications from "./Applications";
import CareerStudio from "./CareerStudio";
import Jobs from "./Jobs";
import { analyzeResume as analyzeResumeRequest } from "../services/api";
import { analyzeResumeLocally } from "../services/localResumeAnalysis";
import "./ResumeAnalyzer.css";

const RESUME_STORAGE_KEY = "careeros.resumeText";
const VERSIONS_STORAGE_KEY = "careeros.resumeVersions";
const PROFILE_STORAGE_KEY = "careeros.profile";
const MAX_RESUME_LENGTH = 100000;
const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024;

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "jobs", label: "Discover roles", icon: "⌕" },
  { id: "applications", label: "Applications", icon: "✓" },
  { id: "review", label: "Resume review", icon: "◎" },
  { id: "match", label: "Job description match", icon: "↔" },
  { id: "builder", label: "Resume builder", icon: "▤" },
  { id: "career-studio", label: "Career Studio", icon: "✳" },
  { id: "interview", label: "Interview practice", icon: "?" },
  { id: "versions", label: "Saved versions", icon: "◷" }
];

const HASH_VIEWS = {
  dashboard: "overview",
  "career-profile": "overview",
  jobs: "jobs",
  applications: "applications",
  resume: "review",
  "resume-analysis": "review",
  interview: "interview",
  "career-studio": "career-studio"
};
const RESUME_VIEWS = new Set(["review", "match", "builder", "versions"]);
const DEFAULT_PROFILE = {
  fullName: "",
  phone: "",
  location: "India",
  experienceLevel: "",
  targetRole: "",
  careerGoal: "",
  bio: ""
};
const SECTION_LABELS = ["Professional summary", "Experience", "Education", "Skills", "Projects"];
const SECTION_INSERTIONS = ["Professional Summary", "Experience", "Education", "Skills", "Projects"];
const PAGE_COPY = {
  overview: {
    eyebrow: "CAREER OVERVIEW",
    title: "Your next move, in one place.",
    detail: "Keep your search focused and make the next step easy to see."
  },
  jobs: {
    eyebrow: "DISCOVER ROLES",
    title: "Find real openings.",
    detail: "Search current opportunities from trusted job boards."
  },
  applications: {
    eyebrow: "APPLICATION TRACKER",
    title: "Stay on top of every follow-up.",
    detail: "Keep application dates, status, and next steps together."
  },
  review: {
    eyebrow: "RESUME REVIEW",
    title: "Make your experience easier to see.",
    detail: "A practical check of your resume’s structure, evidence, and writing."
  },
  match: {
    eyebrow: "ROLE ALIGNMENT",
    title: "Tune your resume to the role.",
    detail: "Compare your resume with a job description and see which terms are present or missing."
  },
  builder: {
    eyebrow: "RESUME BUILDER",
    title: "Shape a version you’re proud to share.",
    detail: "Edit the content, preview a clean layout, and print or save it as a PDF."
  },
  versions: {
    eyebrow: "YOUR LIBRARY",
    title: "Keep useful versions close.",
    detail: "Save tailored drafts in this browser and switch between them whenever you need."
  },
  "career-studio": {
    eyebrow: "CAREER STUDIO",
    title: "Prepare for the role, not just the interview.",
    detail: "Connect your resume to a role, draft a cover letter, and practise with evidence."
  },
  interview: {
    eyebrow: "INTERVIEW PRACTICE",
    title: "Build answers from your real experience.",
    detail: "Practise questions tied to your resume, skills, and next role."
  }
};

function readSavedResume() {
  try {
    return { text: window.localStorage.getItem(RESUME_STORAGE_KEY) || "", error: "" };
  } catch {
    return { text: "", error: "Browser storage is unavailable. You can still work during this session." };
  }
}

function readSavedVersions() {
  try {
    const stored = window.localStorage.getItem(VERSIONS_STORAGE_KEY);
    if (!stored) return { versions: [], error: "" };
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error("The saved resume versions are invalid.");
    const versions = parsed.filter((version) =>
      version
      && typeof version.id === "string"
      && typeof version.name === "string"
      && typeof version.resumeText === "string"
      && typeof version.updatedAt === "string"
    );
    if (versions.length !== parsed.length) throw new Error("Some saved resume versions could not be read.");
    return { versions, error: "" };
  } catch (error) {
    return {
      versions: [],
      error: error.message || "Saved resume versions could not be read from this browser."
    };
  }
}

function readSavedProfile() {
  try {
    const stored = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!stored) return { profile: DEFAULT_PROFILE, error: "" };
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("The saved career profile is invalid.");
    }
    return { profile: { ...DEFAULT_PROFILE, ...parsed }, error: "" };
  } catch (error) {
    return {
      profile: DEFAULT_PROFILE,
      error: error.message || "The saved career profile could not be read."
    };
  }
}

function countWords(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function formatSavedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function ResumeAnalyzer({ startOnOverview = false }) {
  const [savedResume] = useState(readSavedResume);
  const [savedVersionState] = useState(readSavedVersions);
  const [profileState, setProfileState] = useState(readSavedProfile);
  const [profile, setProfile] = useState(profileState.profile);
  const [resumeText, setResumeText] = useState(savedResume.text);
  const [versions, setVersions] = useState(savedVersionState.versions);
  const [versionName, setVersionName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [template, setTemplate] = useState("modern");
  const [activeView, setActiveView] = useState(() => {
    const hashView = HASH_VIEWS[window.location.hash.slice(1)];
    return hashView || (startOnOverview ? "overview" : "review");
  });
  const [analysis, setAnalysis] = useState(null);
  const [analysisSource, setAnalysisSource] = useState(null);
  const [fileName, setFileName] = useState("");
  const [readingFile, setReadingFile] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState(savedResume.error || savedVersionState.error || profileState.error);
  const wordCount = countWords(resumeText);
  const activePage = PAGE_COPY[activeView];
  const user = {
    name: profile.fullName || "there",
    email: profile.fullName ? "Saved in this browser" : "Private workspace"
  };

  useEffect(() => {
    const handleHashChange = () => {
      const nextView = HASH_VIEWS[window.location.hash.slice(1)];
      if (nextView) setActiveView(nextView);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function saveProfile(nextProfile) {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      setProfile(nextProfile);
      setProfileState({ profile: nextProfile, error: "" });
      setStorageError("");
    } catch {
      throw new Error("Your profile could not be saved. Check this browser's storage settings and try again.");
    }
  }

  function updateResumeText(text) {
    setResumeText(text);
    setAnalysis(null);
    setAnalysisSource(null);
    setError("");
    setNotice("");
    setFileName("");
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_RESUME_FILE_SIZE) {
      setError("This file is too large. Choose a resume under 10 MB.");
      event.target.value = "";
      return;
    }

    setReadingFile(true);
    setError("");
    setNotice("");
    try {
      const { readResumeFile } = await import("../services/resumeFileReader");
      const text = await readResumeFile(file, MAX_RESUME_LENGTH);
      if (!text.trim()) {
        throw new Error("No selectable text was found. Scanned PDFs need OCR; paste their text instead.");
      }
      if (text.length > MAX_RESUME_LENGTH) {
        throw new Error("The extracted text is over 100 KB. Shorten the resume before analyzing it.");
      }
      updateResumeText(text);
      setFileName(file.name);
      setNotice(`${file.name} is ready. Review the text, then choose an action.`);
    } catch (fileError) {
      setError(`The resume could not be read. ${fileError.message || "Try copying and pasting its text instead."}`);
    } finally {
      setReadingFile(false);
      event.target.value = "";
    }
  }

  async function runAnalysis(description = "") {
    if (!resumeText.trim()) {
      setError("Add or upload your resume before starting a review.");
      return;
    }
    if (description && !description.trim()) {
      setError("Paste the job description you want to compare against.");
      return;
    }

    setError("");
    setNotice("");
    setAnalysis(null);
    setAnalysisSource(null);
    setAnalyzing(true);
    try {
      const result = await analyzeResumeRequest(resumeText, description);
      setAnalysis(result);
      setAnalysisSource("backend");
    } catch (analysisError) {
      if (analysisError.name === "BackendUnavailableError") {
        setAnalysis(analyzeResumeLocally(resumeText, description));
        setAnalysisSource("local");
        setNotice("The backend did not respond. Showing a local, rules-based review instead.");
      } else {
        setError(analysisError.message);
      }
    } finally {
      setAnalyzing(false);
    }
  }

  function saveDraft() {
    if (!resumeText.trim()) {
      setError("Add resume text before saving a draft.");
      setNotice("");
      return;
    }
    try {
      window.localStorage.setItem(RESUME_STORAGE_KEY, resumeText.trim());
      setNotice("Draft saved in this browser.");
      setError("");
      setStorageError("");
    } catch {
      setError("Your draft could not be saved. Check this browser’s storage settings and try again.");
      setNotice("");
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(RESUME_STORAGE_KEY);
      updateResumeText("");
      setNotice("Draft removed from this browser. Saved versions are unchanged.");
      setError("");
    } catch {
      setError("Your draft could not be removed. Check this browser’s storage settings and try again.");
      setNotice("");
    }
  }

  function saveVersion() {
    const name = versionName.trim();
    if (!resumeText.trim()) {
      setError("Add resume text before saving a version.");
      setNotice("");
      return;
    }
    if (!name) {
      setError("Give this version a name, such as “Product designer”.");
      setNotice("");
      return;
    }

    const version = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      resumeText: resumeText.trim(),
      updatedAt: new Date().toISOString()
    };
    const nextVersions = [version, ...versions];
    try {
      window.localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(nextVersions));
      setVersions(nextVersions);
      setVersionName("");
      setNotice(`“${name}” saved in this browser.`);
      setError("");
      setStorageError("");
    } catch {
      setError("This version could not be saved. Browser storage may be full.");
      setNotice("");
    }
  }

  function loadVersion(version) {
    updateResumeText(version.resumeText);
    setActiveView("review");
    setNotice(`Loaded “${version.name}”. Save a draft or create a new version to keep changes.`);
  }

  function deleteVersion(versionId) {
    const version = versions.find((item) => item.id === versionId);
    if (!version || !window.confirm(`Delete the saved version “${version.name}”?`)) return;
    const nextVersions = versions.filter((item) => item.id !== versionId);
    try {
      window.localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(nextVersions));
      setVersions(nextVersions);
      setNotice(`“${version.name}” was deleted.`);
      setError("");
    } catch {
      setError("This saved version could not be deleted. Check browser storage settings and try again.");
      setNotice("");
    }
  }

  function addSection(section) {
    const separator = resumeText.trim() ? "\n\n" : "";
    updateResumeText(`${resumeText.trimEnd()}${separator}${section}\n`);
  }

  return (
    <div className="resume-app">
      <aside className="resume-sidebar">
        <a className="resume-brand" href="#dashboard" aria-label="CareerOS career workspace home">
          <span className="resume-brand-mark" aria-hidden="true">C</span>
          <span className="resume-brand-copy"><strong>CareerOS</strong><small>CAREER WORKSPACE</small></span>
        </a>

        <p className="resume-sidebar-label">WORKSPACE</p>
        <nav className="resume-nav" aria-label="CareerOS navigation">
          {NAV_ITEMS.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`resume-nav-item${activeView === item.id ? " active" : ""}`}
              aria-current={activeView === item.id ? "page" : undefined}
              onClick={() => {
                setActiveView(item.id);
                setError("");
                setNotice("");
              }}
            >
              <span className="resume-nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {item.id === "versions" && versions.length > 0 && <small>{versions.length}</small>}
            </button>
          ))}
        </nav>

        <div className="resume-sidebar-bottom">
          <div className="resume-sidebar-tip">
            <span aria-hidden="true">✳</span>
            <strong>Keep it real</strong>
            <p>Use only details and results you can confidently stand behind.</p>
          </div>
          <div className="resume-sidebar-privacy"><i /> Analysis is not stored</div>
        </div>
      </aside>

      <div className="resume-app-main" id="resume-top">
        <header className="resume-toolbar">
          <div className="resume-breadcrumb"><span>CareerOS</span><i>/</i><strong>{activePage.eyebrow}</strong></div>
          <div className="resume-toolbar-actions">
            <span className="resume-draft-status"><i /> Draft in this browser</span>
            <button className="resume-toolbar-save" type="button" onClick={saveDraft} disabled={!resumeText.trim()}>
              Save draft
            </button>
          </div>
        </header>

        <main className="resume-main">
          {RESUME_VIEWS.has(activeView) && (
            <section className="resume-page-heading">
              <div>
                <p className="resume-page-eyebrow">{activePage.eyebrow}</p>
                <h1>{activePage.title}</h1>
                <p className="resume-page-detail">{activePage.detail}</p>
              </div>
              <div className="resume-heading-stat">
                <span>YOUR CURRENT DRAFT</span>
                <strong>{wordCount.toLocaleString()} <small>words</small></strong>
              </div>
            </section>
          )}

          {storageError && <p className="resume-message resume-message-error" role="alert">{storageError}</p>}
          {error && <p className="resume-message resume-message-error resume-global-message" role="alert">{error}</p>}
          {notice && <p className="resume-message resume-message-success resume-global-message" role="status">{notice}</p>}

          {activeView === "overview" && (
            <Dashboard
              profile={profile}
              user={user}
              token={null}
              onSaveProfile={saveProfile}
            />
          )}

          {activeView === "jobs" && <Jobs profile={profile} />}
          {activeView === "applications" && <Applications />}
          {activeView === "career-studio" && <CareerStudio profile={profile} />}
          {activeView === "interview" && <Interview profile={profile} />}

          {activeView === "review" && (
            <ResumeReviewView
              resumeText={resumeText}
              onResumeTextChange={updateResumeText}
              onFileChange={handleFileChange}
              fileName={fileName}
              readingFile={readingFile}
              analyzing={analyzing}
              analysis={analysis}
              analysisSource={analysisSource}
              onAnalyze={() => runAnalysis()}
              onSave={saveDraft}
              onClear={clearDraft}
            />
          )}

          {activeView === "match" && (
            <ResumeMatchView
              resumeText={resumeText}
              jobDescription={jobDescription}
              onJobDescriptionChange={(value) => {
                setJobDescription(value);
                setAnalysis(null);
                setAnalysisSource(null);
                setError("");
              }}
              analysis={analysis}
              analysisSource={analysisSource}
              analyzing={analyzing}
              onMatch={() => runAnalysis(jobDescription)}
              onGoToResume={() => setActiveView("review")}
            />
          )}

          {activeView === "builder" && (
            <ResumeBuilderView
              resumeText={resumeText}
              onResumeTextChange={updateResumeText}
              template={template}
              onTemplateChange={setTemplate}
              onPrint={() => window.print()}
              onAddSection={addSection}
            />
          )}

          {activeView === "versions" && (
            <ResumeVersionsView
              resumeText={resumeText}
              versionName={versionName}
              onVersionNameChange={setVersionName}
              versions={versions}
              onSaveVersion={saveVersion}
              onLoadVersion={loadVersion}
              onDeleteVersion={deleteVersion}
              onGoToBuilder={() => setActiveView("builder")}
            />
          )}

          <footer className="resume-footer">
            <span>CareerOS Career Workspace</span>
            <span>Your profile, drafts, applications, and practice notes stay in this browser.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function ResumeReviewView({
  resumeText, onResumeTextChange, onFileChange, fileName, readingFile,
  analyzing, analysis, analysisSource, onAnalyze, onSave, onClear
}) {
  return (
    <div className="resume-review-layout">
      <section className="resume-card resume-input-card" aria-labelledby="resume-content-title">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">STEP 01</span><h2 id="resume-content-title">Your resume</h2></div>
          <span className="resume-card-icon" aria-hidden="true">▤</span>
        </div>
        <label className="resume-file-drop" htmlFor="resume-file">
          <input
            id="resume-file"
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={onFileChange}
            disabled={readingFile || analyzing}
          />
          <span className="resume-file-icon" aria-hidden="true">↑</span>
          <span className="resume-file-copy">
            <strong>{readingFile ? "Reading file…" : fileName || "Upload your resume"}</strong>
            <small>PDF, DOCX, or TXT · up to 10 MB</small>
          </span>
          <span className="resume-file-button">Browse</span>
        </label>
        <label className="resume-field-label" htmlFor="resume-text">Or paste your resume text</label>
        <textarea
          id="resume-text"
          className="resume-textarea"
          value={resumeText}
          onChange={(event) => onResumeTextChange(event.target.value)}
          disabled={readingFile || analyzing}
          maxLength={MAX_RESUME_LENGTH}
          placeholder="Include your summary, experience, education, skills, projects, and outcomes."
        />
        <div className="resume-input-meta"><span>{countWords(resumeText)} words</span><span>{resumeText.length.toLocaleString()} / 100,000 characters</span></div>
        <div className="resume-form-actions">
          <button className="resume-button resume-button-primary" type="button" onClick={onAnalyze} disabled={readingFile || analyzing || !resumeText.trim()}>
            {analyzing ? "Reviewing…" : "Review resume"} <span aria-hidden="true">↗</span>
          </button>
          <button className="resume-button resume-button-secondary" type="button" onClick={onSave} disabled={!resumeText.trim()}>Save draft</button>
          {resumeText && <button className="resume-text-button" type="button" onClick={onClear}>Clear</button>}
        </div>
        <p className="resume-helper-note"><i /> Resume text is sent to your backend only when you run a review.</p>
      </section>

      <ResumeReviewResults analysis={analysis} analysisSource={analysisSource} analyzing={analyzing} />
    </div>
  );
}

function ResumeReviewResults({ analysis, analysisSource, analyzing }) {
  return (
    <section className="resume-card resume-results-card" aria-labelledby="resume-review-title" aria-live="polite">
      <div className="resume-card-heading">
        <div><span className="resume-card-kicker">STEP 02</span><h2 id="resume-review-title">Review notes</h2></div>
        <span className="resume-card-icon resume-card-icon-blue" aria-hidden="true">✳</span>
      </div>

      {analyzing ? (
        <div className="resume-results-empty"><span className="resume-loader" /><h3>Reading your resume</h3><p>Checking structure and text signals…</p></div>
      ) : analysis ? (
        <div className="resume-results-content">
          <div className="resume-review-status"><i /> REVIEW COMPLETE <span>{analysisSource === "local" ? "Local text guidance" : "Text-based guidance"}</span></div>
          <div className="resume-metric-grid">
            <Metric label="Sections found" value={`${analysis.sections.length}/${SECTION_LABELS.length}`} />
            <Metric label="Number-based details" value={analysis.quantifiedStatements} />
            <Metric label="Action verbs" value={analysis.actionVerbCount} />
          </div>

          <div className="resume-result-block">
            <div className="resume-result-heading"><h3>Structure</h3><span>{analysis.sections.length} of {SECTION_LABELS.length} detected</span></div>
            <div className="resume-section-grid">
              {SECTION_LABELS.map((section) => {
                const found = analysis.sections.includes(section);
                return <span key={section} className={`resume-section-chip${found ? " found" : ""}`}><i />{section}</span>;
              })}
            </div>
          </div>

          {analysis.quantifiedExamples.length > 0 && (
            <div className="resume-result-block">
              <div className="resume-result-heading"><h3>Evidence with numbers</h3><span>{analysis.quantifiedStatements} lines</span></div>
              <ul className="resume-evidence-list">
                {analysis.quantifiedExamples.map((example) => <li key={example}>{example}</li>)}
              </ul>
            </div>
          )}

          <div className="resume-result-block resume-result-tips">
            <div className="resume-result-heading"><h3>Next improvements</h3><span>{analysis.recommendations.length}</span></div>
            <ul>{analysis.recommendations.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <p className="resume-disclaimer">This is text-based guidance, not an ATS score or hiring prediction.</p>
        </div>
      ) : (
        <div className="resume-results-empty">
          <div className="resume-empty-icon" aria-hidden="true">▤</div>
          <h3>Your review will show up here</h3>
          <p>Upload or paste a resume, then run a review to see its structure, evidence, and next steps.</p>
          <div className="resume-empty-checks"><span>Section check</span><span>Impact details</span><span>Writing tips</span></div>
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }) {
  return <div className="resume-metric"><span>{label}</span><strong>{value}</strong></div>;
}

function ResumeMatchView({
  resumeText, jobDescription, onJobDescriptionChange, analysis, analysisSource, analyzing, onMatch, onGoToResume
}) {
  const match = analysis?.jobMatch;
  return (
    <div className="resume-match-layout">
      <section className="resume-card resume-match-input">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">COMPARE CONTENT</span><h2>What does the role ask for?</h2></div>
          <span className="resume-card-icon resume-card-icon-blue" aria-hidden="true">⌕</span>
        </div>
        <p className="resume-card-description">Paste the role description. CareerOS will compare its most frequent terms with your resume text.</p>
        <label className="resume-field-label" htmlFor="job-description">Job description</label>
        <textarea
          id="job-description"
          className="resume-textarea resume-job-textarea"
          value={jobDescription}
          onChange={(event) => onJobDescriptionChange(event.target.value)}
          maxLength={100000}
          placeholder="Paste the job description here…"
        />
        <div className="resume-input-meta"><span>{countWords(jobDescription)} words</span><span>Maximum 100,000 characters</span></div>
        <div className="resume-match-footer">
          <div className={`resume-current-resume${resumeText.trim() ? " ready" : ""}`}>
            <i />{resumeText.trim() ? `${countWords(resumeText)}-word resume ready` : "Add a resume first"}
          </div>
          {!resumeText.trim() && <button className="resume-text-button" type="button" onClick={onGoToResume}>Add resume ↗</button>}
        </div>
        <button className="resume-button resume-button-primary resume-match-button" type="button" onClick={onMatch} disabled={analyzing || !resumeText.trim() || !jobDescription.trim()}>
          {analyzing ? "Comparing…" : "Compare resume to role"} <span aria-hidden="true">↗</span>
        </button>
      </section>

      <section className="resume-card resume-match-results" aria-live="polite">
        {analyzing ? (
          <div className="resume-results-empty"><span className="resume-loader" /><h3>Comparing the text</h3><p>Looking for shared terms…</p></div>
        ) : match ? (
          <div className="resume-match-report">
            <span className="resume-card-kicker">{analysisSource === "local" ? "LOCAL KEYWORD OVERLAP" : "KEYWORD OVERLAP"}</span>
            <div className="resume-overlap-header"><strong>{match.overlapPercent}<small>%</small></strong><span>of {match.keywordCount} terms found in both texts</span></div>
            <div className="resume-overlap-track"><span style={{ width: `${match.overlapPercent}%` }} /></div>
            <p className="resume-match-caveat">A simple term comparison—not an ATS score or prediction of your chances.</p>
            <div className="resume-match-columns">
              <div><div className="resume-result-heading"><h3>Already in your resume</h3><span>{match.matchedKeywords.length}</span></div>
                {match.matchedKeywords.length ? <div className="resume-keyword-list">{match.matchedKeywords.map((term) => <span className="matched" key={term}>{term}</span>)}</div> : <p className="resume-no-keywords">No shared terms found yet.</p>}
              </div>
              <div><div className="resume-result-heading"><h3>Terms to review</h3><span>{match.missingKeywords.length}</span></div>
                {match.missingKeywords.length ? <div className="resume-keyword-list">{match.missingKeywords.map((term) => <span key={term}>{term}</span>)}</div> : <p className="resume-no-keywords">No unmatched terms in this review.</p>}
              </div>
            </div>
            <div className="resume-match-advice"><strong>Use your own evidence</strong><p>Only add a term if your experience supports it. You can update the resume in the builder without inventing skills or results.</p></div>
          </div>
        ) : (
          <div className="resume-results-empty">
            <div className="resume-empty-icon resume-empty-icon-blue" aria-hidden="true">⌕</div>
            <h3>Your role comparison will show here</h3>
            <p>Paste a job description and compare it with the resume currently in your workspace.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function ResumeBuilderView({ resumeText, onResumeTextChange, template, onTemplateChange, onPrint, onAddSection }) {
  const [newSection, setNewSection] = useState("");
  return (
    <div className="resume-builder-layout">
      <section className="resume-card resume-builder-editor">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">EDIT YOUR CONTENT</span><h2>Resume draft</h2></div>
          <span className="resume-card-icon" aria-hidden="true">✎</span>
        </div>
        <p className="resume-card-description">Write in plain text. Keep one section per heading and use bullets for experience.</p>
        <label className="resume-field-label" htmlFor="builder-content">Resume content</label>
        <textarea
          id="builder-content"
          className="resume-textarea resume-builder-textarea"
          value={resumeText}
          onChange={(event) => onResumeTextChange(event.target.value)}
          maxLength={MAX_RESUME_LENGTH}
          placeholder={"Your Name\nEmail · Phone · Location\n\nProfessional Summary\nA concise introduction...\n\nExperience\n- What you did and the results...\n\nEducation\n\nSkills"}
        />
        <div className="resume-input-meta"><span>{countWords(resumeText)} words</span><span>Autosaved only when you choose Save draft</span></div>
        <div className="resume-builder-section-adder">
          <label className="resume-field-label" htmlFor="builder-add-section">Add a section</label>
          <div><select id="builder-add-section" value={newSection} onChange={(event) => setNewSection(event.target.value)}>
            <option value="">Choose section</option>
            {SECTION_INSERTIONS.map((section) => <option key={section} value={section}>{section}</option>)}
          </select>
            <button className="resume-button resume-button-secondary" type="button" disabled={!newSection} onClick={() => { onAddSection(newSection); setNewSection(""); }}>Insert heading</button>
          </div>
        </div>
      </section>

      <section className="resume-card resume-builder-preview">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">LIVE PREVIEW</span><h2>Choose a layout</h2></div>
          <button className="resume-button resume-button-primary" type="button" onClick={onPrint} disabled={!resumeText.trim()}>Print / Save PDF</button>
        </div>
        <div className="resume-template-picker" role="group" aria-label="Resume layout">
          {[["modern", "Modern"], ["startup", "Startup"], ["classic", "Classic"], ["compact", "Compact"]].map(([id, label]) => (
            <button type="button" key={id} className={template === id ? "selected" : ""} aria-pressed={template === id} onClick={() => onTemplateChange(id)}>{label}</button>
          ))}
        </div>
        <div className="resume-preview-scroll">
          <article className={`resume-document template-${template}`} aria-label="Resume print preview">
            {resumeText.trim()
              ? <pre>{resumeText}</pre>
              : <div className="resume-preview-placeholder"><span>▤</span><strong>Your resume preview</strong><p>Start writing in the editor to preview your document.</p></div>}
          </article>
        </div>
        <p className="resume-preview-note">Use your browser’s print dialog and select “Save as PDF” to export.</p>
      </section>
    </div>
  );
}

function ResumeVersionsView({
  resumeText, versionName, onVersionNameChange, versions, onSaveVersion, onLoadVersion,
  onDeleteVersion, onGoToBuilder
}) {
  return (
    <div className="resume-versions-layout">
      <section className="resume-card resume-version-create">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">SAVE A SNAPSHOT</span><h2>Create a version</h2></div>
          <span className="resume-card-icon resume-card-icon-blue" aria-hidden="true">＋</span>
        </div>
        <p className="resume-card-description">Save a named copy before tailoring your resume. Versions stay in this browser and do not overwrite your current draft.</p>
        <label className="resume-field-label" htmlFor="version-name">Version name</label>
        <input id="version-name" className="resume-text-input" value={versionName} onChange={(event) => onVersionNameChange(event.target.value)} maxLength={80} placeholder="e.g. Product designer — portfolio roles" />
        <div className="resume-version-create-footer">
          <span>{resumeText.trim() ? `${countWords(resumeText)} words ready` : "Add resume content before saving"}</span>
          <button className="resume-button resume-button-primary" type="button" onClick={onSaveVersion} disabled={!resumeText.trim()}>Save version</button>
        </div>
      </section>

      <section className="resume-card resume-version-list">
        <div className="resume-card-heading">
          <div><span className="resume-card-kicker">LOCAL LIBRARY</span><h2>Saved versions <span className="resume-count-pill">{versions.length}</span></h2></div>
          <button className="resume-text-button" type="button" onClick={onGoToBuilder}>Open builder ↗</button>
        </div>
        {versions.length ? (
          <div className="resume-version-items">
            {versions.map((version) => (
              <article className="resume-version-item" key={version.id}>
                <div className="resume-version-icon" aria-hidden="true">▤</div>
                <div className="resume-version-copy"><strong>{version.name}</strong><span>{formatSavedDate(version.updatedAt)} <i>·</i> {countWords(version.resumeText)} words</span></div>
                <div className="resume-version-actions">
                  <button className="resume-button resume-button-secondary" type="button" onClick={() => onLoadVersion(version)}>Load</button>
                  <button className="resume-text-button resume-delete-button" type="button" onClick={() => onDeleteVersion(version.id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="resume-version-empty"><span aria-hidden="true">◷</span><h3>No saved versions yet</h3><p>Name and save a resume draft to keep a copy here.</p></div>
        )}
      </section>
    </div>
  );
}

export default ResumeAnalyzer;
