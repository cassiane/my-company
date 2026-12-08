import { db } from "@/lib/db";
import type { AlunoOpcao } from "./EntradaCampos";

/** Alunos ativos (mais o aluno da entrada, se estiver inativo) e turmas. */
export async function opcoesEntrada(incluirAlunoId?: string) {
  const [alunos, turmas] = await Promise.all([
    db.aluno.findMany({
      where: { OR: [{ ativo: true }, { id: incluirAlunoId ?? "" }] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, mensalidadeCentavos: true, turmas: { select: { turmaId: true } } },
    }),
    db.turma.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  const opcoes: AlunoOpcao[] = alunos.map((a) => ({
    id: a.id,
    nome: a.nome,
    mensalidadeCentavos: a.mensalidadeCentavos,
    turmaIds: a.turmas.map((m) => m.turmaId),
  }));
  return { alunos: opcoes, turmas };
}
