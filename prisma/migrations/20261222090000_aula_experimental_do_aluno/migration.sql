-- Valor da aula experimental de cada modalidade e aula experimental marcada pelo próprio aluno.
ALTER TABLE "Turma" ADD COLUMN "experimentalCentavos" INTEGER;
ALTER TABLE "Presenca" ADD COLUMN "agendadaEm" TIMESTAMP(3);
