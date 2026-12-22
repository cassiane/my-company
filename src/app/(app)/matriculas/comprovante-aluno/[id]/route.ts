import { respostaArquivo } from "@/lib/arquivo";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";

/** A equipe abre um comprovante enviado pelo aluno. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigirFinanceiro();
  const { id } = await params;
  const c = await db.comprovanteAluno.findUnique({ where: { id } });
  if (!c) return new Response("Comprovante não encontrado.", { status: 404 });
  return respostaArquivo(c.arquivo, c.arquivoTipo, c.arquivoNome);
}
