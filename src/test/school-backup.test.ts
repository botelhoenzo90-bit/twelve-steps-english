import { describe, expect, it } from "vitest";
import { buildCsv, createSchoolBackup, parseSchoolBackup } from "@/lib/school-backup";
import { createEmptySchoolData } from "@/lib/school-repository";
import { isValidCpf, isValidHttpUrl } from "@/lib/school-validation";

describe("local backup and exports", () => {
  it("round-trips a complete backup", () => {
    const data = createEmptySchoolData();
    const backup = createSchoolBackup(data, new Date("2027-01-01T12:00:00.000Z"));
    expect(parseSchoolBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it("rejects malformed or incomplete backups before restoring", () => {
    expect(() => parseSchoolBackup("not-json")).toThrow("JSON válido");
    expect(() => parseSchoolBackup(JSON.stringify({ format: "school-management-backup", version: 1 }))).toThrow("Backup inválido");
    const backup = createSchoolBackup(createEmptySchoolData());
    const withUnknownField = { ...backup, unexpected: true };
    expect(() => parseSchoolBackup(JSON.stringify(withUnknownField))).toThrow("Backup inválido");
  });

  it("creates CSV with UTF-8 BOM, semicolon separator and escaped values", () => {
    const csv = buildCsv(["Nome", "Observação"], [["Maria; Silva", 'Disse "olá"']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Maria; Silva";"Disse ""olá"""');
    expect(csv).toContain("\r\n");
  });

  it("validates CPF and external URLs", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("000.000.000-00")).toBe(false);
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidHttpUrl("https://classroom.google.com")).toBe(true);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
  });
});
