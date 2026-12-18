#!/bin/sh
set -eu

# Never use the caller's database for a migration test.
password=$(bun -e 'console.log(crypto.randomUUID())')
container="games-test-$(bun -e 'console.log(crypto.randomUUID())')"
cleanup() {
  if docker container inspect "$container" >/dev/null 2>&1; then
    docker stop -t 3 "$container" >/dev/null
  fi
}
trap cleanup EXIT
trap 'exit 1' INT TERM

docker run --rm -d --name "$container" -p 127.0.0.1::5432 \
  -e POSTGRES_PASSWORD="$password" postgres:17 >/dev/null
port=$(docker port "$container" 5432/tcp)
echo "Testing PostgreSQL in $container on $port"
export DATABASE_URL="postgresql://postgres:$password@$port/postgres"
attempt=0
until docker exec "$container" pg_isready -q -h 127.0.0.1 -U postgres; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ]; then
    echo "PostgreSQL did not become ready" >&2
    exit 1
  fi
  sleep 1
done

prisma generate
prisma migrate deploy
prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
docker exec -i "$container" psql -X -U postgres -v ON_ERROR_STOP=1 < prisma/tests/rosters.sql
bun test ./src/pairing.integration.ts ./src/rooms.integration.ts ./src/matches.integration.ts
