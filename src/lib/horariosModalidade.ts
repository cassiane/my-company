/**
 * Dias e hora no cadastro da modalidade (sem banco de dados): os mesmos início e fim
 * para todos os dias marcados, gravados como horários da agenda.
 */
import { lerDia, lerHora } from "./agenda";

export type Frequencia = "SEMANAL" | "QUINZENAL" | "MENSAL";

export function frequenciaDe(h: { quinzenal?: boolean; mensal?: boolean }): Frequencia {
  return h.mensal ? "MENSAL" : h.quinzenal ? "QUINZENAL" : "SEMANAL";
}

export interface HorarioAgenda {
  id: string;
  diaSemana: number;
  horaInicio: string;
  horaFim: string | null;
  quinzenal: boolean;
  mensal: boolean;
  dataInicio: Date | null;
  dataFim: Date | null;
}

export interface DiasEHora {
  dias: number[];
  inicio: string;
  fim: string | null;
  frequencia: Frequencia;
  /** Quinzenal e mensal: a partir de quando contar ("AAAA-MM-DD"). */
  desde: string | null;
}

const paraDia = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;
/** Só importa em quinzenal e mensal. */
const desdeDe = (h: HorarioAgenda) => (frequenciaDe(h) === "SEMANAL" ? null : paraDia(h.dataInicio));

/** Horários que ainda valem (os encerrados ficam guardados como estão). */
export function horariosVigentes<H extends { dataFim: Date | null }>(horarios: H[], hoje: string): H[] {
  return horarios.filter((h) => !h.dataFim || h.dataFim.toISOString().slice(0, 10) >= hoje);
}

/**
 * O cadastro só edita modalidades com a mesma hora e frequência em todos os
 * dias. Horas diferentes ou dois horários no mesmo dia só se editam na agenda.
 */
export function cabeNoCadastro(vigentes: HorarioAgenda[]): boolean {
  const [a] = vigentes;
  return (
    new Set(vigentes.map((h) => h.diaSemana)).size === vigentes.length &&
    vigentes.every((h) => h.horaInicio === a.horaInicio && h.horaFim === a.horaFim && frequenciaDe(h) === frequenciaDe(a) && desdeDe(h) === desdeDe(a))
  );
}

/** Lê e confere os campos. `null` = nenhum dia nem hora. */
export function lerDiasEHora(dias: string[], inicio: string, fim: string, repete = "SEMANAL", desde = ""): { erro: string } | { valor: DiasEHora | null } {
  const escolhidos = [...new Set(dias.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  if (escolhidos.length === 0) return inicio || fim ? { erro: "Escolha os dias da semana ou apague a hora." } : { valor: null };
  const i = lerHora(inicio);
  if (!inicio || !i) return { erro: "Informe a hora de início." };
  const f = fim ? lerHora(fim) : null;
  if (fim && !f) return { erro: "Hora de fim inválida." };
  if (f && f <= i) return { erro: "A hora de fim precisa ser depois do início." };
  const frequencia = (["SEMANAL", "QUINZENAL", "MENSAL"] as const).find((x) => x === repete);
  if (!frequencia) return { erro: "Escolha se a aula é semanal, quinzenal ou mensal." };
  const d = frequencia === "SEMANAL" ? null : lerDia(desde);
  if (frequencia !== "SEMANAL" && !d) return { erro: "Informe a data da primeira aula." };
  return { valor: { dias: escolhidos, inicio: i, fim: f, frequencia, desde: d } };
}

export interface PlanoHorarios {
  criar: number[];
  /** Mantém o mesmo horário (e os alunos ligados a ele), mudando dia ou hora. */
  mudar: { id: string; diaSemana: number }[];
  excluir: string[];
}

/** O que muda na agenda para ela ficar com os dias escolhidos. */
export function planejarHorarios(vigentes: HorarioAgenda[], novo: DiasEHora | null): PlanoHorarios {
  const dias = novo?.dias ?? [];
  const ficam = vigentes.filter((h) => dias.includes(h.diaSemana));
  const saem = vigentes.filter((h) => !dias.includes(h.diaSemana));
  const entram = dias.filter((d) => !vigentes.some((h) => h.diaSemana === d));
  const mudar = ficam
    .filter((h) => h.horaInicio !== novo!.inicio || h.horaFim !== novo!.fim || frequenciaDe(h) !== novo!.frequencia || desdeDe(h) !== novo!.desde)
    .map((h) => ({ id: h.id, diaSemana: h.diaSemana }));
  // Um dia trocado por outro: é a mesma aula em outro dia.
  if (saem.length === 1 && entram.length === 1) {
    return { criar: [], mudar: [...mudar, { id: saem[0].id, diaSemana: entram[0] }], excluir: [] };
  }
  return { criar: entram, mudar, excluir: saem.map((h) => h.id) };
}
