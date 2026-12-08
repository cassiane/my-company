import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { TurmaCampos } from "../TurmaCampos";
import { criarTurma } from "../actions";

export default async function NovaTurmaPage() {
  await exigirUsuario();
  const [profissionais, alunos] = await Promise.all([
    db.profissional.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.aluno.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  return (
    <>
      <h1>Nova turma</h1>
      <div className="cartao">
        <Formulario acao={criarTurma}>
          <TurmaCampos profissionais={profissionais} alunos={alunos} />
        </Formulario>
      </div>
    </>
  );
}
