import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { formatarDataHora } from "@/lib/datas";
import { GerarLinkSenha } from "./GerarLinkSenha";

type Pedido = { id: string; nome: string; email: string; telefone: string | null; criadoEm: Date };

/** Quem usou "Esqueci minha senha" e espera o link da equipe. */
export function PedidosDeSenha({ pedidos }: { pedidos: Pedido[] }) {
  if (pedidos.length === 0) return null;
  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" component="h2">Pediram nova senha</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Confirme que foi a própria pessoa que pediu e envie o link só para o contato que você já conhece.
      </Typography>
      <Stack spacing={2}>
        {pedidos.map((p) => (
          <Stack key={p.id} spacing={1}>
            <div>
              <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{p.nome}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                {[p.email, p.telefone, formatarDataHora(p.criadoEm)].filter(Boolean).join(" · ")}
              </Typography>
            </div>
            <GerarLinkSenha usuarioId={p.id} nome={p.nome} telefone={p.telefone} />
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}
