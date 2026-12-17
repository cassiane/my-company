import { describe, expect, it } from "vitest";
import {
  RateioErro,
  calcularRateio,
  calcularRateioPorModalidade,
  calcularRelatorio,
  dentroDoPeriodo,
  formatarReais,
} from "./rateio";

const ana = { profissionalId: "p1", nome: "Ana" };
const bruno = { profissionalId: "p2", nome: "Bruno" };
const carla = { profissionalId: "p3", nome: "Carla" };

describe("calcularRelatorio", () => {
  it("soma entradas e saídas e calcula o saldo, sem rateio", () => {
    const r = calcularRelatorio({
      entradas: [{ valorCentavos: 15000 }, { valorCentavos: 20000 }],
      saidas: [{ valorCentavos: 5000 }],
    });
    expect(r).toEqual({
      totalEntradasCentavos: 35000,
      totalSaidasCentavos: 5000,
      saldoCentavos: 30000,
      rateio: null,
    });
  });

  it("rateia sobre as ENTRADAS, não sobre o saldo", () => {
    const r = calcularRelatorio({
      entradas: [{ valorCentavos: 100000 }], // R$ 1.000,00
      saidas: [{ valorCentavos: 40000 }], // R$ 400,00
      rateio: [{ ...ana, percentual: 30 }],
    });
    expect(r.saldoCentavos).toBe(60000);
    expect(r.rateio?.baseCentavos).toBe(100000);
    expect(r.rateio?.linhas[0].valorCentavos).toBe(30000); // 30% de 1.000, não de 600
  });

  it("aceita saldo negativo", () => {
    const r = calcularRelatorio({
      entradas: [{ valorCentavos: 1000 }],
      saidas: [{ valorCentavos: 3000 }],
    });
    expect(r.saldoCentavos).toBe(-2000);
  });

  it("lista de rateio vazia = relatório sem rateio", () => {
    const r = calcularRelatorio({ entradas: [], saidas: [], rateio: [] });
    expect(r.rateio).toBeNull();
  });

  it("recusa valores negativos ou com fração de centavo", () => {
    expect(() =>
      calcularRelatorio({ entradas: [{ valorCentavos: -1 }], saidas: [] }),
    ).toThrow(RateioErro);
    expect(() =>
      calcularRelatorio({ entradas: [{ valorCentavos: 10.5 }], saidas: [] }),
    ).toThrow(RateioErro);
  });
});

describe("calcularRateio", () => {
  it("divide conforme os percentuais e mostra o que não foi rateado", () => {
    const r = calcularRateio(200000, [
      { ...ana, percentual: 40 },
      { ...bruno, percentual: 25 },
    ]);
    expect(r.linhas.map((l) => l.valorCentavos)).toEqual([80000, 50000]);
    expect(r.percentualTotal).toBe(65);
    expect(r.percentualNaoRateado).toBe(35);
    expect(r.naoRateadoCentavos).toBe(70000);
  });

  it("com 100% a soma fecha exatamente, mesmo com dízimas", () => {
    const r = calcularRateio(100000, [
      { ...ana, percentual: 33.33 },
      { ...bruno, percentual: 33.33 },
      { ...carla, percentual: 33.34 },
    ]);
    const soma = r.linhas.reduce((a, l) => a + l.valorCentavos, 0);
    expect(soma).toBe(100000);
    expect(r.naoRateadoCentavos).toBe(0);
    expect(r.linhas.map((l) => l.valorCentavos)).toEqual([33330, 33330, 33340]);
  });

  it("distribui centavos que sobram pelo maior resto", () => {
    // R$ 0,10 dividido em 3 partes iguais de 33,33% + 33,33% + 33,34%
    const r = calcularRateio(10, [
      { ...ana, percentual: 33.33 },
      { ...bruno, percentual: 33.33 },
      { ...carla, percentual: 33.34 },
    ]);
    expect(r.linhas.reduce((a, l) => a + l.valorCentavos, 0)).toBe(10);
    expect(r.linhas.map((l) => l.valorCentavos)).toEqual([3, 3, 4]);
  });

  it("nunca perde nem cria centavos", () => {
    for (const total of [1, 7, 99, 12345, 987654]) {
      const r = calcularRateio(total, [
        { ...ana, percentual: 12.5 },
        { ...bruno, percentual: 17.77 },
        { ...carla, percentual: 9.99 },
      ]);
      const rateado = r.linhas.reduce((a, l) => a + l.valorCentavos, 0);
      expect(rateado + r.naoRateadoCentavos).toBe(total);
    }
  });

  it("com entradas zeradas, todos recebem zero", () => {
    const r = calcularRateio(0, [{ ...ana, percentual: 50 }]);
    expect(r.linhas[0].valorCentavos).toBe(0);
    expect(r.naoRateadoCentavos).toBe(0);
  });

  it("recusa soma acima de 100%", () => {
    expect(() =>
      calcularRateio(1000, [
        { ...ana, percentual: 60 },
        { ...bruno, percentual: 50 },
      ]),
    ).toThrow("A soma dos percentuais é 110,00% e não pode passar de 100%.");
  });

  it("recusa percentual zero, negativo, acima de 100 ou com mais de 2 casas", () => {
    for (const percentual of [0, -5, 101, 10.555, Number.NaN]) {
      expect(() => calcularRateio(1000, [{ ...ana, percentual }])).toThrow(RateioErro);
    }
  });

  it("recusa profissional repetido e lista vazia", () => {
    expect(() =>
      calcularRateio(1000, [
        { ...ana, percentual: 10 },
        { ...ana, percentual: 20 },
      ]),
    ).toThrow(RateioErro);
    expect(() => calcularRateio(1000, [])).toThrow(RateioErro);
  });
});

