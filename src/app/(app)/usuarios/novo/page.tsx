import { exigirAdmin } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { UsuarioCampos } from "../UsuarioCampos";
import { criarUsuario } from "../actions";

export default async function NovoUsuarioPage() {
  await exigirAdmin();
  return (
    <>
      <h1>Novo acesso</h1>
      <div className="cartao">
        <Formulario acao={criarUsuario}>
          <UsuarioCampos />
        </Formulario>
      </div>
    </>
  );
}
