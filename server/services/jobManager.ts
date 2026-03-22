export type JobStatus =
  | "queued"
  | "downloading"
  | "transcribing"
  | "analyzing"
  | "clipping"
  | "done"
  | "error";

export interface ClipResult {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  score: number;
  reason: string;
  filename: string;
  url: string;
  thumbnail?: string;
}

export interface Job {
  id: string;
  url: string;
  status: JobStatus;
  progress: number;
  message: string;
  createdAt: Date;
  updatedAt: Date;
  clips: ClipResult[];
  error?: string;
  videoTitle?: string;
  videoDuration?: number;
  totalClips?: number;
}

const jobs = new Map<string, Job>();

export function createJob(id: string, url: string): Job {
  const job: Job = {
    id,
    url,
    status: "queued",
    progress: 0,
    message: "En cola...",
    createdAt: new Date(),
    updatedAt: new Date(),
    clips: [],
  };
  jobs.set(id, job);
  return job;
}

export function updateJob(id: string, updates: Partial<Job>): Job | null {
  const job = jobs.get(id);
  if (!job) return null;
  const updated = { ...job, ...updates, updatedAt: new Date() };
  jobs.set(id, updated);
  return updated;
}

export function getJob(id: string): Job | null {
  return jobs.get(id) || null;
}

export function getAllJobs(): Job[] {
  return Array.from(jobs.values()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
}

export function deleteJob(id: string): boolean {
  return jobs.delete(id);
}
