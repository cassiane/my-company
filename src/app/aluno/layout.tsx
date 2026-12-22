import { exigirAluno } from "@/lib/sessao";
import { AppShell } from "@/components/AppShell";
import { sair } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AlunoLayout({ children }: { children: React.ReactNode }) {
  const acesso = await exigirAluno();
  return (
    <AppShell nome={acesso.nome} papelNome="Aluno" financeiro={false} admin={false} aluno sair={sair}>
      {children}
    </AppShell>
  );
}
