// Loads .env for CLI scripts (drizzle-kit, seed). Next.js loads .env on its own.
// Variables already set in the shell win, so `DATABASE_URL=... npm run db:push`
// targets another database without editing .env.
export function loadEnv() {
  try {
    process.loadEnvFile(".env");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env or set it in the shell.");
  }
}
