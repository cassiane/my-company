import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto, Situacao } from "@/components/ui";

export default async function ProfissionaisPage() {
  await exigirFinanceiro();
  const profissionais = await db.profissional.findMany({
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
    include: { turmas: { where: { ativa: true }, select: { nome: true } } },
  });
  return (
    <>
      <Cabecalho titulo="Profissionais">
        <BotaoLink href="/profissionais/novo" startIcon={<Add />}>Novo profissional</BotaoLink>
      </Cabecalho>
      <Tabela
        colunas={[
          { titulo: "Nome" },
          { titulo: "Função", esconderNoCelular: true },
          { titulo: "Modalidades", esconderNoCelular: true },
          { titulo: "Telefone", esconderNoCelular: true },
          { titulo: "Situação" },
        ]}
        vazio="Nenhum profissional cadastrado."
        linhas={profissionais.map((p) => [
          <LinkTexto key="n" href={`/profissionais/${p.id}`}>{p.nome}</LinkTexto>,
          p.funcao,
          p.turmas.map((t) => t.nome).join(", "),
          p.telefone,
          <Situacao key="s" ativo={p.ativo} />,
        ])}
      />
    </>
  );
}
