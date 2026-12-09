import "server-only";
import { db } from "./db";
import { lerChaveDoCabecalho, lerChaveSimples, resumoChave } from "./chaveAssistente";

/** Confere a chave enviada pelo assistente. Devolve true se for a chave ativa. */
export async function assistenteAutorizado(req: Request): Promise<boolean> {
  const chave =
    lerChaveSimples(req.headers.get("x-assistente-chave")) ?? lerChaveDoCabecalho(req.headers.get("authorization"));
  if (!chave) return false;
  const hash = await resumoChave(chave);
  const registro = await db.chaveAssistente.findUnique({ where: { hash } });
  if (!registro) return false;
  await db.chaveAssistente.update({ where: { id: registro.id }, data: { usadaEm: new Date() } });
  return true;
}

export function naoAutorizado() {
  return Response.json({ erro: "Chave do assistente inválida ou ausente." }, { status: 401 });
}
