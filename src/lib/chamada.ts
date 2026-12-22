/**
 * Quem pode fazer a chamada de uma aula, sem banco de dados.
 */
import { aconteceNoDia, type Horario } from "./agenda";
import { veFinanceiro, type Papel } from "./token";

export const AVISO_OUTRO_PROFESSOR = "Só o professor desta aula pode fazer a chamada.";

export interface TurmaDaAula {
  profissionalId: string | null;
  horarios: (Horario & { instrutores: { id: string }[] })[];
}

/**
 * Professores da aula (modalidade + dia + hora): os instrutores do horário ou, sem
 * instrutores, o responsável pela modalidade. Na aula extra (sem horário fixo no
 * dia), valem o responsável e todos os instrutores da modalidade.
 */
export function professoresDaAula(turma: TurmaDaAula, dia: string, hora: string): string[] {
  const responsavel = turma.profissionalId ? [turma.profissionalId] : [];
  const daAula = turma.horarios.filter((h) => h.horaInicio === hora && aconteceNoDia(h, dia));
  const ids = daAula.length
    ? daAula.flatMap((h) => (h.instrutores.length ? h.instrutores.map((i) => i.id) : responsavel))
    : [...responsavel, ...turma.horarios.flatMap((h) => h.instrutores.map((i) => i.id))];
  return [...new Set(ids)];
}

/**
 * Administração e financeiro fazem qualquer chamada; o professor, só a das aulas dele.
 * Ficam liberados: a aula sem nenhum professor e o acesso de professor ainda não
 * ligado a um profissional em Acessos (não dá para saber quais são as aulas dele).
 */
export function podeFazerChamada(papel: Papel, profissionalId: string | null, professores: string[]): boolean {
  if (veFinanceiro(papel)) return true;
  if (papel !== "PROFESSOR") return false;
  return !profissionalId || professores.length === 0 || professores.includes(profissionalId);
}
