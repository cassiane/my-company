import { describe, expect, it } from "vitest";
import { categoriaExistente, FOTO_MAX_BYTES, horariosDaModalidade, professoresDaModalidade, resumoHorarios, validarFoto } from "./modalidades";

const h = (diaSemana: number, horaInicio: string, horaFim: string | null = null, dataFim: Date | null = null) => ({ diaSemana, horaInicio, horaFim, dataFim });

describe("resumoHorarios", () => {
  it("mostra o dia e a faixa de hora", () => {
    expect(resumoHorarios([h(4, "18:00", "19:00")], "2026-12-22")).toEqual(["Quintas, 18:00 às 19:00"]);
  });

  it("avisa quando não é toda semana", () => {
    expect(resumoHorarios([{ ...h(6, "10:00"), mensal: true }], "2026-12-22")).toEqual(["Sábados, 10:00 (mensal)"]);
  });

  it("junta os dias da mesma faixa, de segunda a domingo", () => {
    expect(resumoHorarios([h(0, "09:00"), h(5, "18:00", "19:00"), h(3, "18:00", "19:00"), h(1, "18:00", "19:00")], "2026-12-22")).toEqual([
      "Segundas, Quartas e Sextas, 18:00 às 19:00",
      "Domingos, 09:00",
    ]);
  });

  it("não repete o dia e ignora horários encerrados", () => {
    const fim = new Date("2026-12-21T00:00:00Z");
    expect(resumoHorarios([h(1, "18:00"), h(1, "18:00"), h(2, "10:00", null, fim)], "2026-12-22")).toEqual(["Segundas, 18:00"]);
    expect(resumoHorarios([h(2, "10:00", null, fim)], "2026-12-21")).toEqual(["Terças, 10:00"]);
  });
});

describe("horariosDaModalidade", () => {
  it("a agenda vale mais que o texto antigo do cadastro", () => {
    expect(horariosDaModalidade({ diasHorario: "Seg, 18h", horarios: [h(2, "10:00")] }, "2026-12-22")).toEqual(["Terças, 10:00"]);
    expect(horariosDaModalidade({ diasHorario: "Seg, 18h", horarios: [] }, "2026-12-22")).toEqual(["Seg, 18h"]);
    expect(horariosDaModalidade({ diasHorario: null, horarios: [] }, "2026-12-22")).toEqual([]);
  });
});

describe("professoresDaModalidade", () => {
  const laura = { nome: "Laura" };
  const caroline = { nome: "Caroline" };
  it("usa o responsável quando o horário não tem instrutor", () => {
    expect(professoresDaModalidade({ profissional: laura, horarios: [] }, "2026-12-22")).toBe("Laura");
    expect(professoresDaModalidade({ profissional: laura, horarios: [{ instrutores: [] }, { instrutores: [caroline] }] }, "2026-12-22")).toBe("Laura · Caroline");
    expect(professoresDaModalidade({ profissional: null, horarios: [] }, "2026-12-22")).toBeNull();
  });
  it("instrutor do horário vale no lugar do responsável, sem repetir nem contar horário encerrado", () => {
    const fim = new Date("2026-12-01T00:00:00Z");
    const horarios = [{ instrutores: [caroline] }, { instrutores: [caroline] }, { instrutores: [{ nome: "Antigo" }], dataFim: fim }];
    expect(professoresDaModalidade({ profissional: laura, horarios }, "2026-12-22")).toBe("Caroline");
  });
});

describe("validarFoto", () => {
  it("aceita só imagem de até 3 MB", () => {
    expect(validarFoto({ size: 1000, type: "image/jpeg" })).toBeNull();
    expect(validarFoto({ size: 1000, type: "image/svg+xml" })).toMatch(/JPG/);
    expect(validarFoto({ size: FOTO_MAX_BYTES + 1, type: "image/png" })).toMatch(/3 MB/);
  });
});

describe("categoriaExistente", () => {
  it("usa a grafia que já existe, sem criar categoria repetida", () => {
    expect(categoriaExistente("  kangôo ", ["Ballet", "Kangoo"])).toBe("Kangoo");
    expect(categoriaExistente("Jazz   Adulto", ["Kangoo"])).toBe("Jazz Adulto");
    expect(categoriaExistente("  ", ["Kangoo"])).toBeNull();
  });
});
