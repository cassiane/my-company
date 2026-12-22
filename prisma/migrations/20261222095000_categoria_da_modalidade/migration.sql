-- Categoria da modalidade (ex.: Kangoo): o aluno pode repor aulas entre modalidades da mesma categoria.
ALTER TABLE "Turma" ADD COLUMN "categoria" TEXT;
CREATE INDEX "Turma_categoria_idx" ON "Turma"("categoria");
