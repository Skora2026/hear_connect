import app from "./app.js";
import { verifyMailer } from "./mailer.js";

// API_PORT only: shells and hosting tools often inject PORT for their own proxy (50219 on this
// machine), which made the API bind the wrong port and die with EADDRINUSE.
const PORT = Number(process.env.API_PORT) || 5050;
const HOST = process.env.HOST || "127.0.0.1";

app.listen(PORT, HOST, () => {
  console.log(`Hear Connect API listening on http://${HOST}:${PORT}`);
  verifyMailer();
});
