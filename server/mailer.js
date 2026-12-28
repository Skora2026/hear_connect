import "./env.js";
import nodemailer from "nodemailer";

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM,
  ADMIN_EMAIL,
} = process.env;

export const mailerConfigured = Boolean(SMTP_HOST && SMTP_PORT && MAIL_FROM && ADMIN_EMAIL);

export const transporter = mailerConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    })
  : null;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatINR(value) {
  return inr.format(Number(value) || 0);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(bodyHtml) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#F7FAFD;font-family:Arial,Helvetica,sans-serif;color:#14283F">
    <div style="max-width:600px;margin:0 auto;padding:28px 20px">
      <div style="background:#0B3A6E;color:#FFFFFF;padding:22px 26px;border-radius:16px 16px 0 0">
        <div style="font-size:18px;font-weight:bold;letter-spacing:0.02em">Hear Connect</div>
        <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#D9E8F8;margin-top:4px">
          Speech &amp; Hearing Clinic
        </div>
      </div>
      <div style="background:#FFFFFF;padding:26px;border:1px solid #DCE5EF;border-top:0;border-radius:0 0 16px 16px">
        ${bodyHtml}
      </div>
      <p style="font-size:12px;color:#5A6B80;margin:16px 2px 0">
        Hear Connect Speech &amp; Hearing Clinic · This message was sent automatically.
      </p>
    </div>
  </body>
</html>`;
}

function itemsTable(items) {
  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #DCE5EF">${escapeHtml(item.name)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #DCE5EF;text-align:center">${item.qty}</td>
        <td style="padding:10px 0;border-bottom:1px solid #DCE5EF;text-align:right">${formatINR(
          Number(item.price) * Number(item.qty)
        )}</td>
      </tr>`
    )
    .join("");

  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:14px 0 4px">
    <thead>
      <tr>
        <th style="text-align:left;padding-bottom:8px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#5A6B80">Item</th>
        <th style="text-align:center;padding-bottom:8px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#5A6B80">Qty</th>
        <th style="text-align:right;padding-bottom:8px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#5A6B80">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function itemsText(items) {
  return items
    .map((item) => `- ${item.name} x ${item.qty} — ${formatINR(Number(item.price) * Number(item.qty))}`)
    .join("\n");
}

function addressBlock(order) {
  return `<p style="margin:0 0 4px"><strong>${escapeHtml(order.customer_name)}</strong></p>
    <p style="margin:0 0 4px">${escapeHtml(order.phone)} · ${escapeHtml(order.email)}</p>
    <p style="margin:0;white-space:pre-line">${escapeHtml(order.address)}</p>`;
}

async function send({ to, subject, html, text, attachments, replyTo = ADMIN_EMAIL }) {
  if (!transporter) {
    console.warn(`[mailer] SMTP not configured — skipped "${subject}"`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: MAIL_FROM,
      to,
      subject,
      html,
      text,
      attachments,
      replyTo,
    });
    return true;
  } catch (error) {
    console.error(`[mailer] Failed to send "${subject}" to ${to}:`, error.message);
    return false;
  }
}

export async function verifyMailer() {
  if (!transporter) {
    console.warn(
      "[mailer] SMTP_HOST, MAIL_FROM or ADMIN_EMAIL is missing — order emails are disabled."
    );
    return false;
  }

  try {
    await transporter.verify();
    console.log(`[mailer] SMTP ready — notifications go to ${ADMIN_EMAIL}`);
    return true;
  } catch (error) {
    console.warn(`[mailer] SMTP verification failed (${error.message}) — emails may not send.`);
    return false;
  }
}

