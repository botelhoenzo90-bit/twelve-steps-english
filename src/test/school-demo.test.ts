import { describe, expect, it } from "vitest";
import { contractText, initialSchoolData, makeId } from "@/lib/school-demo";

describe("school demo data", () => {
  it("starts with a coherent fictional school dataset", () => {
    expect(initialSchoolData.students).toHaveLength(12);
    expect(initialSchoolData.classes).toHaveLength(3);
    expect(initialSchoolData.teachers).toHaveLength(2);
    expect(initialSchoolData.plans).toHaveLength(3);
    expect(initialSchoolData.students.every((student) => student.email.endsWith("@exemplo.demo"))).toBe(true);
  });

  it("renders contract placeholders from the selected student and plan", () => {
    const student = initialSchoolData.students[0]!;
    const text = contractText(initialSchoolData, student);

    expect(text).toContain(student.name);
    expect(text).toContain(student.email);
    expect(text).toContain(initialSchoolData.school.name);
    expect(text).not.toContain("{{nome_aluno}}");
    expect(text).not.toContain("{{valor_mensalidade}}");
  });

  it("generates prefixed identifiers for new demo records", () => {
    const id = makeId("ALU");
    expect(id).toMatch(/^ALU-[A-Z0-9]+$/);
  });
});
