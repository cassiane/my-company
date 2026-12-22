-- Mensalidade conforme as aulas por semana (ex.: Kangoo 1x e 2x). Vazias, a modalidade tem um valor só.
ALTER TABLE "Turma" ADD COLUMN "mensalidade2xCentavos" INTEGER;
ALTER TABLE "Turma" ADD COLUMN "mensalidade3xCentavos" INTEGER;
