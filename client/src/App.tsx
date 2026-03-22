import { useState } from "react";
import HomePage from "./pages/HomePage";
import ProcessPage from "./pages/ProcessPage";

export type AppView = "home" | "process";

export interface ProcessJob {
  jobId: string;
  url: string;
}

export default function App() {
  const [view, setView] = useState<AppView>("home");
  const [currentJob, setCurrentJob] = useState<ProcessJob | null>(null);

  const handleStartProcess = (job: ProcessJob) => {
    setCurrentJob(job);
    setView("process");
  };

  const handleBack = () => {
    setCurrentJob(null);
    setView("home");
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
      {view === "home" && (
        <HomePage onStartProcess={handleStartProcess} />
      )}
      {view === "process" && currentJob && (
        <ProcessPage job={currentJob} onBack={handleBack} />
      )}
    </div>
  );
}
