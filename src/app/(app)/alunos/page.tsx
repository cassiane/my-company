import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";

export default async function AlunosPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; turma?: string; situacao?: string }>;
}) {
  await exigirUsuario();
  const { busca = "", turma = "", situacao = "ativos" } = await searchParams;

  const where: Prisma.AlunoWhereInput = {};
  if (busca) where.nome = { contains: busca, mode: "insensitive" };
  if (turma) where.turmas = { some: { turmaId: turma } };
  if (situacao === "ativos") where.ativo = true;
  if (situacao === "inativos") where.ativo = false;

  const [alunos, turmas] = await Promise.all([
    db.aluno.findMany({
      where,
      orderBy: { nome: "asc" },
      include: { turmas: { include: { turma: { select: { nome: true } } } } },
    }),
    db.turma.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  return (
    <>
      <div className="cabecalho">
        <h1>Alunos</h1>
        <Link href="/alunos/novo" className="botao">Novo aluno</Link>
      </div>
      <form className="filtros">
        <div className="campo">
          <label htmlFor="busca">Buscar por nome</label>
          <input id="busca" name="busca" type="search" defaultValue={busca} />
        </div>
        <div className="campo">
          <label htmlFor="turma">Turma</label>
          <select id="turma" name="turma" defaultValue={turma}>
            <option value="">Todas</option>
            {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="situacao">Situação</label>
          <select id="situacao" name="situacao" defaultValue={situacao}>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
            <option value="todos">Todos</option>
          </select>
        </div>
        <button className="botao secundario" type="submit">Filtrar</button>
      </form>
      <div className="tabela-rolavel">
        <table>
          <thead>
            <tr><th>Nome</th><th>Turmas</th><th>Responsável</th><th>Telefone</th><th>Situação</th></tr>
          </thead>
          <tbody>
            {alunos.length === 0 && (
              <tr><td colSpan={5} className="vazio">Nenhum aluno encontrado.</td></tr>
            )}
            {alunos.map((a) => (
              <tr key={a.id}>
                <td><Link href={`/alunos/${a.id}`}>{a.nome}</Link></td>
                <td>{a.turmas.map((m) => m.turma.nome).join(", ")}</td>
                <td>{a.responsavel}</td>
                <td>{a.telefone}</td>
                <td>{a.ativo ? <span className="etiqueta ok">Ativo</span> : <span className="etiqueta">Inativo</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dica">{alunos.length} aluno(s)</p>
    </>
  );
}
