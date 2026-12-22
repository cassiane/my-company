import "server-only";
import { podeFazerChamada, professoresDaAula } from "./chamada";
import { db } from "./db";
import { veFinanceiro, type DadosSessao } from "./token";

/** Confere no banco se a pessoa pode fazer a chamada desta aula. */
export async function podeNaAula(usuario: DadosSessao, turmaId: string, dia: string, hora: string): Promise<boolean> {
  if (veFinanceiro(usuario.papel)) return true;
  const [eu, turma] = await Promise.all([
    db.usuario.findUnique({ where: { id: usuario.usuarioId }, select: { profissionalId: true } }),
    db.turma.findUnique({
      where: { id: turmaId },
      select: { profissionalId: true, horarios: { include: { instrutores: { select: { id: true } } } } },
    }),
  ]);
  if (!eu || !turma) return false;
  return podeFazerChamada(usuario.papel, eu.profissionalId, professoresDaAula(turma, dia, hora));
}
