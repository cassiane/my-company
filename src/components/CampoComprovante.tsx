"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AttachFile from "@mui/icons-material/AttachFile";
import { COMPROVANTE_MAX_BYTES } from "@/lib/matriculas";
import { reduzirFoto, trocarArquivo } from "./reduzirFoto";

export function CampoComprovante() {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preparando, setPreparando] = useState(false);
  const grande = arquivo != null && arquivo.size > COMPROVANTE_MAX_BYTES;

  async function escolher(campo: HTMLInputElement) {
    const original = campo.files?.[0] ?? null;
    if (!original) return setArquivo(null);
    setPreparando(true);
    const pronto = await reduzirFoto(original, { ladoMaximo: 2000, acimaDe: COMPROVANTE_MAX_BYTES / 2 });
    if (pronto !== original) trocarArquivo(campo, pronto);
    setArquivo(pronto);
    setPreparando(false);
  }

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
      <Button component="label" variant="outlined" startIcon={<AttachFile />} disabled={preparando}>
        {arquivo ? "Trocar arquivo" : "Anexar comprovante"}
        <input hidden type="file" name="comprovante" accept="application/pdf,image/*" onChange={(e) => escolher(e.target)} />
      </Button>
      <Typography variant="body2" color={grande ? "error" : "text.secondary"} sx={{ overflowWrap: "anywhere" }}>
        {preparando ? "Preparando a foto..." : arquivo ? (grande ? `${arquivo.name}: maior que 3 MB` : arquivo.name) : "PDF ou foto, até 3 MB"}
      </Typography>
    </Stack>
  );
}
