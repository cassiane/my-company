/**
 * Novidades com selo "Beta". Cada funcionalidade nova entra aqui ao ser
 * publicada (staging e produção) e mostra o selo por DIAS_BETA dias.
 */
export const DIAS_BETA = 30;

export const NOVIDADES = {
  suporte: { titulo: "Suporte (pedidos e chat)", desde: "2026-12-09" },
  agenda: { titulo: "Agenda das modalidades e chamada", desde: "2026-12-17" },
  matriculas: { titulo: "Matrículas e renovação mensal", desde: "2026-12-17" },
  relatorios: { titulo: "Relatórios enviados aos professores", desde: "2026-12-17" },
  areaAluno: { titulo: "Área do aluno: check-in, remarcação e comprovantes", desde: "2026-12-22" },
  inicioAluno: { titulo: "Tela inicial do aluno com as modalidades", desde: "2026-12-22" },
  inicioProfessor: { titulo: "Página inicial do professor e aula particular", desde: "2026-12-22" },
} as const satisfies Record<string, { titulo: string; desde: string }>;

export type Novidade = keyof typeof NOVIDADES;

/** true enquanto a novidade estiver dentro do período Beta. */
export function emBeta(id: Novidade, hoje: Date = new Date()): boolean {
  const desde = new Date(`${NOVIDADES[id].desde}T00:00:00-03:00`).getTime();
  return hoje.getTime() < desde + DIAS_BETA * 24 * 60 * 60 * 1000;
}
