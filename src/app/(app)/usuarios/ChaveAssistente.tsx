"use client";

import { useActionState, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopy from "@mui/icons-material/ContentCopy";
import SmartToyOutlined from "@mui/icons-material/SmartToyOutlined";
import type { EstadoChave } from "./actions";

export function ChaveAssistente({
  ativa,
  gerar,
  desligar,
}: {
  ativa: { criadaEm: string; criadaPor: string; usadaEm: string | null } | null;
  gerar: () => Promise<EstadoChave>;
  desligar: () => Promise<EstadoChave>;
}) {
  const [estado, acaoGerar, gerando] = useActionState(gerar, undefined);
  const [, acaoDesligar, desligando] = useActionState(desligar, undefined);
  const [copiada, setCopiada] = useState(false);

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, mt: 3 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
        <SmartToyOutlined color="primary" />
        <Typography variant="h2" component="h2">Assistente do Suporte</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        A chave deixa o assistente (IA) ler os pedidos do Suporte e responder no chat. Ela não dá acesso a alunos, turmas nem ao financeiro.
      </Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        {ativa
          ? `Chave ativa, criada por ${ativa.criadaPor} em ${ativa.criadaEm}. ${ativa.usadaEm ? `Último uso: ${ativa.usadaEm}.` : "Ainda não foi usada."}`
          : "Nenhuma chave ativa: o assistente não consegue ler os pedidos."}
      </Typography>

      {estado?.chave && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
            Copie agora: esta chave não aparece de novo. Cole nas configurações do projeto no Claude, não em conversas.
          </Typography>
          <Box
            component="code"
            sx={{ display: "block", p: 1, mb: 1, bgcolor: "background.paper", borderRadius: 1, fontSize: "0.85rem", overflowWrap: "anywhere" }}
          >
            {estado.chave}
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ContentCopy />}
            onClick={() => navigator.clipboard.writeText(estado.chave!).then(() => setCopiada(true))}
          >
            {copiada ? "Copiada!" : "Copiar chave"}
          </Button>
        </Alert>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        <form action={acaoGerar}>
          <Button type="submit" variant="contained" disabled={gerando} sx={{ width: { xs: "100%", sm: "auto" } }}>
            {gerando ? "Gerando..." : ativa ? "Gerar nova chave" : "Gerar chave do assistente"}
          </Button>
        </form>
        {ativa && (
          <form action={acaoDesligar}>
            <Button type="submit" color="error" variant="outlined" disabled={desligando} sx={{ width: { xs: "100%", sm: "auto" } }}>
              Desligar assistente
            </Button>
          </form>
        )}
      </Stack>
      {ativa && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          Gerar uma nova chave desliga a anterior.
        </Typography>
      )}
    </Paper>
  );
}
