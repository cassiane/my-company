import { describe, expect, it } from "vitest";
import {
  aconteceNoDia,
  aulasDoDia,
  conferirFaixas,
  proximasAulas,
  somarMinutos,
  corDaTurma,
  diaBr,
  diaDaSemana,
  hojeSP,
  lerDia,
  lerHora,
  mesAno,
  montarChamada,
  semanaDe,
} from "./agenda";

describe("agenda: datas", () => {
  it("dia da semana e semana de segunda a domingo", () => {
    expect(diaDaSemana("2026-12-16")).toBe(3); // quarta
    expect(semanaDe("2026-12-16")).toEqual([
      "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20",
    ]);
    expect(semanaDe("2026-12-20")[0]).toBe("2026-12-14"); // domingo fica no fim
    expect(semanaDe("2026-12-31")[6]).toBe("2027-01-03");
  });

  it("hoje no fuso de São Paulo", () => {
    expect(hojeSP(new Date("2026-12-17T01:30:00Z"))).toBe("2026-12-16");
    expect(hojeSP(new Date("2026-12-17T03:30:00Z"))).toBe("2026-12-17");
  });

  it("formatos", () => {
    expect(mesAno("2026-12-16")).toBe("Dezembro 2026");
    expect(diaBr("2026-12-16")).toBe("16/12/2026");
    expect(lerDia("2026-02-30")).toBeNull();
    expect(lerDia("2026-12-16")).toBe("2026-12-16");
  });

  it("lê horas", () => {
    expect(lerHora("15:00")).toBe("15:00");
    expect(lerHora("9:5")).toBeNull();
    expect(lerHora("9:30")).toBe("09:30");
    expect(lerHora("18h")).toBe("18:00");
    expect(lerHora("24:00")).toBeNull();
    expect(lerHora("")).toBeNull();
  });
});

describe("agenda: aulas e chamada", () => {
  const horarios = [
    { id: "a", turmaId: "t1", diaSemana: 3, horaInicio: "17:15", horaFim: null },
    { id: "b", turmaId: "t2", diaSemana: 3, horaInicio: "10:15", horaFim: "11:00" },
    { id: "c", turmaId: "t1", diaSemana: 1, horaInicio: "08:00", horaFim: null },
  ];

  it("aulas do dia em ordem de hora", () => {
    expect(aulasDoDia(horarios, "2026-12-16").map((h) => h.id)).toEqual(["b", "a"]);
    expect(aulasDoDia(horarios, "2026-12-17")).toEqual([]);
  });

  it("cor estável por turma", () => {
    expect(corDaTurma("t1")).toBe(corDaTurma("t1"));
    expect(corDaTurma("t1")).toMatch(/^#/);
  });

  it("chamada junta alunos da turma, avulsos e registros", () => {
    const linhas = montarChamada(
      [{ id: "1", nome: "Bia" }, { id: "2", nome: "Ana" }],
      [
        { alunoId: "2", nome: "Ana", presente: true, avulso: false },
        { alunoId: "3", nome: "Carla", presente: null, avulso: true },
      ],
    );
    expect(linhas).toEqual([
      { alunoId: "2", nome: "Ana", avulso: false, presente: true },
      { alunoId: "1", nome: "Bia", avulso: false, presente: null },
      { alunoId: "3", nome: "Carla", avulso: true, presente: null },
    ]);
  });
});

describe("aulas recorrentes (Nova aula)", () => {
  const base = { id: "h", turmaId: "t", diaSemana: 3, horaInicio: "15:00", horaFim: "16:00" };

  it("respeita a vigência", () => {
    const h = { ...base, dataInicio: new Date("2026-12-09T00:00:00Z"), dataFim: new Date("2026-12-23T00:00:00Z") };
    expect(aconteceNoDia(h, "2026-12-02")).toBe(false);
    expect(aconteceNoDia(h, "2026-12-09")).toBe(true);
    expect(aconteceNoDia(h, "2026-12-23")).toBe(true);
    expect(aconteceNoDia(h, "2026-12-30")).toBe(false);
    expect(aconteceNoDia(h, "2026-12-10")).toBe(false); // quinta
  });

  it("mensal: mesma semana do mês da primeira aula", () => {
    const base = { id: "h", turmaId: "t", diaSemana: 6, horaInicio: "10:00", horaFim: null, mensal: true };
    // 08/01/2027 é sexta: a primeira aula é no 2º sábado, dia 9.
    expect(proximasAulas({ ...base, dataInicio: new Date("2027-01-08T00:00:00Z") }, "2027-01-01", 3)).toEqual(["2027-01-09", "2027-02-13", "2027-03-13"]);
    // 5º sábado: vale o último sábado de cada mês.
    expect(proximasAulas({ ...base, dataInicio: new Date("2027-01-30T00:00:00Z") }, "2027-01-01", 3)).toEqual(["2027-01-30", "2027-02-27", "2027-03-27"]);
  });

  it("quinzenal: semana sim, semana não, contando da semana de início", () => {
    // início numa segunda (07/12); aula às quartas
    const h = { ...base, quinzenal: true, dataInicio: new Date("2026-12-07T00:00:00Z") };
    expect(proximasAulas(h, "2026-12-01", 3)).toEqual(["2026-12-09", "2026-12-23", "2027-01-06"]);
  });

  it("semanal sem datas continua como antes", () => {
    expect(proximasAulas(base, "2026-12-14", 2)).toEqual(["2026-12-16", "2026-12-23"]);
  });

  it("somarMinutos fica entre 00:00 e 23:59", () => {
    expect(somarMinutos("08:00", 15)).toBe("08:15");
    expect(somarMinutos("00:10", -15)).toBe("00:00");
    expect(somarMinutos("23:50", 15)).toBe("23:59");
  });

  it("conferirFaixas aponta problemas", () => {
    expect(conferirFaixas({})).toMatch(/pelo menos um dia/);
    expect(conferirFaixas({ 1: [] })).toMatch(/Segunda/);
    expect(conferirFaixas({ 1: [{ inicio: "09:00", fim: "08:00" }] })).toMatch(/depois do início/);
    expect(conferirFaixas({ 1: [{ inicio: "08:00", fim: "09:00" }, { inicio: "08:00", fim: "10:00" }] })).toMatch(/mesma hora/);
    expect(conferirFaixas({ 1: [{ inicio: "08:00", fim: "09:00" }], 3: [{ inicio: "19:00", fim: "20:00" }] })).toBeNull();
  });
});
