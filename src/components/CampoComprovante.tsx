"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AttachFile from "@mui/icons-material/AttachFile";
import { COMPROVANTE_MAX_BYTES } from "@/lib/matriculas";

const LADO_MAXIMO = 2000;

/** Fotos de celular passam fácil de 3 MB: reduz para caber. Se não der, devolve a original. */
async function reduzirFoto(foto: File): Promise<File> {
  if (!foto.type.startsWith("image/") || foto.size <= COMPROVANTE_MAX_BYTES / 2) return foto;
  try {
    const img = await createImageBitmap(foto);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.width, img.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(img.width * escala);
    tela.height = Math.round(img.height * escala);
    tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
    const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || blob.size >= foto.size) return foto;
    return new File([blob], foto.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return foto;
  }
}

export function CampoComprovante() {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preparando, setPreparando] = useState(false);
  const grande = arquivo != null && arquivo.size > COMPROVANTE_MAX_BYTES;

  async function escolher(campo: HTMLInputElement) {
    const original = campo.files?.[0] ?? null;
    if (!original) return setArquivo(null);
    setPreparando(true);
    const pronto = await reduzirFoto(original);
    if (pronto !== original) {
      const dt = new DataTransfer();
      dt.items.add(pronto);
      campo.files = dt.files;
    }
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
