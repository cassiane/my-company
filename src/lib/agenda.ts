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

/** Hora atual no fuso de São Paulo, como "HH:MM". */
export function horaSP(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(agora);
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
  quinzenal?: boolean;
  mensal?: boolean;
  dataInicio?: Date | null;
  dataFim?: Date | null;
}

const paraDia = (d: Date) => d.toISOString().slice(0, 10);

/** Semanas inteiras entre a semana (seg–dom) de `de` e a de `ate`. */
export function semanasEntre(de: string, ate: string): number {
  const ms = Date.parse(`${semanaDe(ate)[0]}T00:00:00Z`) - Date.parse(`${semanaDe(de)[0]}T00:00:00Z`);
  return Math.round(ms / (7 * 24 * 60 * 60 * 1000));
}

/** 1 a 4 = 1ª a 4ª vez do dia da semana no mês; 5 = a quinta. */
export function semanaDoMes(dia: string): number {
  return Math.ceil(Number(dia.slice(8, 10)) / 7);
}

/** `dia` cai na mesma semana do mês que a primeira aula a partir de `ini`? Na 5ª, vale a última do mês. */
function mesmaSemanaDoMes(ini: string, dia: string): boolean {
  const primeira = somarDias(ini, (diaDaSemana(dia) - diaDaSemana(ini) + 7) % 7);
  const semana = semanaDoMes(primeira);
  return semana === 5 ? somarDias(dia, 7).slice(0, 7) !== dia.slice(0, 7) : semanaDoMes(dia) === semana;
}

/**
 * true se o horário tem aula no dia: mesmo dia da semana, dentro da vigência
 * e, se for quinzenal, numa semana par contando da semana da data de início;
 * se for mensal, na mesma semana do mês da primeira aula (ex.: todo 2º sábado).
 */
export function aconteceNoDia(h: Horario, dia: string): boolean {
  if (h.diaSemana !== diaDaSemana(dia)) return false;
  const ini = h.dataInicio ? paraDia(h.dataInicio) : null;
  if (ini && dia < ini) return false;
  if (h.dataFim && dia > paraDia(h.dataFim)) return false;
  if (h.quinzenal && ini && semanasEntre(ini, dia) % 2 !== 0) return false;
  if (h.mensal && ini && !mesmaSemanaDoMes(ini, dia)) return false;
  return true;
}

/** Horários que acontecem no dia, em ordem de hora. */
export function aulasDoDia<H extends Horario>(horarios: H[], dia: string): H[] {
  return horarios
    .filter((h) => aconteceNoDia(h, dia))
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/** Próximas datas (a partir de `desde`) em que o horário tem aula. */
export function proximasAulas(h: Horario, desde: string, quantas: number): string[] {
  const datas: string[] = [];
  for (let i = 0, d = desde; i < 400 && datas.length < quantas; i++, d = somarDias(d, 1)) {
    if (aconteceNoDia(h, d)) datas.push(d);
  }
  return datas;
}

/** Soma minutos a "HH:MM", sem passar de 00:00 a 23:59. */
export function somarMinutos(hora: string, minutos: number): string {
  const [h, m] = hora.split(":").map(Number);
  const total = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + minutos));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export interface Faixa {
  inicio: string;
  fim: string;
}

/**
 * Confere as faixas de horário de cada dia escolhido no assistente "Nova aula".
 * Devolve a mensagem do primeiro problema, ou null se está tudo certo.
 */
export function conferirFaixas(dias: Record<number, Faixa[]>): string | null {
  const escolhidos = Object.keys(dias).map(Number);
  if (escolhidos.length === 0) return "Escolha pelo menos um dia.";
  for (const d of escolhidos) {
    const faixas = dias[d];
    if (faixas.length === 0) return `Adicione um horário na ${DIAS_SEMANA[d]}.`;
    for (const f of faixas) {
      if (!lerHora(f.inicio) || !lerHora(f.fim)) return `Horário incompleto na ${DIAS_SEMANA[d]}.`;
      if (f.fim <= f.inicio) return `Na ${DIAS_SEMANA[d]}, o fim precisa ser depois do início.`;
    }
    const inicios = faixas.map((f) => f.inicio);
    if (new Set(inicios).size !== inicios.length) return `Há dois horários começando na mesma hora na ${DIAS_SEMANA[d]}.`;
  }
  return null;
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
  /** Aluno em aula experimental (avulso) e o valor cobrado por ela. */
  experimental?: boolean;
  /** Aluno em aula particular (avulso), também com valor. */
  particular?: boolean;
  valorCentavos?: number | null;
  /** Aula experimental marcada pelo próprio aluno. */
  agendada?: boolean;
  /** O aluno fez check-in pela área do aluno. */
  checkin?: boolean;
  /** Está nesta aula para repor outra. */
  reposicao?: boolean;
  /** Avisou que não vem a esta aula (vai repor em outra). */
  remarcou?: boolean;
}

/**
 * Lista da chamada: alunos da turma (ativos) + avulsos da aula + quem já
 * tem presença registrada (mesmo se saiu da turma depois). Ordem alfabética.
 */
export function montarChamada(
  daTurma: { id: string; nome: string }[],
  registros: { alunoId: string; nome: string; presente: boolean | null; avulso: boolean; experimental?: boolean; particular?: boolean; valorCentavos?: number | null; agendada?: boolean; checkin?: boolean; reposicao?: boolean }[],
  remarcaram: Set<string> = new Set(),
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
      ...(!ja && r.experimental && { experimental: true, valorCentavos: r.valorCentavos ?? null }),
      ...(!ja && r.particular && { particular: true, valorCentavos: r.valorCentavos ?? null }),
      ...(!ja && r.agendada && { agendada: true }),
      ...(r.checkin && { checkin: true }),
      ...(!ja && r.reposicao && { reposicao: true }),
    });
  }
  for (const l of linhas.values()) if (remarcaram.has(l.alunoId)) l.remarcou = true;
  return [...linhas.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
