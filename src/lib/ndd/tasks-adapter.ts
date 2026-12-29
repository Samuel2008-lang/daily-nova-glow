import type { Task } from "@/lib/storage";

/**
 * A deliberately separate task adapter for browser E2E tests.
 * It never imports or calls the production storage module.
 */
export const NDD_TASK_FIXTURE_KEY = "dailynova_ndd_tasks";

const getLocalStorage = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export const readNddTaskFixtures = (): Task[] => {
  const local = getLocalStorage();
  if (!local) return [];
  try {
    const raw = local.getItem(NDD_TASK_FIXTURE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Task =>
      typeof item === "object" && item !== null &&
      typeof (item as Task).id === "string" &&
      typeof (item as Task).title === "string" &&
      typeof (item as Task).completed === "boolean" &&
      typeof (item as Task).createdAt === "string"
    );
  } catch {
    return [];
  }
};

export const writeNddTaskFixtures = (tasks: Task[]): boolean => {
  const local = getLocalStorage();
  if (!local || !Array.isArray(tasks)) return false;
  try {
    local.setItem(NDD_TASK_FIXTURE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
};

export const clearNddTaskFixtures = (): boolean => {
  const local = getLocalStorage();
  if (!local) return false;
  try {
    local.removeItem(NDD_TASK_FIXTURE_KEY);
    return true;
  } catch {
    return false;
  }
};
