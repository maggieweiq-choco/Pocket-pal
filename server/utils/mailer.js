// Sends email through an HTTPS email API. Render's free plan blocks SMTP ports,
// so plain SMTP (e.g. Gmail) does not work there.
//   BREVO_API_KEY  + EMAIL_FROM  → Brevo (EMAIL_FROM must be a verified sender in Brevo)
//   RESEND_API_KEY + EMAIL_FROM  → Resend (EMAIL_FROM must be on a domain verified in Resend)
//   neither        → the email is printed to the server console (local development)
const FROM_NAME = 'PocketPal'

export async function sendEmail({ to, subject, text, html }) {
  const from = process.env.EMAIL_FROM

  if (process.env.BREVO_API_KEY) {
    return post('https://api.brevo.com/v3/smtp/email', { 'api-key': process.env.BREVO_API_KEY }, {
      sender: { name: FROM_NAME, email: from },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html
    })
  }

  if (process.env.RESEND_API_KEY) {
    return post('https://api.resend.com/emails', { Authorization: `Bearer ${process.env.RESEND_API_KEY}` }, {
      from: `${FROM_NAME} <${from}>`,
      to: [to],
      subject,
      text,
      html
    })
  }

  console.log(`\n📧 [no email service set up] To: ${to}\n   Subject: ${subject}\n   ${text.replace(/\n/g, '\n   ')}\n`)
}

async function post(url, headers, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000)
  })
  if (!response.ok) {
    throw new Error(`Email service responded ${response.status}: ${(await response.text()).slice(0, 200)}`)
  }
}
