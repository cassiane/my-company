/**
 * Regras da área do aluno (sem banco de dados): check-in e remarcação.
 * Dias "AAAA-MM-DD" e horas "HH:MM", sempre no horário de São Paulo.
 */
import { somarDias, somarMinutos } from "./agenda";

export interface Momento {
  dia: string;
  hora: string;
}

/** Minutos antes do início em que o check-in abre. */
export const CHECKIN_MINUTOS_ANTES = 60;
/** Duração considerada quando a aula não tem hora de término. */
const DURACAO_PADRAO_MINUTOS = 60;

export function jaComecou(aula: Momento, agora: Momento): boolean {
  return aula.dia < agora.dia || (aula.dia === agora.dia && aula.hora <= agora.hora);
}

/** O check-in vale no dia da aula, de 1 hora antes do início até o término. */
export function podeFazerCheckin(aula: Momento & { horaFim: string | null }, agora: Momento): boolean {
  if (aula.dia !== agora.dia) return false;
  const fim = aula.horaFim ?? somarMinutos(aula.hora, DURACAO_PADRAO_MINUTOS);
  return agora.hora >= somarMinutos(aula.hora, -CHECKIN_MINUTOS_ANTES) && agora.hora <= fim;
}

/** Último dia do mês de `dia`. */
export function fimDoMes(dia: string): string {
  const [a, m] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}

/** Uma aula só pode ser reposta em outra do mesmo mês que ainda não começou. */
export function podeRepor(origem: Momento, destino: Momento, agora: Momento): boolean {
  return origem.dia.slice(0, 7) === destino.dia.slice(0, 7) && !jaComecou(destino, agora);
}

/** A tela do aluno vai até o fim do mês e mostra pelo menos os próximos 7 dias. */
export function ultimoDiaDaLista(hoje: string): string {
  const fim = fimDoMes(hoje);
  const semana = somarDias(hoje, 7);
  return fim > semana ? fim : semana;
}

export function diasEntre(de: string, ate: string): string[] {
  const dias: string[] = [];
  for (let d = de; d <= ate; d = somarDias(d, 1)) dias.push(d);
  return dias;
}

/** Ignora maiúsculas, acentos e espaços a mais. */
export function normalizar(nome: string) {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}
const digitos = (t: string | null) => (t ?? "").replace(/\D/g, "").slice(-8);

/** Cadastro mais parecido com um registro: mesmo nome, depois e-mail, depois telefone. */
export function sugerirAluno<A extends { nome: string; email: string | null; telefone: string | null }>(
  registro: { nome: string; email: string; telefone: string | null },
  alunos: A[],
): A | null {
  const nome = normalizar(registro.nome);
  const tel = digitos(registro.telefone);
  return (
    alunos.find((a) => normalizar(a.nome) === nome) ??
    alunos.find((a) => a.email?.trim().toLowerCase() === registro.email) ??
    alunos.find((a) => tel.length === 8 && digitos(a.telefone) === tel) ??
    null
  );
}
