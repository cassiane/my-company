/**
 * Agenda das turmas: contas com datas e horários, sem banco de dados.
 * Os dias são textos "AAAA-MM-DD" (sem fuso) e as horas "HH:MM".
 */
import { textoParaData } from "./datas";

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** Hoje no fuso de São Paulo, como "AAAA-MM-DD". */
export function hojeSP(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** "AAAA-MM-DD" válido ou null. */
export function lerDia(texto: string | undefined | null): string | null {
  return texto && textoParaData(texto) ? texto : null;
}

/** 0 = domingo ... 6 = sábado */
export function diaDaSemana(dia: string): number {
  return new Date(`${dia}T00:00:00Z`).getUTCDay();
}

export function somarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Os 7 dias da semana do dia informado, de segunda a domingo. */
export function semanaDe(dia: string): string[] {
  const recuo = (diaDaSemana(dia) + 6) % 7; // segunda = 0
  const segunda = somarDias(dia, -recuo);
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}

/** "Dezembro 2026" */
export function mesAno(dia: string): string {
  const [a, m] = dia.split("-");
  return `${MESES[Number(m) - 1]} ${a}`;
}

/** "16/12/2026" */
export function diaBr(dia: string): string {
  const [a, m, d] = dia.split("-");
  return `${d}/${m}/${a}`;
}

/** "HH:MM" válido (00:00 a 23:59) ou null. Aceita "9:30" e "930". */
export function lerHora(texto: string | undefined | null): string | null {
  const t = (texto ?? "").trim().replace("h", ":");
  const m = /^(\d{1,2}):?(\d{2})?$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export interface Horario {
  id: string;
  turmaId: string;
  diaSemana: number;
  horaInicio: string;
  horaFim: string | null;
}

/** Horários que acontecem no dia, em ordem de hora. */
export function aulasDoDia<H extends Horario>(horarios: H[], dia: string): H[] {
  const ds = diaDaSemana(dia);
  return horarios
    .filter((h) => h.diaSemana === ds)
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/** Chave de uma aula: turma + dia + hora. */
export function chaveAula(turmaId: string, dia: string, hora: string): string {
  return `${turmaId}|${dia}|${hora}`;
}

const CORES = ["#6a2c91", "#2e7d32", "#c77700", "#1565c0", "#c2185b", "#00838f", "#8d6e63", "#5e35b1"];

/** Cor fixa para cada turma (sempre a mesma para o mesmo id). */
export function corDaTurma(turmaId: string): string {
  let soma = 0;
  for (const c of turmaId) soma = (soma * 31 + c.charCodeAt(0)) >>> 0;
  return CORES[soma % CORES.length];
}

export interface LinhaChamada {
  alunoId: string;
  nome: string;
  avulso: boolean;
  presente: boolean | null;
}

/**
 * Lista da chamada: alunos da turma (ativos) + avulsos da aula + quem já
 * tem presença registrada (mesmo se saiu da turma depois). Ordem alfabética.
 */
export function montarChamada(
  daTurma: { id: string; nome: string }[],
  registros: { alunoId: string; nome: string; presente: boolean | null; avulso: boolean }[],
): LinhaChamada[] {
  const linhas = new Map<string, LinhaChamada>();
  for (const a of daTurma) linhas.set(a.id, { alunoId: a.id, nome: a.nome, avulso: false, presente: null });
  for (const r of registros) {
    const ja = linhas.get(r.alunoId);
    linhas.set(r.alunoId, {
      alunoId: r.alunoId,
      nome: r.nome,
      avulso: ja ? false : r.avulso,
      presente: r.presente,
    });
  }
  return [...linhas.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
