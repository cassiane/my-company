/**
 * Regras das matrículas (sem banco de dados).
 * A renovação do mês vai do dia 1 ao dia DIA_LIMITE_RENOVACAO. Depois disso, a
 * matrícula ativa que não foi renovada passa a "pausada" automaticamente.
 */
import type { SituacaoMatricula } from "@prisma/client";

export const DIA_LIMITE_RENOVACAO = 10;

/**
 * Primeiro mês ("AAAA-MM") em que a renovação é cobrada e a pausa automática vale.
 * As matrículas começaram a ser usadas em dez/2026, depois do dia 10; por isso
 * ninguém é pausado nem aparece como atrasado antes de janeiro/2027.
 */
export const PRIMEIRO_MES_RENOVACAO = "2027-01";

export const SITUACOES: { valor: SituacaoMatricula; nome: string; cor: "success" | "warning" | "default" }[] = [
  { valor: "ATIVA", nome: "Ativa", cor: "success" },
  { valor: "PAUSADA", nome: "Pausada", cor: "warning" },
  { valor: "CANCELADA", nome: "Cancelada", cor: "default" },
];

export function nomeSituacao(s: SituacaoMatricula): string {
  return SITUACOES.find((x) => x.valor === s)?.nome ?? s;
}

export function lerSituacao(texto: string): SituacaoMatricula | null {
  return SITUACOES.find((x) => x.valor === texto)?.valor ?? null;
}

/** Hoje no fuso de São Paulo, como "AAAA-MM-DD". */
export function hojeSP(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** O aluno vai a este horário? Sem horários escolhidos na matrícula, vai a todos os da modalidade. */
export function frequentaHorario(escolhidos: { horarioId: string }[], horarioId: string): boolean {
  return escolhidos.length === 0 || escolhidos.some((h) => h.horarioId === horarioId);
}

type MatriculaBasica = { turmaId: string; situacao: SituacaoMatricula; dataInicio: Date };

/**
 * A matrícula deve ser pausada hoje? Só se estiver ativa, o prazo do mês já
 * passou, ela começou antes deste mês e não há renovação do mês para ela.
 * @param hoje "AAAA-MM-DD" (São Paulo)
 * @param renovadas turmas já renovadas pelo aluno no mês de hoje
 */
export function devePausar(m: MatriculaBasica, renovadas: Set<string>, hoje: string): boolean {
  if (m.situacao !== "ATIVA") return false;
  if (hoje.slice(0, 7) < PRIMEIRO_MES_RENOVACAO) return false;
  if (Number(hoje.slice(8, 10)) <= DIA_LIMITE_RENOVACAO) return false;
  if (m.dataInicio.toISOString().slice(0, 7) >= hoje.slice(0, 7)) return false;
  return !renovadas.has(m.turmaId);
}

export type EstadoRenovacao = "renovada" | "pendente" | "atrasada" | "nao_se_aplica";

/**
 * Como está a renovação de uma matrícula num mês ("AAAA-MM").
 * - renovada: há pagamento do mês para a modalidade;
 * - pendente: ainda dá tempo (mês atual até o dia 10, ou mês futuro);
 * - atrasada: o prazo passou sem renovação;
 * - nao_se_aplica: cancelada ou começou depois desse mês.
 */
export function estadoRenovacao(m: MatriculaBasica, renovada: boolean, mes: string, hoje: string): EstadoRenovacao {
  if (renovada) return "renovada";
  if (m.situacao === "CANCELADA") return "nao_se_aplica";
  const inicio = m.dataInicio.toISOString().slice(0, 7);
  if (inicio > mes) return "nao_se_aplica";
  if (mes < PRIMEIRO_MES_RENOVACAO) return "pendente";
  const mesHoje = hoje.slice(0, 7);
  if (mes > mesHoje) return "pendente";
  if (mes === mesHoje && (Number(hoje.slice(8, 10)) <= DIA_LIMITE_RENOVACAO || inicio === mes)) return "pendente";
  return "atrasada";
}

/** Tamanho máximo do comprovante (o envio do formulário tem limite de 4 MB). */
export const COMPROVANTE_MAX_BYTES = 3 * 1024 * 1024;
export const COMPROVANTE_TIPOS = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export function validarComprovante(arquivo: { size: number; type: string } | null): string | null {
  if (!arquivo || arquivo.size === 0) return null;
  if (arquivo.size > COMPROVANTE_MAX_BYTES) return "O comprovante pode ter no máximo 3 MB.";
  if (!COMPROVANTE_TIPOS.includes(arquivo.type)) return "O comprovante precisa ser PDF ou imagem (JPG, PNG, WEBP ou HEIC).";
  return null;
}
