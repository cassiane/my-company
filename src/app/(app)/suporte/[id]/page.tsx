import { notFound } from "next/navigation";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { formatarDataHora } from "@/lib/datas";
import { LIMITE_MENSAGEM, nomeTipo, podeVerPedido } from "@/lib/suporte";
import { Cabecalho } from "@/components/ui";
import { StatusChip } from "../StatusChip";
import { enviarMensagem, mudarStatus } from "../actions";
import { Conversa } from "./Conversa";
import { MudarEtapa } from "./MudarEtapa";

export default async function PedidoPage({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const pedido = await db.pedido.findUnique({
    where: { id },
    include: {
      autor: { select: { nome: true } },
      mensagens: { orderBy: { criadoEm: "asc" }, include: { autor: { select: { nome: true } } } },
    },
  });
  if (!pedido || !podeVerPedido(usuario, pedido)) notFound();
  const admin = usuario.papel === "ADMIN";

  return (
    <>
      <Cabecalho titulo={`#${pedido.numero} ${pedido.titulo}`} />
      <Stack spacing={2}>
        <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1, mb: 1.5 }} useFlexGap>
            <Chip size="small" label={nomeTipo(pedido.tipo)} />
            <StatusChip status={pedido.status} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Aberto por {pedido.autor.nome} em {formatarDataHora(pedido.criadoEm)}
          </Typography>
          <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{pedido.descricao}</Typography>
          {admin && (
            <Stack sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
              <MudarEtapa status={pedido.status} acao={mudarStatus.bind(null, pedido.id)} />
            </Stack>
          )}
        </Paper>
        <Conversa
          limite={LIMITE_MENSAGEM}
          enviar={enviarMensagem.bind(null, pedido.id)}
          mensagens={pedido.mensagens.map((m) => ({
            id: m.id,
            texto: m.texto,
            quando: formatarDataHora(m.criadoEm),
            autor: m.doAssistente ? "Assistente" : m.autorId ? (m.autor?.nome ?? "Usuário removido") : null,
            assistente: m.doAssistente,
            minha: m.autorId === usuario.usuarioId,
          }))}
        />
      </Stack>
    </>
  );
}
