import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { TurmaCampos } from "../TurmaCampos";
import { atualizarTurma, excluirTurma } from "../actions";

export default async function EditarTurmaPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const turma = await db.turma.findUnique({ where: { id }, include: { alunos: true } });
  if (!turma) notFound();
  const doTurma = turma.alunos.map((m) => m.alunoId);
  const [profissionais, alunos] = await Promise.all([
    db.profissional.findMany({
      where: { OR: [{ ativo: true }, { id: turma.profissionalId ?? "" }] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
    db.aluno.findMany({
      where: { OR: [{ ativo: true }, { id: { in: doTurma } }] },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  return (
    <>
      <div className="cabecalho">
        <h1>{turma.nome}</h1>
        {usuario.papel === "ADMIN" && (
          <BotaoExcluir acao={excluirTurma.bind(null, id)} pergunta={`Excluir a turma ${turma.nome}? Os alunos continuam cadastrados.`} />
        )}
      </div>
      <div className="cartao">
        <Formulario acao={atualizarTurma.bind(null, id)}>
          <TurmaCampos turma={turma} profissionais={profissionais} alunos={alunos} alunosDaTurma={doTurma} />
        </Formulario>
      </div>
    </>
  );
}
