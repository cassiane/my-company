import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import ViewKanbanOutlined from "@mui/icons-material/ViewKanbanOutlined";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { formatarDiaLocal } from "@/lib/datas";
import { nomeTipo } from "@/lib/suporte";
import { Tabela } from "@/components/Tabela";
import { BotaoLink, Cabecalho, LinkTexto } from "@/components/ui";
import { StatusChip } from "./StatusChip";
import { SeloBeta } from "@/components/SeloBeta";

export default async function SuportePage() {
  const usuario = await exigirUsuario();
  const admin = usuario.papel === "ADMIN";
  const pedidos = await db.pedido.findMany({
    where: admin ? {} : { autorId: usuario.usuarioId },
    orderBy: { atualizadoEm: "desc" },
    include: { autor: { select: { nome: true } } },
  });

  return (
    <>
      <Cabecalho titulo={<Stack component="span" direction="row" spacing={1} sx={{ alignItems: "center" }}><span>Suporte</span><SeloBeta novidade="suporte" /></Stack>}>
        {admin && (
          <BotaoLink href="/suporte/quadro" variant="outlined" startIcon={<ViewKanbanOutlined />}>Quadro</BotaoLink>
        )}
        <BotaoLink href="/suporte/novo" startIcon={<Add />}>Novo pedido</BotaoLink>
      </Cabecalho>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Encontrou algo que não funciona ou tem uma ideia para o sistema? Abra um pedido e acompanhe a conversa por aqui.
      </Typography>
      <Tabela
        colunas={[
          { titulo: "Pedido" },
          { titulo: "Tipo", esconderNoCelular: true },
          ...(admin ? [{ titulo: "Aberto por", esconderNoCelular: true }] : []),
          { titulo: "Aberto em", esconderNoCelular: true },
          { titulo: "Etapa" },
        ]}
        vazio="Nenhum pedido aberto ainda."
        linhas={pedidos.map((p) => [
          <Stack key="t" spacing={0.25}>
            <LinkTexto href={`/suporte/${p.id}`}>#{p.numero} {p.titulo}</LinkTexto>
          </Stack>,
          nomeTipo(p.tipo),
          ...(admin ? [p.autor.nome] : []),
          formatarDiaLocal(p.criadoEm),
          <StatusChip key="s" status={p.status} />,
        ])}
      />
    </>
  );
}
