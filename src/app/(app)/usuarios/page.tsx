import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { nomePapel } from "@/lib/usuarios";
import { formatarDataHora } from "@/lib/datas";
import { ChaveAssistente } from "./ChaveAssistente";
import { desligarChaveAssistente, gerarChaveAssistente } from "./actions";
import { PedidosDeSenha } from "@/components/PedidosDeSenha";
import { pedidosDeSenha } from "@/lib/recuperacao";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Situacao } from "@/components/ui";

export default async function UsuariosPage() {
  await exigirAdmin();
  const [usuarios, chave, pedidos] = await Promise.all([
    db.usuario.findMany({ where: { papel: { not: "ALUNO" } }, orderBy: [{ ativo: "desc" }, { nome: "asc" }] }),
    db.chaveAssistente.findFirst({ orderBy: { criadaEm: "desc" } }),
    pedidosDeSenha({ papel: { not: "ALUNO" } }),
  ]);
  return (
    <>
      <Cabecalho titulo="Acessos">
        <BotaoLink href="/usuarios/novo" startIcon={<Add />}>Novo acesso</BotaoLink>
      </Cabecalho>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Crie um login para cada professor ou pessoa do financeiro. Eles entram com o e-mail e a senha que você definir. Os acessos de alunos ficam em Alunos.
      </Typography>
      <PedidosDeSenha pedidos={pedidos} />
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
      <ChaveAssistente
        gerar={gerarChaveAssistente}
        desligar={desligarChaveAssistente}
        ativa={
          chave
            ? {
                criadaEm: formatarDataHora(chave.criadaEm),
                criadaPor: chave.criadaPor,
                usadaEm: chave.usadaEm ? formatarDataHora(chave.usadaEm) : null,
              }
            : null
        }
      />
    </>
  );
}
