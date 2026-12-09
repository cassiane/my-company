import { db } from "@/lib/db";
import { naoAutorizado, portaoVercelNoTeste } from "@/lib/assistente";
import { LIMITE_MENSAGEM, infoStatus, lerStatus } from "@/lib/suporte";

export const dynamic = "force-dynamic";

/**
 * Versão por link (GET) das ações do assistente, para a ferramenta da Vercel
 * que só abre links. Funciona SOMENTE no staging, atrás do login da Vercel.
 *   ?tipo=responder&id=<pedido>&texto=<mensagem>
 *   ?tipo=etapa&id=<pedido>&etapa=<ETAPA>   (nunca EM_PRODUCAO)
 */
export async function GET(req: Request) {
  if (!portaoVercelNoTeste()) return naoAutorizado();
  const q = new URL(req.url).searchParams;
  const id = q.get("id") ?? "";
  const pedido = await db.pedido.findUnique({ where: { id }, select: { status: true } });
  if (!pedido) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });

  if (q.get("tipo") === "responder") {
    const texto = (q.get("texto") ?? "").trim();
    if (!texto || texto.length > LIMITE_MENSAGEM) return Response.json({ erro: "Texto vazio ou longo demais." }, { status: 400 });
    // Evita duplicar se o mesmo link for aberto duas vezes.
    const ultima = await db.mensagemPedido.findFirst({ where: { pedidoId: id }, orderBy: { criadoEm: "desc" } });
    if (ultima?.doAssistente && ultima.texto === texto) return Response.json({ ok: true, repetida: true });
    await db.mensagemPedido.create({ data: { pedidoId: id, texto, doAssistente: true } });
    await db.pedido.update({ where: { id }, data: { atualizadoEm: new Date() } });
    return Response.json({ ok: true });
  }

  if (q.get("tipo") === "etapa") {
    const etapa = lerStatus(q.get("etapa") ?? "");
    if (!etapa) return Response.json({ erro: "Etapa inválida." }, { status: 400 });
    if (etapa === "EM_PRODUCAO") return Response.json({ erro: "Só a administração marca Em produção." }, { status: 403 });
    if (pedido.status !== etapa) {
      await db.pedido.update({
        where: { id },
        data: { status: etapa, mensagens: { create: { texto: `Assistente moveu o pedido para "${infoStatus(etapa).nome}".` } } },
      });
    }
    return Response.json({ ok: true, etapa });
  }

  return Response.json({ erro: "Use tipo=responder ou tipo=etapa." }, { status: 400 });
}
