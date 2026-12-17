import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";

/** Abre o comprovante de pagamento de uma renovação. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const r = await db.renovacao.findUnique({ where: { id }, select: { comprovante: true, comprovanteNome: true, comprovanteTipo: true } });
  if (!r?.comprovante) return new Response("Comprovante não encontrado.", { status: 404 });
  const nome = encodeURIComponent(r.comprovanteNome ?? "comprovante");
  return new Response(new Uint8Array(r.comprovante), {
    headers: {
      "Content-Type": r.comprovanteTipo ?? "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${nome}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
