import { SignJWT, jwtVerify } from "jose";

export type Papel = "ADMIN" | "FINANCEIRO" | "PROFESSOR" | "ALUNO";

const PAPEIS: Papel[] = ["ADMIN", "FINANCEIRO", "PROFESSOR", "ALUNO"];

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

// Suporte (abrir pedidos e conversar) é da equipe; o quadro é só da administração.
// Professores: só a agenda (aulas, chamada, aluno experimental, compromissos) e os relatórios enviados a eles.
const AREAS_PROFESSOR = ["/agenda", "/relatorios"];
const SO_EQUIPE = ["/agenda/horarios"];
const AREAS_FINANCEIRO = ["/agenda", "/relatorios", "/suporte", "/alunos", "/turmas", "/matriculas", "/profissionais", "/entradas", "/saidas", "/relatorio"];

function dentroDe(caminho: string, areas: string[]) {
  return areas.some((a) => caminho === a || caminho.startsWith(`${a}/`));
}

/**
 * Quem acessa o quê:
 * - ADMIN: tudo, inclusive a tela de acessos (usuários e papéis).
 * - FINANCEIRO: agenda, alunos, modalidades (turmas), matrículas, profissionais, entradas, saídas e relatório.
 * - PROFESSOR: só a agenda (chamada e aluno experimental), sem editar horários nem modalidades.
 * - Suporte: ADMIN e FINANCEIRO (os próprios pedidos). O quadro de pedidos é só do ADMIN.
 * - ALUNO: só a área do aluno (/aluno).
 * O professor não tem tela inicial: entra direto na agenda.
 */
export function podeAcessar(papel: Papel, caminho: string): boolean {
  if (papel === "ADMIN") return true;
  if (papel === "ALUNO") return dentroDe(caminho, ["/aluno"]);
  if (caminho === "/") return papel === "FINANCEIRO";
  if (dentroDe(caminho, ["/suporte/quadro"])) return false;
  if (papel === "FINANCEIRO") return dentroDe(caminho, AREAS_FINANCEIRO);
  return dentroDe(caminho, AREAS_PROFESSOR) && !dentroDe(caminho, SO_EQUIPE);
}

/** Primeira tela depois do login (e para onde volta quem abre uma área proibida). */
export function paginaInicial(papel: Papel): string {
  if (papel === "ALUNO") return "/aluno";
  return papel === "PROFESSOR" ? "/agenda" : "/";
}

/** Pode ver e lançar valores (mensalidades, despesas, rateio). */
export function veFinanceiro(papel: Papel): boolean {
  return papel === "ADMIN" || papel === "FINANCEIRO";
}
