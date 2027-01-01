import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SchoolApp } from "@/components/SchoolApp";
import { SCHOOL_STORAGE_KEY } from "@/lib/school-repository";

describe("school enrollment flow", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("validates CPF, advances, selects a plan and saves a local enrollment without simulating payment", async () => {
    render(<SchoolApp />);

    fireEvent.click(await screen.findByRole("link", { name: /Quero realizar uma nova matrícula/i }));

    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Alex Silva" } });
    fireEvent.change(screen.getByLabelText("CPF"), { target: { value: "529.982.247-25" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("E-mail da conta Google"), { target: { value: "alex.google@example.com" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "(41) 90000-1234" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    expect(await screen.findByText("Escolha seu plano")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Plano padrão/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    expect(await screen.findByText("Resumo da matrícula")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Concluir inscrição/i }));

    expect(await screen.findByText("Sua inscrição foi registrada.")).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(SCHOOL_STORAGE_KEY) || "{}");
      const student = saved.students?.find((item: { name: string }) => item.name === "Alex Silva");
      expect(student?.status).toBe("Nova inscrição");
      expect(student?.payment).toBe("Pendente");
      expect(saved.payments).toHaveLength(0);
    });
  });
});
