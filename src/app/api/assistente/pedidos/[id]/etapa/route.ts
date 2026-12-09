import { db } from "@/lib/db";
import { assistenteAutorizado, naoAutorizado } from "@/lib/assistente";
import { infoStatus, lerStatus } from "@/lib/suporte";

/**
 * O assistente move o pedido no quadro. Corpo: { "etapa": "AGUARDANDO_CONFIRMACAO" }
 * "Em produção" fica só com a administração, que aprova a publicação.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await assistenteAutorizado(req))) return naoAutorizado();
  const { id } = await params;
  const corpo = (await req.json().catch(() => null)) as { etapa?: unknown } | null;
  const etapa = lerStatus(typeof corpo?.etapa === "string" ? corpo.etapa : "");
  if (!etapa) return Response.json({ erro: "Etapa inválida." }, { status: 400 });
  if (etapa === "EM_PRODUCAO") {
    return Response.json({ erro: "Só a administração marca um pedido como Em produção." }, { status: 403 });
  }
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
