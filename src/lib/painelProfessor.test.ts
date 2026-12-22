import { describe, expect, it } from "vitest";
import { parteDoProfessor, percentualDoMes, percentualDoRelatorio, preverMensalidades, somarMeses } from "./painelProfessor";

describe("percentual do professor", () => {
  it("lê o percentual do próprio professor no relatório enviado", () => {
    const dados = { rateio: { linhas: [{ profissionalId: "a", percentual: 30 }, { profissionalId: "b", percentual: 45.5 }] } };
    expect(percentualDoRelatorio(dados, "b")).toBe(45.5);
    expect(percentualDoRelatorio(dados, "c")).toBeNull();
    expect(percentualDoRelatorio({ rateio: null }, "a")).toBeNull();
    expect(percentualDoRelatorio(null, "a")).toBeNull();
  });

  it("usa o relatório mais recente até o mês", () => {
    const e = [
      { mes: "2026-12", periodo: "dez/2026", percentual: 50 },
      { mes: "2026-10", periodo: "out/2026", percentual: 40 },
    ];
    expect(percentualDoMes(e, "2027-01")?.percentual).toBe(50);
    expect(percentualDoMes(e, "2026-11")?.percentual).toBe(40);
    expect(percentualDoMes(e, "2026-09")?.percentual).toBe(40);
    expect(percentualDoMes([], "2026-09")).toBeNull();
  });

  it("calcula a parte em centavos e não inventa valor sem percentual", () => {
    expect(parteDoProfessor(10001, 33.33)).toBe(3333);
    expect(parteDoProfessor(0, 40)).toBe(0);
    expect(parteDoProfessor(10000, null)).toBeNull();
  });
});

it("soma meses virando o ano", () => {
  expect(somarMeses("2026-12", 1)).toBe("2027-01");
  expect(somarMeses("2027-01", -1)).toBe("2026-12");
});

it("prevê as mensalidades e avisa as sem valor", () => {
  expect(preverMensalidades([15000, null, 12000])).toEqual({ totalCentavos: 27000, matriculas: 3, semValor: 1 });
});