export async function sendAdminNewOrderEmail(order, items, proofPath) {
  const files = proofPath
    ? [
        {
          filename: `payment-proof-${order.order_no}${proofPath.slice(proofPath.lastIndexOf("."))}`,
          path: proofPath,
        },
      ]
    : [];

  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">New order to verify</h2>
    <p style="margin:0 0 18px;color:#5A6B80;font-size:14px">
      Order <strong>${escapeHtml(order.order_no)}</strong> was placed with a QR payment screenshot.
      Confirm or reject it from the admin panel.
    </p>
    <div style="background:#EEF5FC;border-radius:12px;padding:14px 16px;font-size:14px">
      <p style="margin:0 0 6px"><strong>Amount:</strong> ${formatINR(order.total)}</p>
      <p style="margin:0 0 6px"><strong>Payment method:</strong> ${escapeHtml(order.payment_method)}</p>
      <p style="margin:0"><strong>UPI reference:</strong> ${escapeHtml(order.txn_id || "—")}</p>
    </div>
    ${itemsTable(items)}
    <p style="text-align:right;font-size:15px;margin:8px 0 20px"><strong>Total: ${formatINR(order.total)}</strong></p>
    <h3 style="font-size:15px;margin:0 0 8px">Customer</h3>
    ${addressBlock(order)}
  `);

  const text = `New order ${order.order_no}\nAmount: ${formatINR(order.total)}\nPayment: ${
    order.payment_method
  }\nUPI reference: ${order.txn_id || "—"}\n\n${itemsText(items)}\nTotal: ${formatINR(order.total)}\n\nCustomer\n${
    order.customer_name
  }\n${order.phone} · ${order.email}\n${order.address}\n`;

  return send({
    to: ADMIN_EMAIL,
    subject: `New order ${order.order_no} — ${formatINR(order.total)} to verify`,
    html,
    text,
    attachments: files,
  });
}

export async function sendCustomerOrderReceived(order, items) {
  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">Thank you, ${escapeHtml(order.customer_name)}</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      We have received order <strong>${escapeHtml(order.order_no)}</strong>. Our team will check your
      payment screenshot and confirm the order — usually within one working day.
    </p>
    ${itemsTable(items)}
    <p style="text-align:right;font-size:15px;margin:8px 0 18px"><strong>Total: ${formatINR(order.total)}</strong></p>
    <div style="background:#F7FAFD;border-radius:12px;padding:14px 16px;font-size:13px;color:#5A6B80">
      Payment status: pending verification. If we cannot match the payment, we will call you on
      ${escapeHtml(order.phone)}.
    </div>
  `);

  const text = `Thank you, ${order.customer_name}.\n\nWe received order ${order.order_no}.\n\n${itemsText(
    items
  )}\nTotal: ${formatINR(order.total)}\n\nWe will check your payment screenshot and confirm the order, usually within one working day.\n`;

  return send({
    to: order.email,
    subject: `We received your order ${order.order_no} — Hear Connect`,
    html,
    text,
  });
}

export async function sendCustomerOrderConfirmed(order) {
  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">Payment confirmed</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      Order <strong>${escapeHtml(order.order_no)}</strong> is confirmed. We will contact you on
      ${escapeHtml(order.phone)} to arrange fitting, collection or delivery.
    </p>
    <div style="background:#EEF5FC;border-radius:12px;padding:14px 16px;font-size:14px">
      <p style="margin:0"><strong>Amount received:</strong> ${formatINR(order.total)}</p>
    </div>
    <p style="margin:18px 0 0;font-size:13px;color:#5A6B80">
      Please bring this order number with you if you visit the clinic.
    </p>
  `);

  const text = `Payment confirmed for order ${order.order_no}.\nAmount received: ${formatINR(
    order.total
  )}.\n\nWe will contact you on ${order.phone} to arrange fitting or collection.\n`;

  return send({
    to: order.email,
    subject: `Payment confirmed — order ${order.order_no}`,
    html,
    text,
  });
}

export async function sendCustomerOrderRejected(order, reason) {
  const safeReason = escapeHtml(reason);

  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">We could not confirm your order</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      Order <strong>${escapeHtml(order.order_no)}</strong> could not be confirmed.
    </p>
    <div style="background:#FDECEC;border-radius:12px;padding:14px 16px;font-size:14px;color:#D64545">
      <strong>Reason:</strong> ${safeReason}
    </div>
    <p style="margin:18px 0 0;font-size:13px;color:#5A6B80">
      If you believe this is a mistake, reply to this email or call the clinic with your order number.
    </p>
  `);

  const text = `Order ${order.order_no} could not be confirmed.\nReason: ${reason}\n\nIf you believe this is a mistake, reply to this email or call the clinic with your order number.\n`;

  return send({
    to: order.email,
    subject: `Update on your order ${order.order_no} — Hear Connect`,
    html,
    text,
  });
}

