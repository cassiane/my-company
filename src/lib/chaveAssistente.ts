/** Partes puras da chave do assistente (sem banco), para poder testar. */

export const PREFIXO_CHAVE = "pap_";

/** Texto aleatório impossível de adivinhar (32 bytes), seguro para links. */
export function novoSegredo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return b64;
}

export function novaChave(): string {
  return PREFIXO_CHAVE + novoSegredo();
}

export async function resumoChave(chave: string): Promise<string> {
  const dados = new TextEncoder().encode(chave);
  const hash = await crypto.subtle.digest("SHA-256", dados);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Lê "Authorization: Bearer pap_..." e devolve a chave, ou null. */
export function lerChaveDoCabecalho(cabecalho: string | null): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(cabecalho?.trim() ?? "");
  if (!m || !m[1].startsWith(PREFIXO_CHAVE) || m[1].length < 30) return null;
  return m[1];
}

/** Também aceita o cabeçalho "X-Assistente-Chave: pap_..." (mais fácil de configurar). */
export function lerChaveSimples(valor: string | null): string | null {
  const v = valor?.trim() ?? "";
  return v.startsWith(PREFIXO_CHAVE) && v.length >= 30 && !/\s/.test(v) ? v : null;
}
