// smtpTest.js
import config from 'dotenv';
config.config();
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const mailOptions = {
  from: `"CardLock Test" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
  to: 'aqeel4622@gmail.com', // Change to your test recipient
  subject: 'SMTP Test Email from CardLock',
  text: 'This is a test email sent from your CardLock SMTP configuration.',
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error('Error sending test email:', error);
  } else {
    console.log('Test email sent successfully:', info.response);
  }
});