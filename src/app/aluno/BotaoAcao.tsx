"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button, { type ButtonProps } from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import type { EstadoForm } from "@/lib/form";

/** Botão que chama uma ação do servidor, com confirmação opcional e o erro ao lado. */
export function BotaoAcao({
  acao,
  confirmar,
  children,
  ...props
}: {
  acao: () => Promise<EstadoForm>;
  confirmar?: { titulo: string; texto: string; botao: string };
} & Omit<ButtonProps, "onClick">) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  function executar() {
    setErro(null);
    iniciar(async () => {
      const r = await acao();
      setAberto(false);
      if (r?.erro) setErro(r.erro);
      router.refresh();
    });
  }

  return (
    <Box>
      <Button {...props} disabled={enviando || props.disabled} onClick={() => (confirmar ? setAberto(true) : executar())}>
        {enviando ? "Salvando..." : children}
      </Button>
      {erro && <Alert severity="error" sx={{ mt: 1 }}>{erro}</Alert>}
      {confirmar && (
        <Dialog open={aberto} onClose={() => setAberto(false)} fullWidth maxWidth="xs">
          <DialogTitle>{confirmar.titulo}</DialogTitle>
          <DialogContent><DialogContentText>{confirmar.texto}</DialogContentText></DialogContent>
          <DialogActions>
            <Button onClick={() => setAberto(false)}>Voltar</Button>
            <Button variant="contained" onClick={executar} disabled={enviando}>{enviando ? "Salvando..." : confirmar.botao}</Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
