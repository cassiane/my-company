#!/usr/bin/env sh
# Aplica as migrações do banco durante o build.
# Nos ambientes de teste (Preview / staging) a Vercel fornece o banco de teste
# com o prefixo STAGING_. Se existir, ele é usado no lugar do banco de produção.
set -e
if [ -n "$STAGING_DATABASE_URL" ]; then
  echo "Usando o banco de TESTE (STAGING_DATABASE_URL)"
  export DATABASE_URL="$STAGING_DATABASE_URL"
  export DATABASE_URL_UNPOOLED="${STAGING_DATABASE_URL_UNPOOLED:-$STAGING_DATABASE_URL}"
else
  echo "Usando o banco principal (DATABASE_URL)"
fi
npx prisma migrate deploy
