/** Resultado das ações de formulário: mensagem de erro para mostrar na tela. */
export type EstadoForm = { erro?: string } | undefined;

export function texto(form: FormData, campo: string): string {
  return String(form.get(campo) ?? "").trim();
}

export function textoOuNulo(form: FormData, campo: string): string | null {
  return texto(form, campo) || null;
}

export function marcado(form: FormData, campo: string): boolean {
  return form.get(campo) === "on";
}
