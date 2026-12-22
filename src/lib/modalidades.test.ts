import { describe, expect, it } from "vitest";
import { FOTO_MAX_BYTES, resumoHorarios, validarFoto } from "./modalidades";

const h = (diaSemana: number, horaInicio: string, horaFim: string | null = null, dataFim: Date | null = null) => ({ diaSemana, horaInicio, horaFim, dataFim });

describe("resumoHorarios", () => {
  it("mostra o dia e a faixa de hora", () => {
    expect(resumoHorarios([h(4, "18:00", "19:00")], "2026-12-22")).toEqual(["Quintas, 18:00 às 19:00"]);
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

describe("validarFoto", () => {
  it("aceita só imagem de até 3 MB", () => {
    expect(validarFoto({ size: 1000, type: "image/jpeg" })).toBeNull();
    expect(validarFoto({ size: 1000, type: "image/svg+xml" })).toMatch(/JPG/);
    expect(validarFoto({ size: FOTO_MAX_BYTES + 1, type: "image/png" })).toMatch(/3 MB/);
  });
});
