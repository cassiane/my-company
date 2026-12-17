import { exigirUsuario } from "@/lib/sessao";
import { hojeSP, lerDia } from "@/lib/agenda";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { CompromissoCampos } from "../CompromissoCampos";
import { criarCompromisso } from "../actions";

export default async function NovoCompromissoPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  await exigirUsuario();
  const { dia } = await searchParams;
  return (
    <>
      <Cabecalho titulo="Novo compromisso" />
      <Cartao>
        <Formulario acao={criarCompromisso}>
          <CompromissoCampos dia={lerDia(dia) ?? hojeSP()} />
        </Formulario>
      </Cartao>
    </>
  );
}
