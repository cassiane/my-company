import { describe, expect, it } from "vitest";
import { fimDoMes, jaComecou, podeFazerCheckin, podeRepor, sugerirAluno, ultimoDiaDaLista } from "./areaAluno";
import { montarChamada } from "./agenda";

const agora = { dia: "2027-01-12", hora: "15:00" };

describe("área do aluno", () => {
  it("check-in só no dia, de 1 hora antes até o fim da aula", () => {
    const aula = { dia: "2027-01-12", hora: "16:00", horaFim: "17:00" };
    expect(podeFazerCheckin(aula, { ...agora, hora: "14:59" })).toBe(false);
    expect(podeFazerCheckin(aula, agora)).toBe(true);
    expect(podeFazerCheckin(aula, { ...agora, hora: "17:00" })).toBe(true);
    expect(podeFazerCheckin(aula, { ...agora, hora: "17:01" })).toBe(false);
    expect(podeFazerCheckin(aula, { dia: "2027-01-11", hora: "16:00" })).toBe(false);
    expect(podeFazerCheckin({ ...aula, horaFim: null }, { ...agora, hora: "17:01" })).toBe(false);
  });

  it("aula já começou na hora exata do início", () => {
    expect(jaComecou({ dia: "2027-01-12", hora: "15:00" }, agora)).toBe(true);
    expect(jaComecou({ dia: "2027-01-12", hora: "15:01" }, agora)).toBe(false);
    expect(jaComecou({ dia: "2027-01-13", hora: "08:00" }, agora)).toBe(false);
  });

  it("reposição só dentro do mesmo mês e em aula futura", () => {
    const origem = { dia: "2027-01-20", hora: "10:00" };
    expect(podeRepor(origem, { dia: "2027-01-31", hora: "10:00" }, agora)).toBe(true);
    expect(podeRepor(origem, { dia: "2027-01-13", hora: "10:00" }, agora)).toBe(true);
    expect(podeRepor(origem, { dia: "2027-02-01", hora: "10:00" }, agora)).toBe(false);
    expect(podeRepor(origem, { dia: "2028-01-20", hora: "10:00" }, agora)).toBe(false);
    expect(podeRepor(origem, { dia: "2027-01-12", hora: "14:00" }, agora)).toBe(false);
  });

  it("fim do mês e alcance da lista", () => {
    expect(fimDoMes("2028-02-10")).toBe("2028-02-29");
    expect(fimDoMes("2026-12-22")).toBe("2026-12-31");
    expect(ultimoDiaDaLista("2026-12-22")).toBe("2026-12-31");
    expect(ultimoDiaDaLista("2026-12-30")).toBe("2027-01-06");
  });

  it("sugere o cadastro pelo nome, e-mail ou telefone", () => {
    const alunos = [
      { nome: "Bia Souza", email: null, telefone: "(11) 98888-7777" },
      { nome: "José  da Silva", email: "ze@x.com", telefone: null },
    ];
    expect(sugerirAluno({ nome: "jose da silva", email: "a@a", telefone: null }, alunos)).toBe(alunos[1]);
    expect(sugerirAluno({ nome: "Zé", email: "ze@x.com", telefone: null }, alunos)).toBe(alunos[1]);
    expect(sugerirAluno({ nome: "Mãe", email: "m@x", telefone: "11988887777" }, alunos)).toBe(alunos[0]);
    expect(sugerirAluno({ nome: "Outro", email: "o@x", telefone: null }, alunos)).toBeNull();
  });

  it("a chamada mostra check-in, reposição e quem remarcou", () => {
    const linhas = montarChamada(
      [{ id: "a", nome: "Ana" }, { id: "b", nome: "Bia" }],
      [
        { alunoId: "a", nome: "Ana", presente: null, avulso: false, checkin: true },
        { alunoId: "c", nome: "Caio", presente: null, avulso: true, reposicao: true },
      ],
      new Set(["b"]),
    );
    expect(linhas.map((l) => [l.alunoId, !!l.checkin, !!l.reposicao, !!l.remarcou])).toEqual([
      ["a", true, false, false],
      ["b", false, false, true],
      ["c", false, true, false],
    ]);
  });
});
