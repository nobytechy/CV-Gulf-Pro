import type { CV } from "./builder-model";
import { documentValue } from "./options";

export const labels = {
  en: {
    summary: "Professional Summary",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    personal: "Personal Details",
    nationality: "Nationality",
    visa: "Visa Status",
    driving: "Driving Licence",
    notice: "Notice Period",
    dob: "Date of Birth",
    availability: "Availability",
    eid: "Emirates ID",
    contact: "Contact",
    linkedin: "LinkedIn",
    portfolio: "Portfolio",
  },
  ar: {
    summary: "الملخص المهني",
    experience: "الخبرة العملية",
    education: "التعليم",
    skills: "المهارات",
    languages: "اللغات",
    personal: "البيانات الشخصية",
    nationality: "الجنسية",
    visa: "حالة الإقامة",
    driving: "رخصة القيادة",
    notice: "فترة الإشعار",
    dob: "تاريخ الميلاد",
    availability: "التوفر",
    eid: "الهوية الإماراتية",
    contact: "معلومات الاتصال",
    linkedin: "لينكدإن",
    portfolio: "معرض الأعمال",
  },
} as const;

export function maskEmiratesId(value: string): string {
  return value.trim() ? "784-XXXX-XXXXXXX-X" : "";
}

export function personalDetails(cv: CV): [string, string][] {
  const l = labels[cv.cvLanguage];
  return [
    [l.nationality, documentValue(cv.nationality, cv.cvLanguage)],
    [l.visa, documentValue(cv.visaStatus, cv.cvLanguage)],
    [l.driving, documentValue(cv.drivingLicense, cv.cvLanguage)],
    [l.notice, documentValue(cv.noticePeriod, cv.cvLanguage)],
    [l.availability, cv.availability],
    [l.dob, cv.showDateOfBirth ? cv.dateOfBirth : ""],
    [l.eid, cv.showEmiratesId ? maskEmiratesId(cv.emiratesId) : ""],
  ].filter((row): row is [string, string] => Boolean(row[1].trim()));
}

export function cvFilename(cv: CV, extension: "pdf" | "docx") {
  const name =
    cv.fullName
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-")
      .slice(0, 100) || "My";
  return `${name}-CV-${cv.cvLanguage.toUpperCase()}.${extension}`;
}

export const lines = (value: string) =>
  value
    .split(/\n/)
    .map((line) => line.trim().replace(/^[-•–—]\s*/, ""))
    .filter(Boolean);

export function skillList(value: string): string[] {
  return value
    .split(/[,،\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
