import type { TemplateId } from "./builder-model.js";

export type TemplateTheme = {
  ink: string;
  accent: string;
  paper: string;
  muted: string;
  soft: string;
  header: string;
  headerText: string;
  rule: string;
};

export const templateThemes: Record<TemplateId, TemplateTheme> = {
  classic: {
    ink: "#0f172a",
    accent: "#a68a68",
    paper: "#fbfaf7",
    muted: "#57534e",
    soft: "#f5f2eb",
    header: "#fbfaf7",
    headerText: "#0f172a",
    rule: "#0f172a",
  },
  modern: {
    ink: "#0f172a",
    accent: "#c5a47e",
    paper: "#ffffff",
    muted: "#64748b",
    soft: "#f5f2eb",
    header: "#0f172a",
    headerText: "#fbfaf7",
    rule: "#c5a47e",
  },
  creative: {
    ink: "#020617",
    accent: "#d4b48a",
    paper: "#fffdf8",
    muted: "#64748b",
    soft: "#f3eee4",
    header: "#020617",
    headerText: "#fbfaf7",
    rule: "#d4b48a",
  },
};

export function themeFor(template: TemplateId): TemplateTheme {
  return templateThemes[template];
}

export type ExportPalette = {
  ink: string;
  accent: string;
  paper: string;
  muted: string;
  soft: string;
};
