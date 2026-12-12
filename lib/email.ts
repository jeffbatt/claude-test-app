// Sends email through Resend (https://resend.com). Needs RESEND_API_KEY.
export const emailReady = () => !!process.env.RESEND_API_KEY;

export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "Barbershop <onboarding@resend.dev>", to: [to], subject, text }),
  });
  if (!r.ok) throw new Error(`Resend refused the email: ${r.status} ${await r.text()}`);
}
