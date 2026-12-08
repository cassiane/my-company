import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { UsuarioCampos } from "../UsuarioCampos";
import { atualizarUsuario } from "../actions";

export default async function EditarUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const { id } = await params;
  const usuario = await db.usuario.findUnique({ where: { id } });
  if (!usuario) notFound();
  return (
    <>
      <h1>{usuario.nome}</h1>
      <div className="cartao">
        <Formulario acao={atualizarUsuario.bind(null, id)}>
          <UsuarioCampos usuario={usuario} />
        </Formulario>
      </div>
    </>
  );
}
