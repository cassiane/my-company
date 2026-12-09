/** Datas são guardadas como dia, sem hora (meia-noite UTC). */

export function textoParaData(texto: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const d = new Date(`${texto}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== texto ? null : d;
}

/** "2026-12" => 1º de dezembro de 2026 */
export function mesParaData(texto: string): Date | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(texto)) return null;
  return new Date(`${texto}-01T00:00:00Z`);
}

export function dataParaCampo(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export function dataParaMes(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export function formatarData(d: Date | null | undefined): string {
  if (!d) return "";
  const [a, m, dia] = d.toISOString().slice(0, 10).split("-");
  return `${dia}/${m}/${a}`;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function formatarMes(d: Date): string {
  return `${MESES[d.getUTCMonth()]}/${d.getUTCFullYear()}`;
}

/** Mês atual no fuso de São Paulo, como "AAAA-MM". */
export function mesAtual(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
}

/** Primeiro dia do mês seguinte, para filtros "menor que". */
export function inicioDoMesSeguinte(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

/** Momento (com hora) no fuso de São Paulo: "08/12/2026 21:40". */
export function formatarDataHora(d: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** Só o dia de um momento, no fuso de São Paulo: "08/12/2026". */
export function formatarDiaLocal(d: Date): string {
  return formatarDataHora(d).slice(0, 10);
}
