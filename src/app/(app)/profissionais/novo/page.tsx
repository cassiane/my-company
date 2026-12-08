import { exigirFinanceiro } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { ProfissionalCampos } from "../ProfissionalCampos";
import { criarProfissional } from "../actions";

export default async function NovoProfissionalPage() {
  await exigirFinanceiro();
  return (
    <>
      <h1>Novo profissional</h1>
      <div className="cartao">
        <Formulario acao={criarProfissional}>
          <ProfissionalCampos />
        </Formulario>
      </div>
    </>
  );
}
