import type { StatusPedido, TipoPedido } from "@prisma/client";

/** Colunas do quadro, na ordem em que o pedido anda. */
export const STATUS_PEDIDO: { valor: StatusPedido; nome: string; cor: "default" | "info" | "warning" | "primary" | "secondary" | "success" | "error" }[] = [
  { valor: "NOVO", nome: "Novo", cor: "info" },
  { valor: "AGUARDANDO_CONFIRMACAO", nome: "Aguardando confirmação", cor: "warning" },
  { valor: "PARA_DESENVOLVIMENTO", nome: "Para desenvolvimento", cor: "secondary" },
  { valor: "EM_DESENVOLVIMENTO", nome: "Em desenvolvimento", cor: "primary" },
  { valor: "EM_TESTES", nome: "Em testes", cor: "primary" },
  { valor: "PRONTO_PRODUCAO", nome: "Pronto para produção", cor: "success" },
  { valor: "EM_PRODUCAO", nome: "Em produção", cor: "success" },
  { valor: "CANCELADO", nome: "Cancelado", cor: "default" },
];

export const TIPOS_PEDIDO: { valor: TipoPedido; nome: string; descricao: string }[] = [
  { valor: "CORRECAO", nome: "Correção", descricao: "Algo não funciona como deveria" },
  { valor: "MELHORIA", nome: "Melhoria", descricao: "Uma ideia nova ou um ajuste" },
];

export function infoStatus(status: StatusPedido) {
  return STATUS_PEDIDO.find((s) => s.valor === status)!;
}

export function nomeTipo(tipo: TipoPedido): string {
  return TIPOS_PEDIDO.find((t) => t.valor === tipo)?.nome ?? tipo;
}

export function lerStatus(texto: string): StatusPedido | null {
  return STATUS_PEDIDO.find((s) => s.valor === texto)?.valor ?? null;
}

export function lerTipo(texto: string): TipoPedido | null {
  return TIPOS_PEDIDO.find((t) => t.valor === texto)?.valor ?? null;
}

/** Quem pode ver um pedido: quem abriu ou a administração. */
export function podeVerPedido(usuario: { usuarioId: string; papel: string }, pedido: { autorId: string }): boolean {
  return usuario.papel === "ADMIN" || pedido.autorId === usuario.usuarioId;
}

export const LIMITE_MENSAGEM = 4000;
