const { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE } = process.env;
if (!PGHOST || !PGPORT || !PGUSER || !PGPASSWORD || !PGDATABASE) {
  throw new Error("Docker Compose PostgreSQL connection settings are incomplete");
}

const url = new URL(`postgresql://${PGHOST}:${PGPORT}`);
url.username = encodeURIComponent(PGUSER);
url.password = encodeURIComponent(PGPASSWORD);
url.pathname = "/" + encodeURIComponent(PGDATABASE);
process.env.DATABASE_URL = url.href;
