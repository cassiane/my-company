import NextLink from "next/link";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Add from "@mui/icons-material/Add";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { formatarDiaLocal } from "@/lib/datas";
import { STATUS_PEDIDO, nomeTipo } from "@/lib/suporte";
import { BotaoLink, Cabecalho } from "@/components/ui";

export default async function QuadroPage() {
  await exigirAdmin();
  const pedidos = await db.pedido.findMany({
    orderBy: { atualizadoEm: "desc" },
    include: { autor: { select: { nome: true } } },
  });

  return (
    <>
      <Cabecalho titulo="Quadro de pedidos">
        <BotaoLink href="/suporte" variant="outlined">Lista</BotaoLink>
        <BotaoLink href="/suporte/novo" startIcon={<Add />}>Novo pedido</BotaoLink>
      </Cabecalho>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Abra um pedido para conversar com quem pediu e mudar a etapa. No celular, arraste para o lado para ver as outras colunas.
      </Typography>
      <Box sx={{ display: "flex", gap: 2, overflowX: "auto", pb: 2, alignItems: "flex-start" }}>
        {STATUS_PEDIDO.map((coluna) => {
          const daColuna = pedidos.filter((p) => p.status === coluna.valor);
          return (
            <Paper
              key={coluna.valor}
              variant="outlined"
              sx={{ flex: "0 0 auto", width: { xs: 260, sm: 280 }, p: 1.5, bgcolor: "background.default" }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{coluna.nome}</Typography>
                <Chip size="small" label={daColuna.length} color={coluna.cor} variant="outlined" />
              </Stack>
              <Stack spacing={1}>
                {daColuna.length === 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center", py: 1 }}>Nenhum pedido</Typography>
                )}
                {daColuna.map((p) => (
                  <Card key={p.id} variant="outlined">
                    <CardActionArea component={NextLink} href={`/suporte/${p.id}`}>
                      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                          #{p.numero} {p.titulo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                          {nomeTipo(p.tipo)} · {p.autor.nome} · {formatarDiaLocal(p.criadoEm)}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Stack>
            </Paper>
          );
        })}
      </Box>
    </>
  );
}
