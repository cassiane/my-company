import type { Prisma, PrismaClient } from "@prisma/client";
import { chaveAula } from "./agenda";
import { textoParaData } from "./datas";
import { frequentaHorario } from "./matriculas";

type Banco = PrismaClient | Prisma.TransactionClient;

/**
 * Lugares ocupados em cada aula do período: matriculados que frequentam o horário
 * (menos quem avisou que não vem) + avulsos da aula. Devolve uma função que consulta uma aula.
 */
export async function carregarOcupacao(banco: Banco, turmaIds: string[], de: string, ate: string) {
  const data = { gte: textoParaData(de)!, lte: textoParaData(ate)! };
  const [matriculas, avulsos, remarcadas] = await Promise.all([
    banco.matricula.findMany({
      where: { turmaId: { in: turmaIds }, situacao: "ATIVA", aluno: { ativo: true } },
      select: { alunoId: true, turmaId: true, horarios: { select: { horarioId: true } } },
    }),
    banco.presenca.findMany({ where: { turmaId: { in: turmaIds }, data, avulso: true }, select: { alunoId: true, turmaId: true, data: true, hora: true } }),
    banco.reposicao.findMany({ where: { turmaId: { in: turmaIds }, data }, select: { alunoId: true, turmaId: true, data: true, hora: true } }),
  ]);
  const porAula = (registros: typeof avulsos) => {
    const mapa = new Map<string, Set<string>>();
    for (const r of registros) {
      const k = chaveAula(r.turmaId, r.data.toISOString().slice(0, 10), r.hora);
      mapa.set(k, (mapa.get(k) ?? new Set()).add(r.alunoId));
    }
    return mapa;
  };
  const avulsosDa = porAula(avulsos);
  const remarcadasDa = porAula(remarcadas);
  return (turmaId: string, dia: string, hora: string, horarioId: string) => {
    const k = chaveAula(turmaId, dia, hora);
    const alunos = new Set(matriculas.filter((m) => m.turmaId === turmaId && frequentaHorario(m.horarios, horarioId)).map((m) => m.alunoId));
    for (const id of remarcadasDa.get(k) ?? []) alunos.delete(id);
    for (const id of avulsosDa.get(k) ?? []) alunos.add(id);
    return alunos.size;
  };
}
