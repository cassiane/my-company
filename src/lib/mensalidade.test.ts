import { describe, expect, it } from "vitest";
import { itemMensalidade, mensalidadeDoAluno, resumoPrecos, type ItemMensalidade } from "./mensalidade";

const HOJE = "2026-12-22";
const kangoo = (turmaId: string, vezes: number | null, outros: Partial<ItemMensalidade> = {}): ItemMensalidade => ({
  turmaId, categoria: "Kangoo", mensalidadeCentavos: 14500, mensalidade2xCentavos: 22000, vezes, ...outros,
});
const valores = (...itens: ItemMensalidade[]) => itens.map((i) => mensalidadeDoAluno(i, itens).valorCentavos);

describe("mensalidade por aulas na semana", () => {
  it("1x e 2x na mesma professora", () => {
    expect(valores(kangoo("c", 1))).toEqual([14500]);
    expect(valores(kangoo("c", 2))).toEqual([22000]);
  });
  it("uma aula com cada professora: R$ 220 no total, R$ 110 em cada modalidade", () => {
    expect(valores(kangoo("c", 1), kangoo("j", 1))).toEqual([11000, 11000]);
    expect(mensalidadeDoAluno(kangoo("j", 1), [kangoo("c", 1)])).toMatchObject({ valorCentavos: 11000, vezes: 2, cheioCentavos: 22000 });
  });
  it("fica a definir sem horários marcados", () => {
    expect(valores(kangoo("c", null), kangoo("j", 1))).toEqual([null, null]);
  });
  it("3x ou mais: aulas vezes o preço de 1x, com 10% de desconto uma vez só", () => {
    expect(valores(kangoo("c", 3))).toEqual([39150]);
    expect(valores(kangoo("c", 4))).toEqual([52200]);
    expect(valores(kangoo("c", 2), kangoo("j", 1))).toEqual([26100, 13050]);
  });
  it("dividido entre as modalidades, a soma fecha nos centavos", () => {
    const partes = valores(kangoo("c", 1, { mensalidade2xCentavos: 10001 }), kangoo("j", 1, { mensalidade2xCentavos: 10001 }));
    expect(partes.reduce<number>((s, x) => s + x!, 0)).toBe(10001);
  });
  it("outra categoria, sem categoria ou de valor único não entra na conta", () => {
    const jazz = kangoo("x", 1, { categoria: "Jazz", mensalidade2xCentavos: null, mensalidadeCentavos: 11000 });
    expect(valores(kangoo("c", 1), jazz)).toEqual([14500, 11000]);
    expect(valores(kangoo("p", 1, { categoria: null }), kangoo("q", 1, { categoria: null }))).toEqual([14500, 14500]);
    expect(valores({ ...jazz, vezes: null })).toEqual([11000]);
  });
  it("conta os horários vigentes da matrícula; com um só horário é 1x", () => {
    const vezes = (horarios: { id: string; dataFim: Date | null }[], ids: string[]) =>
      itemMensalidade({ turmaId: "c", horarios: ids.map((horarioId) => ({ horarioId })), turma: { ...kangoo("c", 0), horarios } }, HOJE).vezes;
    const [seg, qui] = [{ id: "seg", dataFim: null }, { id: "qui", dataFim: null }];
    expect(vezes([seg, qui, { id: "qua", dataFim: new Date("2026-11-30T00:00:00Z") }], ["seg", "qua"])).toBe(1);
    expect(vezes([seg, qui], [])).toBeNull();
    expect(vezes([seg], [])).toBe(1);
  });
  it("mostra um preço ou um por quantidade de aulas", () => {
    expect(resumoPrecos(kangoo("c", 1))).toHaveLength(3);
    expect(resumoPrecos(kangoo("c", 1))[2]).toContain("391,50");
    expect(resumoPrecos(kangoo("c", 1, { mensalidade2xCentavos: null }))).toHaveLength(1);
  });
});

describe("desconto de 10% com 3 aulas ou mais na semana", () => {
  const unica = (turmaId: string, mensalidadeCentavos: number, vezes: number | null = 1) =>
    kangoo(turmaId, vezes, { categoria: null, mensalidadeCentavos, mensalidade2xCentavos: null });

  it("Kangoo 2x e Pagode 1x", () => {
    expect(valores(kangoo("c", 2), unica("pagode", 10000))).toEqual([19800, 9000]);
    expect(valores(kangoo("c", 1), kangoo("j", 1), unica("pagode", 10000))).toEqual([9900, 9900, 9000]);
  });
  it("Ballet, Pagode e Jazz", () => {
    expect(valores(unica("ballet", 11000), unica("pagode", 10000), unica("jazz", 11000))).toEqual([9900, 9000, 9900]);
    expect(mensalidadeDoAluno(unica("ballet", 11000), [unica("pagode", 1), unica("jazz", 1)])).toMatchObject({ aulasDesconto: 3, descontoCentavos: 1100 });
  });
  it("não vale com 2 aulas nem para uma modalidade só de valor único", () => {
    expect(valores(unica("ballet", 11000), unica("jazz", 11000))).toEqual([11000, 11000]);
    expect(valores(unica("ballet", 11000, 3))).toEqual([11000]);
  });
  it("sem horários marcados a modalidade conta uma aula", () => {
    expect(valores(unica("ballet", 11000, null), unica("jazz", 11000))).toEqual([11000, 11000]);
    expect(valores(kangoo("c", null), unica("ballet", 11000), unica("jazz", 11000))).toEqual([null, 9900, 9900]);
  });
  it("as partes somam exatamente 90% do total", () => {
    for (let v = 9990; v < 10010; v++) {
      const itens = [unica("a", v), unica("b", v + 3), unica("c", v + 4)];
      const total = 3 * v + 7;
      expect(valores(...itens).reduce<number>((s, x) => s + x!, 0)).toBe(total - Math.round(total / 10));
    }
  });
});
