import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { nomePapel } from "@/lib/usuarios";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Situacao } from "@/components/ui";

export default async function UsuariosPage() {
  await exigirAdmin();
  const usuarios = await db.usuario.findMany({ orderBy: [{ ativo: "desc" }, { nome: "asc" }] });
  return (
    <>
      <Cabecalho titulo="Acessos">
        <BotaoLink href="/usuarios/novo" startIcon={<Add />}>Novo acesso</BotaoLink>
      </Cabecalho>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Crie um login para cada professor ou pessoa do financeiro. Eles entram com o e-mail e a senha que você definir.
      </Typography>
      <Tabela
        colunas={[{ titulo: "Nome" }, { titulo: "E-mail", esconderNoCelular: true }, { titulo: "Papel" }, { titulo: "Situação" }]}
        vazio="Nenhum acesso."
        linhas={usuarios.map((u) => [
          <LinkTexto key="n" href={`/usuarios/${u.id}`}>{u.nome}</LinkTexto>,
          u.email,
          nomePapel(u.papel),
          <Situacao key="s" ativo={u.ativo} nao="Bloqueado" />,
        ])}
      />
    </>
  );
}
