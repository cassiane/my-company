"use client";

import { useActionState, useEffect, useRef } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Send from "@mui/icons-material/Send";
import SmartToyOutlined from "@mui/icons-material/SmartToyOutlined";
import type { EstadoMensagem } from "../actions";

export type MensagemTela = {
  id: string;
  texto: string;
  quando: string;
  autor: string | null;
  minha: boolean;
  assistente: boolean;
};

export function Conversa({
  mensagens,
  enviar,
  limite,
}: {
  mensagens: MensagemTela[];
  enviar: (estado: EstadoMensagem, form: FormData) => Promise<EstadoMensagem>;
  limite: number;
}) {
  const [estado, acao, enviando] = useActionState(enviar, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const fimRef = useRef<HTMLDivElement>(null);

  // Limpa o campo depois que a mensagem foi enviada.
  useEffect(() => {
    if (estado?.enviadas) formRef.current?.reset();
  }, [estado?.enviadas]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "nearest" });
  }, [mensagens.length]);

  return (
    <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
      <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>Conversa</Typography>
      <Stack spacing={1.5} sx={{ maxHeight: 480, overflowY: "auto", pr: 0.5, mb: 2 }}>
        {mensagens.map((m) =>
          m.autor === null ? (
            <Box key={m.id} sx={{ textAlign: "center", px: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {m.texto} · {m.quando}
              </Typography>
            </Box>
          ) : (
            <Box key={m.id} sx={{ display: "flex", justifyContent: m.minha ? "flex-end" : "flex-start" }}>
              <Box
                sx={{
                  maxWidth: { xs: "90%", sm: "75%" },
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  bgcolor: m.minha ? "primary.main" : m.assistente ? "#f1e6f7" : "grey.100",
                  color: m.minha ? "primary.contrastText" : "text.primary",
                }}
              >
                {!m.minha && (
                  <Typography variant="caption" sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 0.5 }}>
                    {m.assistente && <SmartToyOutlined sx={{ fontSize: 16 }} />}
                    {m.autor}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.texto}</Typography>
                <Typography variant="caption" sx={{ display: "block", textAlign: "right", opacity: 0.75, mt: 0.5 }}>{m.quando}</Typography>
              </Box>
            </Box>
          ),
        )}
        <div ref={fimRef} />
      </Stack>
      <form ref={formRef} action={acao}>
        <Stack spacing={1.5}>
          {estado?.erro && <Alert severity="error">{estado.erro}</Alert>}
          <TextField
            id="texto"
            name="texto"
            label="Sua mensagem"
            multiline
            minRows={2}
            required
            slotProps={{ htmlInput: { maxLength: limite } }}
          />
          <Box>
            <Button type="submit" variant="contained" startIcon={<Send />} disabled={enviando} sx={{ width: { xs: "100%", sm: "auto" } }}>
              {enviando ? "Enviando..." : "Enviar"}
            </Button>
          </Box>
        </Stack>
      </form>
    </Paper>
  );
}
