import { exigirAdmin } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { UsuarioCampos } from "../UsuarioCampos";
import { criarUsuario } from "../actions";

export default async function NovoUsuarioPage() {
  await exigirAdmin();
  return (
    <>
      <Cabecalho titulo="Novo acesso" />
      <Cartao>
        <Formulario acao={criarUsuario}>
          <UsuarioCampos />
        </Formulario>
      </Cartao>
    </>
  );
}
