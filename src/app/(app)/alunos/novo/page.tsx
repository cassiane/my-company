import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { AlunoCampos } from "../AlunoCampos";
import { criarAluno } from "../actions";

export default async function NovoAlunoPage() {
  const usuario = await exigirUsuario();
  const turmas = await db.turma.findMany({ where: { ativa: true }, orderBy: { nome: "asc" } });
  return (
    <>
      <Cabecalho titulo="Novo aluno" />
      <Cartao>
        <Formulario acao={criarAluno}>
          <AlunoCampos turmas={turmas} mostrarValor={veFinanceiro(usuario.papel)} />
        </Formulario>
      </Cartao>
    </>
  );
}
