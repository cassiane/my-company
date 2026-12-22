-- De 3x na semana em diante o valor é calculado (aulas x o valor de 1x, com 10% de desconto),
-- então o campo de 3x, criado na migração anterior, deixa de existir.
ALTER TABLE "Turma" DROP COLUMN "mensalidade3xCentavos";
