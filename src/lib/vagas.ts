import type { Prisma, PrismaClient } from "@prisma/client";
import { chaveAula } from "./agenda";
import { textoParaData } from "./datas";

type Banco = PrismaClient | Prisma.TransactionClient;

/**
 * Lugares ocupados em cada aula do período: matrículas ativas + avulsos da aula
 * − quem avisou que não vem. Devolve uma função que consulta uma aula.
 */
export async function carregarOcupacao(banco: Banco, turmaIds: string[], de: string, ate: string) {
  const data = { gte: textoParaData(de)!, lte: textoParaData(ate)! };
  const ativa = { situacao: "ATIVA" as const, aluno: { ativo: true } };
  const [turmas, avulsos, remarcadas] = await Promise.all([
    banco.turma.findMany({ where: { id: { in: turmaIds } }, select: { id: true, _count: { select: { alunos: { where: ativa } } } } }),
    banco.presenca.findMany({ where: { turmaId: { in: turmaIds }, data, avulso: true }, select: { turmaId: true, data: true, hora: true } }),
    banco.reposicao.findMany({
      where: { turmaId: { in: turmaIds }, data },
      select: { turmaId: true, data: true, hora: true, aluno: { select: { turmas: { where: ativa, select: { turmaId: true } } } } },
    }),
  ]);
  const matriculados = new Map(turmas.map((t) => [t.id, t._count.alunos]));
  const ajuste = new Map<string, number>();
  const somar = (r: { turmaId: string; data: Date; hora: string }, n: number) => {
    const k = chaveAula(r.turmaId, r.data.toISOString().slice(0, 10), r.hora);
    ajuste.set(k, (ajuste.get(k) ?? 0) + n);
  };
  for (const a of avulsos) somar(a, 1);
  // Quem saiu da modalidade depois de remarcar já não conta entre os matriculados.
  for (const r of remarcadas) if (r.aluno.turmas.some((t) => t.turmaId === r.turmaId)) somar(r, -1);
  return (turmaId: string, dia: string, hora: string) =>
    (matriculados.get(turmaId) ?? 0) + (ajuste.get(chaveAula(turmaId, dia, hora)) ?? 0);
}
