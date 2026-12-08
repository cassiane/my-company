import type { FormaPagamento } from "@prisma/client";

export const FORMAS_PAGAMENTO: { valor: FormaPagamento; nome: string }[] = [
  { valor: "PIX", nome: "Pix" },
  { valor: "DINHEIRO", nome: "Dinheiro" },
  { valor: "CARTAO_CREDITO", nome: "Cartão de crédito" },
  { valor: "CARTAO_DEBITO", nome: "Cartão de débito" },
  { valor: "TRANSFERENCIA", nome: "Transferência" },
  { valor: "BOLETO", nome: "Boleto" },
  { valor: "OUTRO", nome: "Outro" },
];

export function nomeFormaPagamento(valor: FormaPagamento): string {
  return FORMAS_PAGAMENTO.find((f) => f.valor === valor)?.nome ?? valor;
}

export function lerFormaPagamento(texto: string): FormaPagamento | null {
  return FORMAS_PAGAMENTO.find((f) => f.valor === texto)?.valor ?? null;
}
