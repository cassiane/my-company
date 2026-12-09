import type { StatusPedido } from "@prisma/client";
import Chip from "@mui/material/Chip";
import { infoStatus } from "@/lib/suporte";

export function StatusChip({ status }: { status: StatusPedido }) {
  const info = infoStatus(status);
  return <Chip size="small" label={info.nome} color={info.cor} variant={status === "EM_PRODUCAO" ? "filled" : "outlined"} />;
}
