"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import { validarFoto } from "@/lib/modalidades";
import { reduzirFoto, trocarArquivo } from "./reduzirFoto";

/** Foto de apresentação, com prévia. Envia "foto" (arquivo) e "removerFoto" (tirar a atual). */
export function CampoFoto({ atual }: { atual: string | null }) {
  const campo = useRef<HTMLInputElement>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [removida, setRemovida] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa); }, [previa]);

  // O formulário é limpo depois de cada envio (até com erro): a prévia acompanha.
  useEffect(() => {
    const form = campo.current?.form;
    const limpar = () => { setPrevia(null); setRemovida(false); };
    form?.addEventListener("reset", limpar);
    return () => form?.removeEventListener("reset", limpar);
  }, []);

  async function escolher(input: HTMLInputElement) {
    const original = input.files?.[0];
    if (!original) return setPrevia(null);
    setErro(null);
    setPreparando(true);
    const pronta = await reduzirFoto(original, { ladoMaximo: 1200, acimaDe: 300 * 1024 });
    setPreparando(false);
    const problema = validarFoto(pronta);
    if (problema) {
      input.value = "";
      setPrevia(null);
      return setErro(problema);
    }
    if (pronta !== original) trocarArquivo(input, pronta);
    setPrevia(URL.createObjectURL(pronta));
    setRemovida(false);
  }

  function tirar() {
    if (campo.current) campo.current.value = "";
    setPrevia(null);
    setErro(null);
    setRemovida(!!atual);
  }

  const imagem = previa ?? (removida ? null : atual);
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
      <Box sx={{ width: 160, aspectRatio: "1", flexShrink: 0, borderRadius: 2, overflow: "hidden", border: 1, borderColor: "divider", bgcolor: "action.hover", display: "grid", placeItems: "center" }}>
        {imagem ? (
          <Box component="img" src={imagem} alt="Foto de apresentação" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <Typography variant="body2" color="text.secondary">Sem foto</Typography>
        )}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>Foto de apresentação</Typography>
        <Typography variant="body2" color={erro ? "error" : "text.secondary"} sx={{ mb: 1 }}>
          {erro ?? (preparando ? "Preparando a foto..." : "Aparece na tela inicial do aluno. Fotos quadradas ficam melhores.")}
        </Typography>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          <Button component="label" variant="outlined" startIcon={<AddPhotoAlternateOutlined />} disabled={preparando}>
            {imagem ? "Trocar foto" : "Escolher foto"}
            <input ref={campo} hidden type="file" name="foto" accept="image/jpeg,image/png,image/webp" onChange={(e) => escolher(e.target)} />
          </Button>
          {imagem && <Button color="error" startIcon={<DeleteOutlined />} onClick={tirar} disabled={preparando}>Tirar foto</Button>}
        </Stack>
      </Box>
      {removida && <input type="hidden" name="removerFoto" value="on" />}
    </Stack>
  );
}
