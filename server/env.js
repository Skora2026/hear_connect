import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// dotenv/config reads .env from the current working directory. README runs the server as
// `node server/index.js` from the project root, so resolve the file next to this module instead.
// Existing environment variables still win: dotenv never overrides them.
const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, ".env") });
