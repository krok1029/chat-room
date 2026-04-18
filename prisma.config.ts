import "dotenv/config";

import { defineConfig } from "prisma/config";

const pooledDatabaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/realtime_chat";
const migrationDatabaseUrl = process.env.DIRECT_URL ?? pooledDatabaseUrl;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: migrationDatabaseUrl,
  },
});
