import type { Turma } from "@prisma/client";

export function TurmaCampos({
  turma,
  profissionais,
  alunos,
  alunosDaTurma = [],
}: {
  turma?: Turma;
  profissionais: { id: string; nome: string }[];
  alunos: { id: string; nome: string }[];
  alunosDaTurma?: string[];
}) {
  return (
    <>
      <div className="campo">
        <label htmlFor="nome">Nome *</label>
        <input id="nome" name="nome" type="text" required defaultValue={turma?.nome} placeholder="Ex.: Ballet Infantil" />
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="diasHorario">Dias e horário</label>
          <input id="diasHorario" name="diasHorario" type="text" defaultValue={turma?.diasHorario ?? ""} placeholder="Seg e Qua, 18h às 19h" />
        </div>
        <div className="campo">
          <label htmlFor="profissionalId">Profissional responsável</label>
          <select id="profissionalId" name="profissionalId" defaultValue={turma?.profissionalId ?? ""}>
            <option value="">Nenhum</option>
            {profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="campo">
        <label htmlFor="descricao">Descrição</label>
        <textarea id="descricao" name="descricao" defaultValue={turma?.descricao ?? ""} />
      </div>
      <div className="campo">
        <label>Alunos da turma</label>
        {alunos.length === 0 ? (
          <span className="dica">Nenhum aluno cadastrado ainda.</span>
        ) : (
          <div className="lista-checagem">
            {alunos.map((a) => (
              <label key={a.id} className="checagem">
                <input type="checkbox" name="alunos" value={a.id} defaultChecked={alunosDaTurma.includes(a.id)} />
                {a.nome}
              </label>
            ))}
          </div>
        )}
      </div>
      <label className="checagem">
        <input type="checkbox" name="ativa" defaultChecked={turma?.ativa ?? true} /> Ativa
      </label>
    </>
  );
}
