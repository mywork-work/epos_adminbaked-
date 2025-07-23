export const generateInvoiceReminderHTML = ({ userName, planName, expireDate, invoiceNumber, monthlyPrice }) => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 8px;">
      <h2 style="color: #1a73e8;">🔔 Subscription Expiry Reminder</h2>
      <p>Dear <strong>${userName}</strong>,</p>
      <p>Your current plan <strong>${planName}</strong> will expire on <strong>${expireDate.toDateString()}</strong>.</p>

      <hr style="border: none; border-top: 1px solid #eee;" />

      <h3>📄 Invoice Details</h3>
      <ul style="list-style: none; padding: 0;">
        <li><strong>Invoice No:</strong> ${invoiceNumber}</li>
        <li><strong>Amount:</strong> PKR ${monthlyPrice}</li>
        <li><strong>Due Date:</strong> ${expireDate.toDateString()}</li>
      </ul>

      <p style="margin-top: 20px;">Please renew your subscription before the due date to avoid any interruption in services.</p>

      <p>Thank you,<br><strong>eManager Team</strong></p>
      <div style="margin-top: 30px; font-size: 12px; color: #999;">
        This is an automated email. Please do not reply to it.
      </div>
    </div>
  `;
};