export async function sendTestEmail() {
  if (!mailerConfigured) {
    return {
      ok: false,
      error:
        "Email is not configured. Set SMTP_HOST, SMTP_PORT, MAIL_FROM and ADMIN_EMAIL in server/.env and restart the server.",
    };
  }

  try {
    await transporter.sendMail({
      from: MAIL_FROM,
      to: ADMIN_EMAIL,
      subject: "Hear Connect test email",
      html: layout(`
        <h2 style="margin:0 0 6px;font-size:22px">Test email received</h2>
        <p style="margin:0;color:#5A6B80;font-size:14px">
          Order and enquiry notifications will be delivered to this address.
        </p>
      `),
      text: "Test email received. Order and enquiry notifications will be delivered to this address.",
    });
    return { ok: true, to: ADMIN_EMAIL };
  } catch (error) {
    console.error("[mailer] Test email failed:", error.message);
    return { ok: false, error: `Could not send the test email: ${error.message}` };
  }
}

export async function sendContactMessage({ name, phone, email, message }) {
  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">New website enquiry</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      Someone sent a message from the Hear Connect contact form.
    </p>
    <div style="background:#EEF5FC;border-radius:12px;padding:14px 16px;font-size:14px">
      <p style="margin:0 0 4px"><strong>${escapeHtml(name)}</strong></p>
      <p style="margin:0 0 4px">${escapeHtml(phone)}${email ? ` · ${escapeHtml(email)}` : ""}</p>
    </div>
    <p style="margin:18px 0 0;font-size:14px;line-height:1.65;white-space:pre-line">${escapeHtml(
      message
    )}</p>
  `);

  const text = `New website enquiry

${name}
${phone}${email ? ` · ${email}` : ""}

${message}
`;

  return send({
    to: ADMIN_EMAIL,
    subject: `Website enquiry from ${name}`,
    html,
    text,
    replyTo: email || ADMIN_EMAIL,
  });
}

export async function sendCustomerOrderShipped(order) {
  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">Your order is on the way</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      Order <strong>${escapeHtml(order.order_no)}</strong> has left the clinic. We will call
      ${escapeHtml(order.phone)} before delivery so someone is available to receive it.
    </p>
    <div style="background:#EEF5FC;border-radius:12px;padding:14px 16px;font-size:14px">
      <p style="margin:0"><strong>Amount paid:</strong> ${formatINR(order.total)}</p>
    </div>
    <p style="margin:18px 0 0;font-size:13px;color:#5A6B80">
      Questions? Reply to this email or call the clinic with your order number.
    </p>
  `);

  const text = `Order ${order.order_no} is on the way.\nAmount paid: ${formatINR(
    order.total
  )}.\n\nWe will call ${order.phone} before delivery.\n`;

  return send({
    to: order.email,
    subject: `Your order ${order.order_no} is on the way — Hear Connect`,
    html,
    text,
  });
}

export async function sendCustomerOrderDelivered(order) {
  const html = layout(`
    <h2 style="margin:0 0 6px;font-size:22px">Delivered — thank you</h2>
    <p style="margin:0 0 16px;color:#5A6B80;font-size:14px">
      Order <strong>${escapeHtml(order.order_no)}</strong> is marked as delivered. If anything does
      not look right, call the clinic and we will sort it out.
    </p>
    <div style="background:#EEF5FC;border-radius:12px;padding:14px 16px;font-size:14px">
      <p style="margin:0"><strong>Amount paid:</strong> ${formatINR(order.total)}</p>
    </div>
    <p style="margin:18px 0 0;font-size:13px;color:#5A6B80">
      Selected models carry a 7 to 14 day Flex:trial, and every hearing aid includes in-clinic
      servicing — book a review whenever you need one.
    </p>
  `);

  const text = `Order ${order.order_no} is marked as delivered.\nAmount paid: ${formatINR(
    order.total
  )}.\n\nSelected models carry a 7 to 14 day Flex:trial, and every hearing aid includes in-clinic servicing.\n`;

  return send({
    to: order.email,
    subject: `Delivered — order ${order.order_no}`,
    html,
    text,
  });
}
