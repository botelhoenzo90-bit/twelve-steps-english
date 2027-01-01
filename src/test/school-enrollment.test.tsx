import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SchoolApp } from "@/components/SchoolApp";

describe("school enrollment flow", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("accepts typed details, advances, selects a plan and records a simulated payment", async () => {
    render(<SchoolApp />);

    fireEvent.click(await screen.findByRole("button", { name: /Quero realizar uma nova matrícula/i }));

    const name = screen.getByLabelText("Nome completo");
    const email = screen.getByLabelText("E-mail");
    const googleEmail = screen.getByLabelText("E-mail da conta Google");
    const phone = screen.getByLabelText("WhatsApp");

    fireEvent.change(name, { target: { value: "Alex Demonstração" } });
    fireEvent.change(email, { target: { value: "alex.demo@exemplo.demo" } });
    fireEvent.change(googleEmail, { target: { value: "alex.classroom@exemplo.demo" } });
    fireEvent.change(phone, { target: { value: "(41) 90000-1234" } });
    const consent = screen.getByRole("checkbox");
    fireEvent.click(consent);
    expect(consent).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    expect(await screen.findByText("Escolha seu plano")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Essencial/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    expect(await screen.findByText("Resumo da matrícula")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Simular pagamento aprovado/i }));

    expect(await screen.findByText(/Parabéns! Você está a poucos passos/i)).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("twelve-steps-school-demo-v1") || "{}");
      expect(saved.students?.some((student: { name: string }) => student.name === "Alex Demonstração")).toBe(true);
    });
  });
});
