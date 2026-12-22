/** Apresentação das modalidades na tela inicial do aluno (sem banco de dados). */
import { normalizar } from "./areaAluno";
import { frequenciaDe } from "./horariosModalidade";
import { formatarReais } from "./rateio";

const PLURAIS = ["Domingos", "Segundas", "Terças", "Quartas", "Quintas", "Sextas", "Sábados"];

const SUFIXOS = { SEMANAL: "", QUINZENAL: " (quinzenal)", MENSAL: " (mensal)" };

/** Usa a grafia de uma categoria que já existe, para "kangoo" e "Kangoo" não virarem duas. */
export function categoriaExistente(digitada: string, existentes: string[]): string | null {
  const nova = digitada.replace(/\s+/g, " ").trim();
  return existentes.find((c) => normalizar(c) === normalizar(nova)) ?? (nova || null);
}

interface HorarioResumo {
  diaSemana: number;
  horaInicio: string;
  horaFim: string | null;
  quinzenal?: boolean;
  mensal?: boolean;
  dataFim?: Date | null;
}

const juntar = (itens: string[]) => (itens.length > 1 ? `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}` : itens[0]);

/**
 * Uma linha por faixa de hora, com os dias juntos: "Segundas e Quartas, 18:00 às 19:00".
 * Horários encerrados antes de `hoje` ("AAAA-MM-DD") ficam de fora.
 */
export function resumoHorarios(horarios: HorarioResumo[], hoje: string): string[] {
  const faixas = new Map<string, Set<number>>();
  const daSemana = (d: number) => (d + 6) % 7; // segunda = 0
  const vigentes = horarios
    .filter((h) => !h.dataFim || h.dataFim.toISOString().slice(0, 10) >= hoje)
    .sort((a, b) => daSemana(a.diaSemana) - daSemana(b.diaSemana) || a.horaInicio.localeCompare(b.horaInicio));
  for (const h of vigentes) {
    const faixa = `${h.horaInicio}${h.horaFim ? ` às ${h.horaFim}` : ""}${SUFIXOS[frequenciaDe(h)]}`;
    faixas.set(faixa, (faixas.get(faixa) ?? new Set()).add(h.diaSemana));
  }
  return [...faixas].map(([faixa, dias]) => `${juntar([...dias].map((d) => PLURAIS[d]))}, ${faixa}`);
}

/**
 * Horários da agenda. Modalidade antiga que ainda não tem nenhum na agenda mostra o
 * texto livre do cadastro (`diasHorario`, que não é mais editado).
 */
export function horariosDaModalidade(turma: { diasHorario: string | null; horarios: HorarioResumo[] }, hoje: string): string[] {
  if (turma.horarios.length === 0) return turma.diasHorario ? [turma.diasHorario] : [];
  return resumoHorarios(turma.horarios, hoje);
}

/** Quem dá as aulas: os instrutores dos horários vigentes ou, sem eles, o responsável pela modalidade. */
export function professoresDaModalidade(
  turma: { profissional: { nome: string } | null; horarios: { dataFim?: Date | null; instrutores: { nome: string }[] }[] },
  hoje: string,
): string | null {
  const vigentes = turma.horarios.filter((h) => !h.dataFim || h.dataFim.toISOString().slice(0, 10) >= hoje);
  const nomes = new Set(vigentes.flatMap((h) => (h.instrutores.length ? h.instrutores.map((i) => i.nome) : turma.profissional ? [turma.profissional.nome] : [])));
  return nomes.size ? [...nomes].join(" · ") : (turma.profissional?.nome ?? null);
}

/** Valor da aula experimental como o aluno vê. */
export function valorExperimental(centavos: number | null): string {
  if (centavos == null) return "Valor a combinar com a escola";
  return centavos === 0 ? "Gratuita" : formatarReais(centavos);
}

export const FOTO_MAX_BYTES = 3 * 1024 * 1024;
export const FOTO_TIPOS = ["image/jpeg", "image/png", "image/webp"];

export function validarFoto(arquivo: { size: number; type: string }): string | null {
  if (!FOTO_TIPOS.includes(arquivo.type)) return "A foto precisa ser uma imagem JPG, PNG ou WEBP.";
  if (arquivo.size > FOTO_MAX_BYTES) return "A foto pode ter no máximo 3 MB.";
  return null;
}
