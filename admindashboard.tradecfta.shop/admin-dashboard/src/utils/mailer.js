const nodemailer = require('nodemailer');

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send email using nodemailer
 * @param {Object} options Email options (to, subject, text, html)
 * @returns {Promise} Resolved when email is sent
 */
async function sendMail(options) {
  try {
    const mailOptions = {
      from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
      ...options,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email error:', error);
    throw error;
  }
}

/**
 * Send password reset email
 * @param {string} to Recipient email
 * @param {string} resetToken Reset token
 * @param {string} name Recipient name
 */
async function sendPasswordResetEmail(to, resetToken, name) {
  const resetUrl = `${process.env.APP_URL}/auth/reset-password/${resetToken}`;
  
  const html = `
    <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
      <img src="${process.env.APP_URL}/images/logo.png" alt="TradeCFTA Logo" style="max-width: 120px; margin: 20px 0;">
      <h2 style="color: #25D366;">Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" 
           style="background-color: #25D366; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p>If you didn't request this password reset, you can safely ignore this email.</p>
      <p>This link will expire in 1 hour for your security.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
      <p style="color: #666; font-size: 12px;">
        If the button above doesn't work, copy and paste this URL into your browser:
        <br>
        ${resetUrl}
      </p>
    </div>
  `;

  await sendMail({
    to,
    subject: 'Reset Your Password - TradeCFTA Admin',
    html,
  });
}

module.exports = {
  sendMail,
  sendPasswordResetEmail,
};
