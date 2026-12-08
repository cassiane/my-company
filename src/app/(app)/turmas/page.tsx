import Link from "next/link";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";

export default async function TurmasPage({
  searchParams,
}: {
  searchParams: Promise<{ situacao?: string }>;
}) {
  await exigirUsuario();
  const { situacao = "ativas" } = await searchParams;
  const turmas = await db.turma.findMany({
    where: situacao === "todas" ? {} : { ativa: situacao === "ativas" },
    orderBy: { nome: "asc" },
    include: {
      profissional: { select: { nome: true } },
      _count: { select: { alunos: { where: { aluno: { ativo: true } } } } },
    },
  });

  return (
    <>
      <div className="cabecalho">
        <h1>Turmas</h1>
        <Link href="/turmas/novo" className="botao">Nova turma</Link>
      </div>
      <form className="filtros">
        <div className="campo">
          <label htmlFor="situacao">Situação</label>
          <select id="situacao" name="situacao" defaultValue={situacao}>
            <option value="ativas">Ativas</option>
            <option value="inativas">Inativas</option>
            <option value="todas">Todas</option>
          </select>
        </div>
        <button className="botao secundario" type="submit">Filtrar</button>
      </form>
      <div className="tabela-rolavel">
        <table>
          <thead>
            <tr><th>Turma</th><th>Dias e horário</th><th>Profissional</th><th className="valor">Alunos ativos</th></tr>
          </thead>
          <tbody>
            {turmas.length === 0 && <tr><td colSpan={4} className="vazio">Nenhuma turma encontrada.</td></tr>}
            {turmas.map((t) => (
              <tr key={t.id}>
                <td><Link href={`/turmas/${t.id}`}>{t.nome}</Link>{!t.ativa && <> <span className="etiqueta">Inativa</span></>}</td>
                <td>{t.diasHorario}</td>
                <td>{t.profissional?.nome}</td>
                <td className="valor"><Link href={`/alunos?turma=${t.id}`}>{t._count.alunos}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
