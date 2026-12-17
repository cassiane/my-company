import { describe, expect, it } from "vitest";
import {
  aulasDoDia,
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
