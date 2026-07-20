// Postmark integration — all calls are fire-and-forget (never await from a request handler)

function sendTicketCreatedEmail(ticket, requester) {
  _send(async () => {
    if (!process.env.POSTMARK_API_KEY) return
    console.log(`[Email] Ticket created: "${ticket.title}" → ${requester.email}`)
    // const client = new require('postmark').ServerClient(process.env.POSTMARK_API_KEY)
    // await client.sendEmail({ From: 'noreply@tiqket.app', To: requester.email, Subject: `[Tiqket] Request created: ${ticket.title}`, TextBody: `Your request has been logged. ID: ${ticket.id}` })
  })
}

function sendStatusChangedEmail(ticket, user, oldStatus, newStatus) {
  _send(async () => {
    if (!process.env.POSTMARK_API_KEY) return
    console.log(`[Email] Status changed ${oldStatus}→${newStatus} on "${ticket.title}" → ${user.email}`)
  })
}

function sendCommentEmail(ticket, comment, recipient) {
  _send(async () => {
    if (!process.env.POSTMARK_API_KEY) return
    console.log(`[Email] New comment on "${ticket.title}" → ${recipient.email}`)
  })
}

function _send(fn) {
  Promise.resolve().then(fn).catch(err => console.error('[Email] Failed:', err.message))
}

module.exports = { sendTicketCreatedEmail, sendStatusChangedEmail, sendCommentEmail }
