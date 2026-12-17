"use client";

import { useActionState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SendOutlined from "@mui/icons-material/SendOutlined";
import type { EstadoEnvio } from "./actions";

export function EnviarRelatorio({
  acao,
  enviados,
}: {
  acao: (estado: EstadoEnvio) => Promise<EstadoEnvio>;
  enviados: { criadoEm: Date }[];
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);
  const ultimo = enviados[0]?.criadoEm;
  return (
    <Stack spacing={0.5} sx={{ alignItems: { xs: "stretch", sm: "flex-end" } }}>
      <form action={enviar}>
        <Button type="submit" variant="contained" startIcon={<SendOutlined />} disabled={enviando} fullWidth>
          {enviando ? "Enviando..." : ultimo ? "Enviar de novo ao professor" : "Enviar ao professor"}
        </Button>
      </form>
      {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
      {estado?.enviado && <Alert severity="success">Enviado. O professor já pode ver em Relatórios.</Alert>}
      {ultimo && !estado?.enviado && (
        <Typography variant="caption" color="text.secondary">
          Já enviado em {new Date(ultimo).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}
          {enviados.length > 1 ? ` (${enviados.length} envios)` : ""}
        </Typography>
      )}
    </Stack>
  );
}
