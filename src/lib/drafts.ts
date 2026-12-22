import { useEffect, useState } from "react";
import { blankCv, readStoredCv, uid, type CV } from "./builder-model";
import { laylaCv, zayedCv } from "./samples";

export type DraftRecord = {
  id: string;
  name: string;
  nameLocked: boolean;
  updatedAt: number;
  cv: CV;
};

export type DraftState = {
  activeId: string;
  drafts: DraftRecord[];
};

const KEY = "cv-gulf:drafts:v1";
const LEGACY = "cv-gulf-pro:cv";

export function seedDraftState(): DraftState {
  const now = Date.now();
  return {
    activeId: "sample-zayed",
    drafts: [
      { id: "sample-zayed", name: "Zayed Al-Mansoori", nameLocked: true, updatedAt: now, cv: zayedCv },
      { id: "sample-layla", name: "ليلى الهاشمي", nameLocked: true, updatedAt: now - 1, cv: laylaCv },
    ],
  };
}

export function loadDraftState(): DraftState {
  if (typeof localStorage === "undefined") return seedDraftState();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        activeId?: string;
        drafts?: { id?: string; name?: string; nameLocked?: boolean; updatedAt?: number; cv?: unknown }[];
      };
      const drafts = (parsed.drafts ?? []).flatMap((draft) => {
        const cv = readStoredCv(JSON.stringify(draft.cv ?? null));
        if (!cv || !draft.id) return [];
        return [
          {
            id: draft.id,
            name: draft.name?.trim() || cv.fullName || "Draft",
            nameLocked: Boolean(draft.nameLocked),
            updatedAt: draft.updatedAt ?? Date.now(),
            cv,
          },
        ];
      });
      if (drafts.length) {
        const activeId = drafts.some((draft) => draft.id === parsed.activeId) ? parsed.activeId! : drafts[0]!.id;
        return { activeId, drafts };
      }
    }
    const legacy = readStoredCv(localStorage.getItem(LEGACY));
    if (legacy) {
      return {
        activeId: "legacy",
        drafts: [
          {
            id: "legacy",
            name: legacy.fullName || "Imported CV",
            nameLocked: false,
            updatedAt: Date.now(),
            cv: legacy,
          },
        ],
      };
    }
  } catch {
    /* fall through to samples */
  }
  return seedDraftState();
}

export function saveDraftState(state: DraftState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function openSavedCv(cv: CV, name: string) {
  const state = loadDraftState();
  const id = uid();
  saveDraftState({
    activeId: id,
    drafts: [{ id, name: name.trim() || cv.fullName || "Saved CV", nameLocked: true, updatedAt: Date.now(), cv }, ...state.drafts],
  });
}

export function useDrafts() {
  const [state, setState] = useState<DraftState>(() => loadDraftState());
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      saveDraftState(state);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [state]);

  const active = state.drafts.find((draft) => draft.id === state.activeId) ?? state.drafts[0]!;

  function updateCv(cv: CV) {
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.map((draft) =>
        draft.id === prev.activeId
          ? {
              ...draft,
              cv,
              updatedAt: Date.now(),
              name: draft.nameLocked ? draft.name : cv.fullName.trim() || draft.name,
            }
          : draft,
      ),
    }));
  }

  function selectDraft(id: string) {
    setState((prev) => (prev.drafts.some((draft) => draft.id === id) ? { ...prev, activeId: id } : prev));
  }

  function renameDraft(name: string) {
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.map((draft) =>
        draft.id === prev.activeId ? { ...draft, name: name.trim() || draft.name, nameLocked: true } : draft,
      ),
    }));
  }

  function createDraft() {
    const id = uid();
    const cv = blankCv();
    setState((prev) => ({
      activeId: id,
      drafts: [{ id, name: "Untitled", nameLocked: false, updatedAt: Date.now(), cv }, ...prev.drafts],
    }));
  }

  function duplicateDraft() {
    const id = uid();
    setState((prev) => {
      const current = prev.drafts.find((draft) => draft.id === prev.activeId);
      if (!current) return prev;
      const copy: DraftRecord = {
        id,
        name: `${current.name} copy`,
        nameLocked: true,
        updatedAt: Date.now(),
        cv: structuredClone(current.cv),
      };
      return { activeId: id, drafts: [copy, ...prev.drafts] };
    });
  }

  function deleteDraft() {
    setState((prev) => {
      const drafts = prev.drafts.filter((draft) => draft.id !== prev.activeId);
      if (!drafts.length) return seedDraftState();
      return { activeId: drafts[0]!.id, drafts };
    });
  }

  function loadSample(id: "sample-zayed" | "sample-layla") {
    const sample = id === "sample-layla" ? laylaCv : zayedCv;
    const name = id === "sample-layla" ? "ليلى الهاشمي" : "Zayed Al-Mansoori";
    const nextId = uid();
    setState((prev) => ({
      activeId: nextId,
      drafts: [
        { id: nextId, name, nameLocked: true, updatedAt: Date.now(), cv: structuredClone(sample) },
        ...prev.drafts,
      ],
    }));
  }

  return {
    drafts: state.drafts,
    active,
    storageError,
    updateCv,
    selectDraft,
    renameDraft,
    createDraft,
    duplicateDraft,
    deleteDraft,
    loadSample,
  };
}
