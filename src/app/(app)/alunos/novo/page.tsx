import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { AlunoCampos } from "../AlunoCampos";
import { criarAluno } from "../actions";

export default async function NovoAlunoPage() {
  await exigirUsuario();
  const turmas = await db.turma.findMany({ where: { ativa: true }, orderBy: { nome: "asc" } });
  return (
    <>
      <Cabecalho titulo="Novo aluno" />
      <Cartao>
        <Formulario acao={criarAluno}>
          <AlunoCampos turmas={turmas} />
        </Formulario>
      </Cartao>
    </>
  );
}
