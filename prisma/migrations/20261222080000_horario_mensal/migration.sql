-- Aula mensal (além de semanal e quinzenal). O que já existe continua como está.
ALTER TABLE "HorarioTurma" ADD COLUMN "mensal" BOOLEAN NOT NULL DEFAULT false;
