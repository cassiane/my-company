import { db } from "@/lib/db";
import { assistenteAutorizado, naoAutorizado } from "@/lib/assistente";
import { infoStatus, lerStatus } from "@/lib/suporte";

/**
 * O assistente move o pedido no quadro. Corpo: { "etapa": "AGUARDANDO_CONFIRMACAO" }
 * Desde 09/12/2026 (decisão da Cassine) o assistente também marca "Em produção"
 * depois de publicar o que passou nos testes.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await assistenteAutorizado(req))) return naoAutorizado();
  const { id } = await params;
  const corpo = (await req.json().catch(() => null)) as { etapa?: unknown } | null;
  const etapa = lerStatus(typeof corpo?.etapa === "string" ? corpo.etapa : "");
  if (!etapa) return Response.json({ erro: "Etapa inválida." }, { status: 400 });
  const pedido = await db.pedido.findUnique({ where: { id }, select: { status: true } });
  if (!pedido) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
  if (pedido.status !== etapa) {
    await db.pedido.update({
      where: { id },
      data: { status: etapa, mensagens: { create: { texto: `Assistente moveu o pedido para "${infoStatus(etapa).nome}".` } } },
    });
  }
  return Response.json({ ok: true, etapa });
}
