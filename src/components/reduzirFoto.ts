/**
 * Fotos de celular passam fácil de 3 MB: reduz (em JPG) as maiores que `acimaDe` bytes.
 * Se não der, devolve a original.
 */
export async function reduzirFoto(foto: File, { ladoMaximo, acimaDe }: { ladoMaximo: number; acimaDe: number }): Promise<File> {
  if (!foto.type.startsWith("image/") || foto.size <= acimaDe) return foto;
  try {
    const img = await createImageBitmap(foto);
    const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(img.width * escala);
    tela.height = Math.round(img.height * escala);
    const c = tela.getContext("2d")!;
    // JPG não tem transparência: sem o fundo, ela viraria preto.
    c.fillStyle = "#fff";
    c.fillRect(0, 0, tela.width, tela.height);
    c.drawImage(img, 0, 0, tela.width, tela.height);
    const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || blob.size >= foto.size) return foto;
    return new File([blob], foto.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return foto;
  }
}

/** Troca o arquivo escolhido no campo do formulário. */
export function trocarArquivo(campo: HTMLInputElement, arquivo: File) {
  const dt = new DataTransfer();
  dt.items.add(arquivo);
  campo.files = dt.files;
}
