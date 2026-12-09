import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { nomePapel } from "@/lib/usuarios";
import { AppShell } from "@/components/AppShell";
import { sair } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  return (
    <AppShell
      nome={usuario.nome}
      papelNome={nomePapel(usuario.papel)}
      financeiro={veFinanceiro(usuario.papel)}
      admin={usuario.papel === "ADMIN"}
      sair={sair}
    >
      {children}
    </AppShell>
  );
}
