import { describe, expect, it } from "vitest";
import { podeFazerChamada, professoresDaAula, type TurmaDaAula } from "./chamada";

// Quarta-feira, 16/12/2026
const DIA = "2026-12-16";
const horario = (horaInicio: string, instrutores: string[], extra = {}) => ({
  id: horaInicio, turmaId: "t", diaSemana: 3, horaInicio, horaFim: null, instrutores: instrutores.map((id) => ({ id })), ...extra,
});
const turma: TurmaDaAula = {
  profissionalId: "chelisson",
  horarios: [horario("18:00", []), horario("19:00", ["caroline"]), horario("20:00", ["caroline", "bia"])],
};

describe("professoresDaAula", () => {
  it("sem instrutor no horário, vale o responsável pela modalidade", () => {
    expect(professoresDaAula(turma, DIA, "18:00")).toEqual(["chelisson"]);
  });
  it("com instrutores no horário, valem só eles", () => {
    expect(professoresDaAula(turma, DIA, "19:00")).toEqual(["caroline"]);
    expect(professoresDaAula(turma, DIA, "20:00")).toEqual(["caroline", "bia"]);
  });
  it("aula extra: responsável e instrutores da modalidade", () => {
    expect(professoresDaAula(turma, DIA, "10:00")).toEqual(["chelisson", "caroline", "bia"]);
    expect(professoresDaAula(turma, "2026-12-17", "19:00")).toEqual(["chelisson", "caroline", "bia"]);
  });
  it("horário fora da vigência não conta como aula fixa", () => {
    const t = { profissionalId: "chelisson", horarios: [horario("19:00", ["caroline"], { dataFim: new Date("2026-12-01T00:00:00Z") }), horario("19:00", ["bia"])] };
    expect(professoresDaAula(t, DIA, "19:00")).toEqual(["bia"]);
  });
});

describe("podeFazerChamada", () => {
  it("professor só faz a chamada das aulas dele", () => {
    expect(podeFazerChamada("PROFESSOR", "caroline", ["chelisson"])).toBe(false);
    expect(podeFazerChamada("PROFESSOR", "caroline", ["caroline", "bia"])).toBe(true);
  });
  it("administração e financeiro fazem qualquer chamada; aluno, nenhuma", () => {
    expect(podeFazerChamada("ADMIN", null, ["chelisson"])).toBe(true);
    expect(podeFazerChamada("FINANCEIRO", null, ["chelisson"])).toBe(true);
    expect(podeFazerChamada("ALUNO", null, [])).toBe(false);
  });
  it("aula sem professor e acesso ainda não ligado a um profissional ficam liberados", () => {
    expect(podeFazerChamada("PROFESSOR", "caroline", [])).toBe(true);
    expect(podeFazerChamada("PROFESSOR", null, ["chelisson"])).toBe(true);
  });
});
