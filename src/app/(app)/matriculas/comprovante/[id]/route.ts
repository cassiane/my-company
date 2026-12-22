import { respostaArquivo } from "@/lib/arquivo";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";

/** Abre o comprovante de pagamento de uma renovação. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const r = await db.renovacao.findUnique({ where: { id }, select: { comprovante: true, comprovanteNome: true, comprovanteTipo: true } });
  if (!r?.comprovante) return new Response("Comprovante não encontrado.", { status: 404 });
  return respostaArquivo(r.comprovante, r.comprovanteTipo, r.comprovanteNome);
}
