import { describe, expect, it } from "vitest";
import { ordenarAlunos, paginaDeAlunos } from "./listaAlunos";

const alunos = ["Bruna", "Ana", "Élida", "Carla", "Davi", "Fábio", "Gil"].map((nome, i) => ({ id: String(i), nome }));

describe("lista de alunos da turma", () => {
  it("põe quem já está na turma primeiro, depois por nome", () => {
    const ordem = ordenarAlunos(alunos, ["6", "3"]).map((a) => a.nome);
    expect(ordem).toEqual(["Carla", "Gil", "Ana", "Bruna", "Davi", "Élida", "Fábio"]);
  });

  it("mostra 5 por página", () => {
    const p1 = paginaDeAlunos(alunos, "", 1);
    expect(p1.itens).toHaveLength(5);
    expect(p1.totalPaginas).toBe(2);
    expect(paginaDeAlunos(alunos, "", 2).itens).toHaveLength(2);
    expect(paginaDeAlunos(alunos, "", 9).pagina).toBe(2);
  });

  it("pesquisa pelo nome ignorando acentos e maiúsculas", () => {
    expect(paginaDeAlunos(alunos, "elida", 1).itens.map((a) => a.nome)).toEqual(["Élida"]);
    expect(paginaDeAlunos(alunos, "FAB", 1).total).toBe(1);
    expect(paginaDeAlunos(alunos, "zzz", 1)).toMatchObject({ total: 0, pagina: 1, totalPaginas: 1 });
  });
});
