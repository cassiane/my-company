import { SignJWT, jwtVerify } from "jose";

export type Papel = "ADMIN" | "FINANCEIRO" | "PROFESSOR";

const PAPEIS: Papel[] = ["ADMIN", "FINANCEIRO", "PROFESSOR"];

export interface DadosSessao {
  usuarioId: string;
  nome: string;
  papel: Papel;
}

export const COOKIE_SESSAO = "sessao";
export const DURACAO_SESSAO_SEGUNDOS = 60 * 60 * 24 * 7; // 7 dias

function chave() {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo || segredo.length < 32) {
    throw new Error("SESSION_SECRET não configurado (mínimo 32 caracteres).");
  }
  return new TextEncoder().encode(segredo);
}

export async function assinarSessao(dados: DadosSessao): Promise<string> {
  return new SignJWT({ ...dados })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_SESSAO_SEGUNDOS}s`)
    .sign(chave());
}

export async function lerSessao(token: string | undefined): Promise<DadosSessao | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave());
    const { usuarioId, nome, papel } = payload as Partial<DadosSessao>;
    if (!usuarioId || !nome || !papel || !PAPEIS.includes(papel)) return null;
    return { usuarioId, nome, papel };
  } catch {
    return null;
  }
}

// Suporte (abrir pedidos e conversar) é para todos; o quadro é só da administração.
const AREAS_PROFESSOR = ["/agenda", "/alunos", "/turmas", "/suporte"];
const AREAS_FINANCEIRO = [...AREAS_PROFESSOR, "/profissionais", "/entradas", "/saidas", "/relatorio"];

function dentroDe(caminho: string, areas: string[]) {
  return areas.some((a) => caminho === a || caminho.startsWith(`${a}/`));
}

/**
 * Quem acessa o quê:
 * - ADMIN: tudo, inclusive a tela de acessos (usuários e papéis).
 * - FINANCEIRO: alunos, turmas, profissionais, entradas, saídas e relatório.
 * - PROFESSOR: agenda (horários e chamada), alunos e turmas.
 * - Todos: suporte (os próprios pedidos). O quadro de pedidos é só do ADMIN.
 */
export function podeAcessar(papel: Papel, caminho: string): boolean {
  if (caminho === "/") return true;
  if (papel === "ADMIN") return true;
  if (dentroDe(caminho, ["/suporte/quadro"])) return false;
  if (papel === "FINANCEIRO") return dentroDe(caminho, AREAS_FINANCEIRO);
  return dentroDe(caminho, AREAS_PROFESSOR);
}

/** Pode ver e lançar valores (mensalidades, despesas, rateio). */
export function veFinanceiro(papel: Papel): boolean {
  return papel === "ADMIN" || papel === "FINANCEIRO";
}
