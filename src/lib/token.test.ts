import { describe, expect, it } from "vitest";
import { paginaInicial, podeAcessar, veFinanceiro } from "./token";

describe("podeAcessar", () => {
  it("professor só vê a página inicial, a agenda e os relatórios", () => {
    for (const c of ["/", "/agenda", "/agenda/aula", "/agenda/compromisso/novo", "/relatorios", "/relatorios/abc"]) {
      expect(podeAcessar("PROFESSOR", c)).toBe(true);
    }
    for (const c of ["/suporte", "/suporte/novo", "/agenda/horarios", "/alunos", "/alunos/novo", "/turmas", "/turmas/abc", "/matriculas", "/entradas", "/saidas", "/profissionais", "/relatorio", "/usuarios", "/agendaX"]) {
      expect(podeAcessar("PROFESSOR", c)).toBe(false);
    }
  });

  it("financeiro vê o financeiro mas não os acessos", () => {
    for (const c of ["/agenda/horarios", "/alunos", "/turmas", "/matriculas", "/matriculas/aluno/1", "/profissionais", "/entradas/1", "/saidas", "/relatorio"]) {
      expect(podeAcessar("FINANCEIRO", c)).toBe(true);
    }
    expect(podeAcessar("FINANCEIRO", "/usuarios")).toBe(false);
  });

  it("professor e financeiro entram na página inicial", () => {
    expect(paginaInicial("PROFESSOR")).toBe("/");
    expect(paginaInicial("FINANCEIRO")).toBe("/");
  });

  it("a equipe abre pedidos de suporte, mas só admin vê o quadro", () => {
    for (const papel of ["FINANCEIRO"] as const) {
      expect(podeAcessar(papel, "/suporte")).toBe(true);
      expect(podeAcessar(papel, "/suporte/novo")).toBe(true);
      expect(podeAcessar(papel, "/suporte/abc")).toBe(true);
      expect(podeAcessar(papel, "/suporte/quadro")).toBe(false);
    }
    expect(podeAcessar("ADMIN", "/suporte/quadro")).toBe(true);
  });

  it("aluno só vê a área do aluno, e a equipe não alcança pelo papel", () => {
    for (const c of ["/aluno", "/aluno/aulas", "/aluno/modalidade/1/foto", "/aluno/comprovantes", "/aluno/remarcar"]) {
      expect(podeAcessar("ALUNO", c)).toBe(true);
      expect(podeAcessar("PROFESSOR", c)).toBe(false);
      expect(podeAcessar("FINANCEIRO", c)).toBe(false);
    }
    for (const c of ["/", "/agenda", "/agenda/aula", "/alunos", "/alunos/acessos", "/matriculas", "/relatorios", "/suporte", "/usuarios"]) {
      expect(podeAcessar("ALUNO", c)).toBe(false);
    }
    expect(paginaInicial("ALUNO")).toBe("/aluno");
    expect(veFinanceiro("ALUNO")).toBe(false);
  });

  it("admin vê tudo", () => {
    expect(podeAcessar("ADMIN", "/usuarios/1")).toBe(true);
    expect(podeAcessar("ADMIN", "/entradas")).toBe(true);
  });

  it("só admin e financeiro veem valores", () => {
    expect(veFinanceiro("ADMIN")).toBe(true);
    expect(veFinanceiro("FINANCEIRO")).toBe(true);
    expect(veFinanceiro("PROFESSOR")).toBe(false);
  });
});
