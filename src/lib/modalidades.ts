/** Apresentação das modalidades na tela inicial do aluno (sem banco de dados). */
const PLURAIS = ["Domingos", "Segundas", "Terças", "Quartas", "Quintas", "Sextas", "Sábados"];

interface HorarioResumo {
  diaSemana: number;
  horaInicio: string;
  horaFim: string | null;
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
    const faixa = h.horaFim ? `${h.horaInicio} às ${h.horaFim}` : h.horaInicio;
    faixas.set(faixa, (faixas.get(faixa) ?? new Set()).add(h.diaSemana));
  }
  return [...faixas].map(([faixa, dias]) => `${juntar([...dias].map((d) => PLURAIS[d]))}, ${faixa}`);
}

export const FOTO_MAX_BYTES = 3 * 1024 * 1024;
export const FOTO_TIPOS = ["image/jpeg", "image/png", "image/webp"];

export function validarFoto(arquivo: { size: number; type: string }): string | null {
  if (!FOTO_TIPOS.includes(arquivo.type)) return "A foto precisa ser uma imagem JPG, PNG ou WEBP.";
  if (arquivo.size > FOTO_MAX_BYTES) return "A foto pode ter no máximo 3 MB.";
  return null;
}
