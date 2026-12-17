import NextLink from "next/link";
import { notFound } from "next/navigation";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { BotaoExcluir } from "@/components/BotaoExcluir";
import { RelatorioConteudo } from "../../relatorio/RelatorioConteudo";
import { excluirRelatorioEnviado } from "../../relatorio/actions";
import type { DadosRelatorio } from "../../relatorio/dados";

export default async function RelatorioEnviadoPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const equipe = veFinanceiro(usuario.papel);
  const { id } = await params;
  const rel = await db.relatorioEnviado.findUnique({ where: { id }, include: { enviadoPor: { select: { nome: true } } } });
  if (!rel) notFound();
  if (!equipe) {
    const eu = await db.usuario.findUnique({ where: { id: usuario.usuarioId }, select: { profissionalId: true } });
    if (!eu?.profissionalId || eu.profissionalId !== rel.profissionalId) notFound();
  }
  const dados = rel.dados as unknown as DadosRelatorio;
  const enviado = rel.criadoEm.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  return (
    <>
      <Button component={NextLink} href="/relatorios" startIcon={<ArrowBack />} sx={{ mb: 1 }}>
        {equipe ? "Relatórios enviados" : "Relatórios"}
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Enviado em {enviado}{rel.enviadoPor ? ` por ${rel.enviadoPor.nome}` : ""}.
      </Typography>
      <RelatorioConteudo
        dados={dados}
        acoes={equipe ? (
          <BotaoExcluir acao={excluirRelatorioEnviado.bind(null, id)} pergunta={`Excluir o relatório enviado de ${dados.professor} (${dados.periodo})? O professor deixa de vê-lo.`} />
        ) : undefined}
      />
    </>
  );
}
