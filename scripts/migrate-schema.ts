import { getDb, getDbPath, ensureSchema } from "../src/lib/db";

const db = getDb();
ensureSchema(db);
console.log(`Schema ready at ${getDbPath()}`);
