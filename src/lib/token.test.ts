import { describe, expect, it } from "vitest";
import { podeAcessar, veFinanceiro } from "./token";

describe("podeAcessar", () => {
  it("professor vê agenda, alunos e turmas", () => {
    for (const c of ["/", "/agenda", "/agenda/aula", "/agenda/horarios", "/alunos", "/alunos/novo", "/turmas/abc"]) {
      expect(podeAcessar("PROFESSOR", c)).toBe(true);
    }
    for (const c of ["/entradas", "/saidas", "/profissionais", "/relatorio", "/usuarios", "/alunosX"]) {
      expect(podeAcessar("PROFESSOR", c)).toBe(false);
    }
  });

  it("financeiro vê o financeiro mas não os acessos", () => {
    for (const c of ["/alunos", "/turmas", "/profissionais", "/entradas/1", "/saidas", "/relatorio"]) {
      expect(podeAcessar("FINANCEIRO", c)).toBe(true);
    }
    expect(podeAcessar("FINANCEIRO", "/usuarios")).toBe(false);
  });

  it("todos abrem pedidos de suporte, mas só admin vê o quadro", () => {
    for (const papel of ["PROFESSOR", "FINANCEIRO"] as const) {
      expect(podeAcessar(papel, "/suporte")).toBe(true);
      expect(podeAcessar(papel, "/suporte/novo")).toBe(true);
      expect(podeAcessar(papel, "/suporte/abc")).toBe(true);
      expect(podeAcessar(papel, "/suporte/quadro")).toBe(false);
    }
    expect(podeAcessar("ADMIN", "/suporte/quadro")).toBe(true);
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
