import Link from "next/link";
import { db } from "@/lib/db";
import { exigirAdmin } from "@/lib/sessao";
import { nomePapel } from "@/lib/usuarios";

export default async function UsuariosPage() {
  await exigirAdmin();
  const usuarios = await db.usuario.findMany({ orderBy: [{ ativo: "desc" }, { nome: "asc" }] });
  return (
    <>
      <div className="cabecalho">
        <h1>Acessos</h1>
        <Link href="/usuarios/novo" className="botao">Novo acesso</Link>
      </div>
      <p className="dica">Crie um login para cada professor ou pessoa do financeiro. Eles entram com o e-mail e a senha que você definir.</p>
      <table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Situação</th></tr></thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td><Link href={`/usuarios/${u.id}`}>{u.nome}</Link></td>
              <td>{u.email}</td>
              <td>{nomePapel(u.papel)}</td>
              <td>{u.ativo ? <span className="etiqueta ok">Ativo</span> : <span className="etiqueta">Bloqueado</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
