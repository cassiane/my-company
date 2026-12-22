"use client";

import { useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopy from "@mui/icons-material/ContentCopy";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { gerarLinkSenha } from "@/app/(app)/usuarios/linkSenha";

/** Gera o link de nova senha e ajuda a enviar (copiar ou WhatsApp). O link aparece uma única vez. */
export function GerarLinkSenha({ usuarioId, nome, telefone }: { usuarioId: string; nome: string; telefone: string | null }) {
  const [link, setLink] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [gerando, iniciar] = useTransition();

  function gerar() {
    setErro(null);
    setCopiado(false);
    iniciar(async () => {
      const r = await gerarLinkSenha(usuarioId);
      if (r.token) setLink(`${window.location.origin}/nova-senha#${r.token}`);
      else setErro(r.erro ?? "Não foi possível gerar o link.");
    });
  }

  if (!link) {
    return (
      <Box>
        <Button variant="contained" onClick={gerar} disabled={gerando}>{gerando ? "Gerando..." : "Gerar link"}</Button>
        {erro && <Alert severity="error" sx={{ mt: 1 }}>{erro}</Alert>}
      </Box>
    );
  }
  const digitos = (telefone ?? "").replace(/\D/g, "");
  // Número com DDD ganha o 55; sem telefone, o WhatsApp pergunta para quem enviar.
  const numero = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos.length > 11 ? digitos : "";
  const mensagem = `Olá, ${nome.split(" ")[0]}! Para criar sua nova senha no app da Passo a Passo, abra este link (vale por 24 horas): ${link}`;
  return (
    <Alert severity="success" sx={{ "& .MuiAlert-message": { minWidth: 0 } }}>
      <Typography variant="body2" sx={{ mb: 1 }}>Link pronto. Vale por 24 horas e só pode ser usado uma vez.</Typography>
      <Box component="code" sx={{ display: "block", p: 1, mb: 1, bgcolor: "background.paper", borderRadius: 1, fontSize: "0.8rem", overflowWrap: "anywhere" }}>{link}</Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button size="small" variant="outlined" startIcon={<ContentCopy />} onClick={() => navigator.clipboard.writeText(link).then(() => setCopiado(true))}>
          {copiado ? "Copiado!" : "Copiar"}
        </Button>
        <Button size="small" variant="outlined" startIcon={<WhatsApp />} component="a" href={`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </Button>
      </Stack>
    </Alert>
  );
}
