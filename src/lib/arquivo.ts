/** Abre um arquivo guardado no banco numa aba do navegador. */
export function respostaArquivo(arquivo: Uint8Array, tipo: string | null, nome: string | null): Response {
  return new Response(new Uint8Array(arquivo), {
    headers: {
      "Content-Type": tipo ?? "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(nome ?? "comprovante")}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
