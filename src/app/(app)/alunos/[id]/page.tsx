import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { Formulario } from "@/components/Formulario";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { Cabecalho, Cartao } from "@/components/ui";
import { AlunoCampos } from "../AlunoCampos";
import { atualizarAluno, excluirAluno } from "../actions";

export default async function EditarAlunoPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const aluno = await db.aluno.findUnique({ where: { id }, include: { turmas: true } });
  if (!aluno) notFound();
  const turmas = await db.turma.findMany({
    where: { OR: [{ ativa: true }, { id: { in: aluno.turmas.map((m) => m.turmaId) } }] },
    orderBy: { nome: "asc" },
  });

  return (
    <>
      <Cabecalho titulo={aluno.nome}>
        {usuario.papel === "ADMIN" && (
          <BotaoExcluir acao={excluirAluno.bind(null, id)} pergunta={`Excluir ${aluno.nome}?`} />
        )}
      </Cabecalho>
      <Cartao>
        <Formulario acao={atualizarAluno.bind(null, id)}>
          <AlunoCampos
            aluno={aluno}
            turmas={turmas}
            turmasDoAluno={aluno.turmas.map((m) => m.turmaId)}
            mostrarValor={veFinanceiro(usuario.papel)}
          />
        </Formulario>
      </Cartao>
    </>
  );
}
