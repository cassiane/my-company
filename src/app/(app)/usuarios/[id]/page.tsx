import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { Formulario } from "@/components/Formulario";
import { Cabecalho, Cartao } from "@/components/ui";
import { UsuarioCampos } from "../UsuarioCampos";
import { atualizarUsuario } from "../actions";

export default async function EditarUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const profissionaisTodos = await db.profissional.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true, ativo: true } });
  const { id } = await params;
  const usuario = await db.usuario.findUnique({ where: { id } });
  if (!usuario || usuario.papel === "ALUNO") notFound();
  const profissionais = profissionaisTodos.filter((p) => p.ativo || p.id === usuario.profissionalId);
  return (
    <>
      <Cabecalho titulo={usuario.nome} />
      <Cartao>
        <Formulario acao={atualizarUsuario.bind(null, id)}>
          <UsuarioCampos usuario={usuario} profissionais={profissionais} />
        </Formulario>
      </Cartao>
    </>
  );
}
