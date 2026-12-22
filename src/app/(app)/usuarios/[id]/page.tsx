import { notFound } from "next/navigation";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { GerarLinkSenha } from "@/components/GerarLinkSenha";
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
      <Stack spacing={2}>
      <Cartao>
        <Formulario acao={atualizarUsuario.bind(null, id)}>
          <UsuarioCampos usuario={usuario} profissionais={profissionais} />
        </Formulario>
      </Cartao>
      <Cartao>
        <Typography variant="h6" component="h2" sx={{ mb: 1 }}>Link para nova senha</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Gere um link e envie só a esta pessoa: ela mesma escolhe a nova senha.
        </Typography>
        <GerarLinkSenha usuarioId={usuario.id} nome={usuario.nome} telefone={usuario.telefone} />
      </Cartao>
      </Stack>
    </>
  );
}
