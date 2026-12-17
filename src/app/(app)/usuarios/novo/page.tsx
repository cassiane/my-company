import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { UsuarioCampos } from "../UsuarioCampos";
import { criarUsuario } from "../actions";

export default async function NovoUsuarioPage() {
  await exigirAdmin();
  const profissionais = await db.profissional.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } });
  return (
    <>
      <Cabecalho titulo="Novo acesso" />
      <Cartao>
        <Formulario acao={criarUsuario}>
          <UsuarioCampos profissionais={profissionais} />
        </Formulario>
      </Cartao>
    </>
  );
}
