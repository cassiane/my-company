import { respostaArquivo } from "@/lib/arquivo";
import { db } from "@/lib/db";
import { exigirAluno } from "@/lib/sessao";

/** O aluno abre só os comprovantes que ele mesmo enviou. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { alunos } = await exigirAluno();
  const { id } = await params;
  const c = await db.comprovanteAluno.findFirst({ where: { id, alunoId: { in: alunos.map((a) => a.id) } } });
  if (!c) return new Response("Comprovante não encontrado.", { status: 404 });
  return respostaArquivo(c.arquivo, c.arquivoTipo, c.arquivoNome);
}
