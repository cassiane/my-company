import "server-only";
import { db } from "./db";

/** Endereço da foto; muda quando a foto é trocada, para o navegador poder guardá-la. */
export function enderecoFoto(base: string, foto: { atualizadoEm: Date } | null): string | null {
  return foto && `${base}?v=${foto.atualizadoEm.getTime()}`;
}

export async function respostaFotoTurma(turmaId: string, soAtiva: boolean): Promise<Response> {
  const foto = await db.fotoTurma.findFirst({ where: { turmaId, ...(soAtiva && { turma: { ativa: true } }) } });
  if (!foto) return new Response("Foto não encontrada.", { status: 404 });
  return new Response(new Uint8Array(foto.arquivo), {
    headers: { "Content-Type": foto.tipo, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
