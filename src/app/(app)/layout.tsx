import Link from "next/link";
import { exigirUsuario } from "@/lib/sessao";
import { veFinanceiro } from "@/lib/token";
import { sair } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  const financeiro = veFinanceiro(usuario.papel);
  const admin = usuario.papel === "ADMIN";
  return (
    <>
      <header className="topo">
        <div className="topo-dentro">
          <Link href="/" className="marca">Cadastro de Alunos</Link>
          <nav className="menu">
            <Link href="/alunos">Alunos</Link>
            <Link href="/turmas">Turmas</Link>
            {financeiro && (
              <>
                <Link href="/profissionais">Profissionais</Link>
                <Link href="/entradas">Entradas</Link>
                <Link href="/saidas">Saídas</Link>
              </>
            )}
            {admin && <Link href="/usuarios">Acessos</Link>}
          </nav>
          <div className="usuario">
            <span>{usuario.nome}</span>
            <form action={sair}>
              <button className="botao secundario pequeno" type="submit">Sair</button>
            </form>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </>
  );
}
