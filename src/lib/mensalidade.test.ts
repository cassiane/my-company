import { describe, expect, it } from "vitest";
import { itemMensalidade, mensalidadeDoAluno, resumoPrecos, type ItemMensalidade } from "./mensalidade";

const HOJE = "2026-12-22";
const kangoo = (turmaId: string, vezes: number | null, outros: Partial<ItemMensalidade> = {}): ItemMensalidade => ({
  turmaId, categoria: "Kangoo", mensalidadeCentavos: 14500, mensalidade2xCentavos: 22000, mensalidade3xCentavos: null, vezes, ...outros,
});
const valores = (...itens: ItemMensalidade[]) => itens.map((i) => mensalidadeDoAluno(i, itens).valorCentavos);

describe("mensalidade por aulas na semana", () => {
  it("1x e 2x na mesma professora", () => {
    expect(valores(kangoo("c", 1))).toEqual([14500]);
    expect(valores(kangoo("c", 2))).toEqual([22000]);
  });
  it("uma aula com cada professora: R$ 220 no total, R$ 110 em cada modalidade", () => {
    expect(valores(kangoo("c", 1), kangoo("j", 1))).toEqual([11000, 11000]);
    expect(mensalidadeDoAluno(kangoo("j", 1), [kangoo("c", 1)])).toEqual({ valorCentavos: 11000, vezes: 2, cheioCentavos: 22000 });
  });
  it("fica a definir sem horários marcados ou sem o valor cadastrado", () => {
    expect(valores(kangoo("c", null), kangoo("j", 1))).toEqual([null, null]);
    expect(valores(kangoo("c", 2), kangoo("j", 1))).toEqual([null, null]);
  });
  it("divide pelas aulas e a soma fecha nos centavos", () => {
    const partes = valores(kangoo("c", 2, { mensalidade3xCentavos: 10001 }), kangoo("j", 1, { mensalidade3xCentavos: 10001 }));
    expect(partes).toEqual([6667, 3334]);
  });
  it("outra categoria, sem categoria ou de valor único não entra na conta", () => {
    const jazz = kangoo("x", 1, { categoria: "Jazz", mensalidade2xCentavos: null, mensalidadeCentavos: 11000 });
    expect(valores(kangoo("c", 1), jazz, kangoo("p", 1, { categoria: null }), kangoo("q", 1, { categoria: null }))).toEqual([14500, 11000, 14500, 14500]);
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
    expect(resumoPrecos(kangoo("c", 1))).toHaveLength(2);
    expect(resumoPrecos(kangoo("c", 1, { mensalidade2xCentavos: null }))).toHaveLength(1);
  });
});
