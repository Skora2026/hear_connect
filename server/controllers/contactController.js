import { mailerConfigured, sendContactMessage } from "../mailer.js";
import { EMAIL_PATTERN, PHONE_PATTERN, httpError } from "../utils.js";

export async function createContactMessage(req, res) {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2 || name.length > 120) {
    throw httpError(400, "Please tell us your name (2–120 characters)");
  }

  const phone = String(req.body?.phone || "").trim();
  if (!PHONE_PATTERN.test(phone)) {
    throw httpError(400, "Enter a phone number we can call you on");
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  if (email && (email.length > 190 || !EMAIL_PATTERN.test(email))) {
    throw httpError(400, "That email address does not look right");
  }

  const message = String(req.body?.message || "").trim();
  if (message.length < 10 || message.length > 5000) {
    throw httpError(400, "A sentence or two helps us route your message");
  }

  if (!mailerConfigured) {
    throw httpError(
      503,
      "We could not send your message right now. Please call or WhatsApp the clinic and we will reply straight away."
    );
  }

  let sent = false;
  try {
    sent = await sendContactMessage({ name, phone, email, message });
  } catch (error) {
    console.error("[contact] Message email failed:", error.message);
  }

  if (!sent) {
    throw httpError(
      502,
      "We could not send your message right now. Please call or WhatsApp the clinic and we will reply straight away."
    );
  }

  res.status(201).json({ ok: true });
}
