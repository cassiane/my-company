import { describe, expect, it } from "vitest";
import { cabeNoCadastro, horariosVigentes, lerDiasEHora, planejarHorarios, type HorarioAgenda } from "./horariosModalidade";

const h = (id: string, diaSemana: number, horaInicio = "18:00", horaFim: string | null = "19:00", outros: Partial<HorarioAgenda> = {}): HorarioAgenda => ({
  id, diaSemana, horaInicio, horaFim, quinzenal: false, mensal: false, dataInicio: null, dataFim: null, ...outros,
});

describe("cabeNoCadastro", () => {
  it("aceita a mesma hora em dias diferentes, ou nenhum horário", () => {
    expect(cabeNoCadastro([])).toBe(true);
    expect(cabeNoCadastro([h("a", 1), h("b", 3)])).toBe(true);
  });
  it("deixa para a agenda: horas diferentes, dois no mesmo dia e frequências diferentes", () => {
    expect(cabeNoCadastro([h("a", 1), h("b", 3, "10:00", "11:00")])).toBe(false);
    expect(cabeNoCadastro([h("a", 1), h("b", 1)])).toBe(false);
    expect(cabeNoCadastro([h("a", 1), h("b", 3, "18:00", "19:00", { quinzenal: true })])).toBe(false);
    expect(cabeNoCadastro([h("a", 1, "18:00", "19:00", { mensal: true })])).toBe(true);
  });
  it("horário encerrado não conta", () => {
    const antigo = h("a", 1, "08:00", null, { dataFim: new Date("2026-12-01T00:00:00Z") });
    expect(horariosVigentes([antigo, h("b", 1)], "2026-12-22").map((x) => x.id)).toEqual(["b"]);
  });
});

describe("lerDiasEHora", () => {
  it("lê os dias e a hora", () => {
    expect(lerDiasEHora(["3", "1", "3"], "18:00", "19:00")).toEqual({ valor: { dias: [1, 3], inicio: "18:00", fim: "19:00", frequencia: "SEMANAL", desde: null } });
    expect(lerDiasEHora(["6"], "18:00", "", "MENSAL", "2027-01-09")).toEqual({ valor: { dias: [6], inicio: "18:00", fim: null, frequencia: "MENSAL", desde: "2027-01-09" } });
    expect(lerDiasEHora([], "", "")).toEqual({ valor: null });
  });
  it("recusa preenchimento pela metade", () => {
    expect(lerDiasEHora([], "18:00", "")).toHaveProperty("erro");
    expect(lerDiasEHora(["1"], "", "")).toHaveProperty("erro");
    expect(lerDiasEHora(["1"], "18:00", "17:00")).toHaveProperty("erro");
    expect(lerDiasEHora(["1"], "18:00", "", "QUINZENAL")).toHaveProperty("erro");
  });
});

describe("planejarHorarios", () => {
  const novo = (dias: number[], inicio = "18:00", fim: string | null = "19:00") => ({ dias, inicio, fim, frequencia: "SEMANAL" as const, desde: null });
  it("não mexe em nada quando nada mudou", () => {
    expect(planejarHorarios([h("a", 1), h("b", 3)], novo([1, 3]))).toEqual({ criar: [], mudar: [], excluir: [] });
  });
  it("cria, muda a hora e exclui", () => {
    expect(planejarHorarios([], novo([1, 3]))).toEqual({ criar: [1, 3], mudar: [], excluir: [] });
    expect(planejarHorarios([h("a", 1), h("b", 3)], novo([1], "10:00", "11:00"))).toEqual({ criar: [], mudar: [{ id: "a", diaSemana: 1 }], excluir: ["b"] });
    expect(planejarHorarios([h("a", 1)], null)).toEqual({ criar: [], mudar: [], excluir: ["a"] });
  });
  it("mudar a frequência ou a data de referência muda o horário", () => {
    const q = { ...novo([1]), frequencia: "QUINZENAL" as const, desde: "2027-01-04" };
    expect(planejarHorarios([h("a", 1)], q).mudar).toEqual([{ id: "a", diaSemana: 1 }]);
    const ja = h("a", 1, "18:00", "19:00", { quinzenal: true, dataInicio: new Date("2027-01-04T00:00:00Z") });
    expect(planejarHorarios([ja], q).mudar).toEqual([]);
    expect(planejarHorarios([ja], { ...q, desde: "2027-01-11" }).mudar).toHaveLength(1);
  });
  it("trocar um dia por outro mantém o mesmo horário", () => {
    expect(planejarHorarios([h("a", 4)], novo([5]))).toEqual({ criar: [], mudar: [{ id: "a", diaSemana: 5 }], excluir: [] });
  });
});
