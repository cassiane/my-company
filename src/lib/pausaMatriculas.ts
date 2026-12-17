import { db } from "@/lib/db";
import { DIA_LIMITE_RENOVACAO, PRIMEIRO_MES_RENOVACAO, devePausar, hojeSP } from "@/lib/matriculas";

/**
 * Pausa as matrículas ativas que não foram renovadas até o dia 10 do mês.
 * Chamada ao abrir as telas de matrículas e da agenda (não precisa de tarefa agendada).
 */
export async function pausarNaoRenovadas(): Promise<void> {
  const hoje = hojeSP();
  if (hoje.slice(0, 7) < PRIMEIRO_MES_RENOVACAO) return;
  if (Number(hoje.slice(8, 10)) <= DIA_LIMITE_RENOVACAO) return;
  const mes = new Date(`${hoje.slice(0, 7)}-01T00:00:00Z`);
  const [ativas, renovadas] = await Promise.all([
    db.matricula.findMany({ where: { situacao: "ATIVA", dataInicio: { lt: mes } }, select: { alunoId: true, turmaId: true, situacao: true, dataInicio: true } }),
    db.entrada.findMany({ where: { competencia: mes, renovacaoId: { not: null }, turmaId: { not: null } }, select: { alunoId: true, turmaId: true } }),
  ]);
  if (ativas.length === 0) return;
  const porAluno = new Map<string, Set<string>>();
  for (const r of renovadas) {
    if (!r.alunoId) continue;
    if (!porAluno.has(r.alunoId)) porAluno.set(r.alunoId, new Set());
    porAluno.get(r.alunoId)!.add(r.turmaId!);
  }
  const pausar = ativas.filter((m) => devePausar(m, porAluno.get(m.alunoId) ?? new Set(), hoje));
  if (pausar.length === 0) return;
  await db.matricula.updateMany({
    where: { situacao: "ATIVA", OR: pausar.map(({ alunoId, turmaId }) => ({ alunoId, turmaId })) },
    data: { situacao: "PAUSADA" },
  });
}
