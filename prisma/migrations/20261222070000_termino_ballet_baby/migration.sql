-- O Ballet Baby (sábados às 10h15) termina às 11h. Só completa o que ainda está sem término.
UPDATE "HorarioTurma" h SET "horaFim" = '11:00'
FROM "Turma" t
WHERE t."id" = h."turmaId" AND lower(trim(t."nome")) = 'ballet baby'
  AND h."diaSemana" = 6 AND h."horaInicio" = '10:15' AND h."horaFim" IS NULL;

UPDATE "Turma" SET "diasHorario" = 'Sábados, 10h15 às 11h', "atualizadoEm" = now()
WHERE lower(trim("nome")) = 'ballet baby' AND "diasHorario" = 'Sábados, 10h15';
