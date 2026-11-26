
const nodemailer = require("nodemailer");

function createTransporter() {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP environment variables are missing.");
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 465),
    secure: SMTP_SECURE
      ? SMTP_SECURE.toLowerCase() === "true"
      : Number(SMTP_PORT || 465) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

async function sendPasswordResetOtp(email, otp) {
  const transporter = createTransporter();

  return transporter.sendMail({
    from:
      process.env.MAIL_FROM ||
      process.env.SMTP_USER,
    to: email,
    subject: "CampusHire Password Reset OTP",
    text: [
      "Hello,",
      "",
      `Your CampusHire password reset OTP is: ${otp}`,
      "",
      "This OTP expires in 10 minutes.",
      "Do not share this code with anyone.",
      "",
      "If you did not request a password reset, ignore this email.",
      "",
      "CampusHire Support",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#1f2937">
        <h2 style="color:#3157c8">CampusHire Password Reset</h2>
        <p>Use this one-time password to reset your CampusHire password:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:16px;background:#f3f5fb;text-align:center;border-radius:8px">
          ${otp}
        </div>
        <p>This OTP expires in <strong>10 minutes</strong>.</p>
        <p>Never share this code with anyone. If you did not request it, you can ignore this email.</p>
        <p>CampusHire Support</p>
      </div>
    `,
  });
}

module.exports = { sendPasswordResetOtp };
