import { assertEnv } from "./env.js";

assertEnv();

const { default: app } = await import("./app.js");
const { verifyMailer } = await import("./mailer.js");

// API_PORT only: hosting panels and shells often inject PORT for their own proxy, which made the
// API bind the wrong port. In aaPanel, set the Node project port to match API_PORT in server/.env.
const PORT = Number(process.env.API_PORT);
const HOST = process.env.HOST;

app.listen(PORT, HOST, () => {
  console.log(`Hear Connect API listening on http://${HOST}:${PORT}`);
  verifyMailer();
});
