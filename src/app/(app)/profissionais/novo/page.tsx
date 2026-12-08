import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { ProfissionalCampos } from "../ProfissionalCampos";
import { criarProfissional } from "../actions";

export default async function NovoProfissionalPage() {
  await exigirFinanceiro();
  return (
    <>
      <Cabecalho titulo="Novo profissional" />
      <Cartao>
        <Formulario acao={criarProfissional}>
          <ProfissionalCampos />
        </Formulario>
      </Cartao>
    </>
  );
}
