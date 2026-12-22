import type { StatusComprovante } from "@prisma/client";

export const STATUS_COMPROVANTE: Record<StatusComprovante, { nome: string; cor: "info" | "success" | "error" }> = {
  ENVIADO: { nome: "Em conferência", cor: "info" },
  ACEITO: { nome: "Conferido", cor: "success" },
  RECUSADO: { nome: "Recusado", cor: "error" },
};
