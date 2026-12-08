import Link from "next/link";
import { db } from "@/lib/db";
import { exigirFinanceiro } from "@/lib/sessao";

export default async function ProfissionaisPage() {
  await exigirFinanceiro();
  const profissionais = await db.profissional.findMany({
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
    include: { turmas: { where: { ativa: true }, select: { nome: true } } },
  });
  return (
    <>
      <div className="cabecalho">
        <h1>Profissionais</h1>
        <Link href="/profissionais/novo" className="botao">Novo profissional</Link>
      </div>
      <div className="tabela-rolavel">
        <table>
          <thead>
            <tr><th>Nome</th><th>Função</th><th>Turmas</th><th>Telefone</th><th>Situação</th></tr>
          </thead>
          <tbody>
            {profissionais.length === 0 && <tr><td colSpan={5} className="vazio">Nenhum profissional cadastrado.</td></tr>}
            {profissionais.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/profissionais/${p.id}`}>{p.nome}</Link></td>
                <td>{p.funcao}</td>
                <td>{p.turmas.map((t) => t.nome).join(", ")}</td>
                <td>{p.telefone}</td>
                <td>{p.ativo ? <span className="etiqueta ok">Ativo</span> : <span className="etiqueta">Inativo</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