describe("dentroDoPeriodo", () => {
  it("inclui o mês inicial e o final", () => {
    expect(dentroDoPeriodo("2026-10", "2026-10", "2026-12")).toBe(true);
    expect(dentroDoPeriodo("2026-12-31", "2026-10", "2026-12")).toBe(true);
    expect(dentroDoPeriodo("2026-09-30", "2026-10", "2026-12")).toBe(false);
    expect(dentroDoPeriodo("2027-01-01", "2026-10", "2026-12")).toBe(false);
  });

  it("recusa período invertido ou em formato errado", () => {
    expect(() => dentroDoPeriodo("2026-11", "2026-12", "2026-10")).toThrow(RateioErro);
    expect(() => dentroDoPeriodo("2026-11", "2026-13", "2026-12")).toThrow(RateioErro);
  });
});

describe("formatarReais", () => {
  it("formata em reais", () => {
    expect(formatarReais(123456)).toBe("R$ 1.234,56");
    expect(formatarReais(-2000)).toBe("-R$ 20,00");
  });
});

describe("calcularRateioPorModalidade", () => {
  const totais = [
    { turmaId: "ballet", nome: "Ballet", valorCentavos: 50000 },
    { turmaId: "jazz", nome: "Jazz", valorCentavos: 30000 },
    { turmaId: null, nome: "Sem modalidade", valorCentavos: 8000 },
  ];

  it("professor recebe o percentual do total das modalidades dele; o resto é da Escola", () => {
    const r = calcularRateioPorModalidade(totais.slice(0, 1), [{ profissionalId: "ana", nome: "Ana", percentual: 50, turmaIds: ["ballet"] }]);
    expect(r.linhas[0].baseCentavos).toBe(50000);
    expect(r.linhas[0].valorCentavos).toBe(25000);
    expect(r.escolaCentavos).toBe(25000);
    expect(r.escolaPercentual).toBe(50);
  });

  it("cada professor sobre as próprias modalidades; entradas sem modalidade ficam com a Escola", () => {
    const r = calcularRateioPorModalidade(totais, [
      { profissionalId: "ana", nome: "Ana", percentual: 50, turmaIds: ["ballet"] },
      { profissionalId: "bia", nome: "Bia", percentual: 40, turmaIds: ["jazz"] },
    ]);
    expect(r.linhas.map((l) => l.valorCentavos)).toEqual([25000, 12000]);
    expect(r.linhas[1].modalidades).toEqual([{ nome: "Jazz", valorCentavos: 30000 }]);
    expect(r.totalCentavos).toBe(88000);
    expect(r.escolaCentavos).toBe(88000 - 37000);
  });

  it("recusa quando a parte dos professores passa do total", () => {
    expect(() =>
      calcularRateioPorModalidade(totais.slice(0, 1), [
        { profissionalId: "ana", nome: "Ana", percentual: 80, turmaIds: ["ballet"] },
        { profissionalId: "bia", nome: "Bia", percentual: 80, turmaIds: ["ballet"] },
      ]),
    ).toThrow(RateioErro);
  });
});
