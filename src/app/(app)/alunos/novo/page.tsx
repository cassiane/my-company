import { exigirUsuario } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { AlunoCampos } from "../AlunoCampos";
import { criarAluno } from "../actions";

export default async function NovoAlunoPage() {
  await exigirUsuario();
  return (
    <>
      <Cabecalho titulo="Novo aluno" />
      <Cartao>
        <Formulario acao={criarAluno}>
          <AlunoCampos />
        </Formulario>
      </Cartao>
    </>
  );
}
