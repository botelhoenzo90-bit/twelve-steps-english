import { describe, expect, it } from "vitest";
import { contractText, createEmptySchoolData, makeId } from "@/lib/school-repository";

describe("school repository data", () => {
  it("starts with neutral configuration and no people or financial records", () => {
    const data = createEmptySchoolData();
    expect(data.students).toHaveLength(0);
    expect(data.payments).toHaveLength(0);
    expect(data.school.name).toBe("Escola de Inglês");
    expect(data.plans[0]?.price).toBe(0);
  });

  it("renders contract placeholders from the selected student and plan", () => {
    const data = createEmptySchoolData();
    const student = {
      id: "ALU-1",
      name: "Maria Teste",
      email: "maria@example.com",
      googleEmail: "maria.google@example.com",
      phone: "(41) 99999-9999",
      city: "Curitiba",
      state: "PR",
      address: "Rua A, 1",
      guardian: "",
      birthDate: "2000-01-01",
      course: data.courses[0]!.name,
      plan: data.plans[0]!.name,
      classId: "",
      level: "Iniciante",
      status: "Nova inscrição",
      payment: "Pendente",
      contract: "Pendente",
      access: "Aguardando aprovação",
      joined: "2027-01-01",
      cpf: "529.982.247-25",
      notes: "",
    };
    const text = contractText(data, student);
    expect(text).toContain(student.name);
    expect(text).toContain(student.email);
    expect(text).toContain(data.school.name);
    expect(text).not.toContain("{{nome_aluno}}");
    expect(text).not.toContain("{{valor_mensalidade}}");
  });

  it("generates prefixed identifiers for new records", () => {
    expect(makeId("ALU")).toMatch(/^ALU-[A-Z0-9]+$/);
  });
});
