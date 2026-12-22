import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { Tabela } from "@/components/Tabela";
import { Cabecalho, LinkTexto } from "@/components/ui";
import { SeloBeta } from "@/components/SeloBeta";

function quando(d: Date) {
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

/** Professor: relatórios enviados a ele. Administração/financeiro: todos os enviados. */
export default async function RelatoriosEnviadosPage() {
  const usuario = await exigirUsuario();
  const equipe = veFinanceiro(usuario.papel);
  const eu = await db.usuario.findUnique({ where: { id: usuario.usuarioId }, select: { profissionalId: true } });
  const titulo = (
    <Stack direction="row" spacing={1} component="span" sx={{ alignItems: "center" }}>
      <span>{equipe ? "Relatórios enviados" : "Relatórios"}</span>
      <SeloBeta novidade="relatorios" />
    </Stack>
  );

  if (!equipe && !eu?.profissionalId) {
    return (
      <>
        <Cabecalho titulo={titulo} />
        <Alert severity="info">
          Seu acesso ainda não está ligado ao seu cadastro de professor. Peça à administração para fazer essa ligação em Acessos.
        </Alert>
      </>
    );
  }

  const relatorios = await db.relatorioEnviado.findMany({
    where: equipe ? {} : { profissionalId: eu!.profissionalId! },
    orderBy: [{ mesInicio: "desc" }, { criadoEm: "desc" }],
    select: { id: true, periodo: true, criadoEm: true, profissional: { select: { nome: true } } },
  });

  return (
    <>
      <Cabecalho titulo={titulo} />
      {equipe && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Para enviar, gere em Relatório o relatório de um professor e use o botão Enviar ao professor.
        </Alert>
      )}
      <Tabela
        colunas={[
          { titulo: "Período" },
          ...(equipe ? [{ titulo: "Professor" }] : []),
          { titulo: "Enviado em", esconderNoCelular: true },
        ]}
        vazio={equipe ? "Nenhum relatório enviado ainda." : "Nenhum relatório enviado para você ainda."}
        linhas={relatorios.map((r) => [
          <LinkTexto key="p" href={`/relatorios/${r.id}`}>{r.periodo}</LinkTexto>,
          ...(equipe ? [r.profissional.nome] : []),
          quando(r.criadoEm),
        ])}
      />
    </>
  );
}
