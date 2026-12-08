"use client";

import { useState } from "react";
import { centavosParaCampo } from "@/lib/dinheiro";
import { FORMAS_PAGAMENTO } from "@/lib/pagamento";

export interface AlunoOpcao {
  id: string;
  nome: string;
  mensalidadeCentavos: number | null;
  turmaIds: string[];
}

export interface ValoresEntrada {
  alunoId: string;
  turmaId: string;
  competencia: string;
  dataPagamento: string;
  valor: string;
  formaPagamento: string;
  observacoes: string;
}

export function EntradaCampos({
  alunos,
  turmas,
  inicial,
}: {
  alunos: AlunoOpcao[];
  turmas: { id: string; nome: string }[];
  inicial: ValoresEntrada;
}) {
  const [alunoId, setAlunoId] = useState(inicial.alunoId);
  const [turmaId, setTurmaId] = useState(inicial.turmaId);
  const [valor, setValor] = useState(inicial.valor);

  function escolherAluno(id: string) {
    setAlunoId(id);
    const aluno = alunos.find((a) => a.id === id);
    if (!aluno) return;
    // Preenche com o valor e a turma do cadastro do aluno.
    if (aluno.mensalidadeCentavos != null) setValor(centavosParaCampo(aluno.mensalidadeCentavos));
    if (aluno.turmaIds.length === 1) setTurmaId(aluno.turmaIds[0]);
    else if (!aluno.turmaIds.includes(turmaId)) setTurmaId("");
  }

  return (
    <>
      <div className="linha">
        <div className="campo">
          <label htmlFor="alunoId">Aluno *</label>
          <select id="alunoId" name="alunoId" required value={alunoId} onChange={(e) => escolherAluno(e.target.value)}>
            <option value="">Escolha...</option>
            {alunos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="turmaId">Turma</label>
          <select id="turmaId" name="turmaId" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
            <option value="">Nenhuma</option>
            {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="competencia">Mês de referência *</label>
          <input id="competencia" name="competencia" type="month" required defaultValue={inicial.competencia} />
          <span className="dica">É por este mês que o relatório soma a mensalidade.</span>
        </div>
        <div className="campo">
          <label htmlFor="dataPagamento">Data do pagamento *</label>
          <input id="dataPagamento" name="dataPagamento" type="date" required defaultValue={inicial.dataPagamento} />
        </div>
      </div>
      <div className="linha">
        <div className="campo">
          <label htmlFor="valor">Valor (R$) *</label>
          <input id="valor" name="valor" type="text" inputMode="decimal" required placeholder="150,00" value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="formaPagamento">Forma de pagamento</label>
          <select id="formaPagamento" name="formaPagamento" defaultValue={inicial.formaPagamento}>
            {FORMAS_PAGAMENTO.map((f) => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="campo">
        <label htmlFor="observacoes">Observações</label>
        <textarea id="observacoes" name="observacoes" defaultValue={inicial.observacoes} />
      </div>
    </>
  );
}
