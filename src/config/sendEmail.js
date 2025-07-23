import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: 'numanfiaz34@gmail.com',
    pass: 'gqkw jptd kviw tyvt',
  },
});

export const sendInvoiceEmail = async (to, subject, html) => {
  return transporter.sendMail({
    from: '"eManager" <numanfiaz34@gmail.com>',
    to,
    subject,
    html,
  });
};
