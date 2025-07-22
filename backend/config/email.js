const nodemailer = require('nodemailer');

// Create email transporter based on environment
const createTransporter = () => {
  if (process.env.NODE_ENV === 'development') {
    // Use Ethereal Email for development testing
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: process.env.ETHEREAL_USER || 'ethereal.user@ethereal.email',
        pass: process.env.ETHEREAL_PASS || 'ethereal.pass'
      }
    });
  } else {
    // Production email service (e.g., AWS SES, SendGrid, etc.)
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });
  }
};

const transporter = createTransporter();

// Email templates
const emailTemplates = {
  passwordReset: (resetLink, userName) => ({
    subject: 'Reset Your ClinicCare Password',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { width: 60px; height: 60px; background: #06b6d4; border-radius: 12px; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center; }
            .logo svg { width: 30px; height: 30px; fill: white; }
            .button { display: inline-block; background: #06b6d4; color: white; text-decoration: none; padding: 12px 30px; border-radius: 8px; font-weight: 500; margin: 20px 0; }
            .button:hover { background: #0891b2; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280; }
            .security-notice { background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11 2a2 2 0 0 0-2 2v6.5a.5.5 0 0 1-.5.5A3.5 3.5 0 0 0 5 14.5V17a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a3.5 3.5 0 0 0-3.5-3.5.5.5 0 0 1-.5-.5V4a2 2 0 0 0-2-2h-2z"/>
                  <circle cx="12" cy="14" r="1"/>
                </svg>
              </div>
              <h1 style="margin: 0; color: #1f2937;">ClinicCare</h1>
              <p style="margin: 5px 0 0; color: #6b7280;">Management System</p>
            </div>
            
            <h2 style="color: #1f2937;">Reset Your Password</h2>
            
            <p>Hello ${userName},</p>
            
            <p>We received a request to reset your password for your ClinicCare account. If you made this request, click the button below to reset your password:</p>
            
            <div style="text-align: center;">
              <a href="${resetLink}" class="button">Reset Password</a>
            </div>
            
            <div class="security-notice">
              <strong>⚠️ Security Notice:</strong>
              <ul style="margin: 10px 0 0 20px;">
                <li>This link will expire in 1 hour for security</li>
                <li>If you didn't request this reset, please ignore this email</li>
                <li>Never share this link with anyone</li>
                <li>Change your password immediately after reset</li>
              </ul>
            </div>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 4px; font-family: monospace; font-size: 14px;">
              ${resetLink}
            </p>
            
            <div class="footer">
              <p><strong>ClinicCare Support Team</strong></p>
              <p>This is an automated security email. Please do not reply to this message.</p>
              <p style="margin-top: 15px; font-size: 12px;">
                This system is HIPAA compliant and follows healthcare data security standards.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Reset Your ClinicCare Password
      
      Hello ${userName},
      
      We received a request to reset your password for your ClinicCare account.
      
      Reset your password by visiting: ${resetLink}
      
      This link will expire in 1 hour for security reasons.
      
      If you didn't request this reset, please ignore this email.
      
      ClinicCare Support Team
    `
  }),

  welcomeEmail: (userName, temporaryPassword) => ({
    subject: 'Welcome to ClinicCare - Account Created',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to ClinicCare</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { width: 60px; height: 60px; background: #06b6d4; border-radius: 12px; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center; }
            .button { display: inline-block; background: #06b6d4; color: white; text-decoration: none; padding: 12px 30px; border-radius: 8px; font-weight: 500; margin: 20px 0; }
            .credentials { background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11 2a2 2 0 0 0-2 2v6.5a.5.5 0 0 1-.5.5A3.5 3.5 0 0 0 5 14.5V17a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a3.5 3.5 0 0 0-3.5-3.5.5.5 0 0 1-.5-.5V4a2 2 0 0 0-2-2h-2z"/>
                  <circle cx="12" cy="14" r="1"/>
                </svg>
              </div>
              <h1 style="margin: 0; color: #1f2937;">Welcome to ClinicCare</h1>
            </div>
            
            <p>Hello ${userName},</p>
            
            <p>Your ClinicCare account has been created successfully! You can now access the secure healthcare management platform.</p>
            
            <div class="credentials">
              <h3 style="margin: 0 0 15px; color: #1f2937;">Your Login Information</h3>
              <p><strong>Login URL:</strong> ${process.env.FRONTEND_URL || 'https://your-clinic-domain.com'}/auth/login</p>
              <p><strong>Temporary Password:</strong> <code style="background: #e2e8f0; padding: 4px 8px; border-radius: 4px;">${temporaryPassword}</code></p>
            </div>
            
            <div style="background: #fef2f2; border: 1px solid #fca5a5; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <strong>🔐 Important Security Steps:</strong>
              <ol style="margin: 10px 0 0 20px;">
                <li>Login with the temporary password above</li>
                <li>Change your password immediately after first login</li>
                <li>Enable two-factor authentication (recommended)</li>
                <li>Never share your login credentials</li>
              </ol>
            </div>
            
            <div style="text-align: center;">
              <a href="${process.env.FRONTEND_URL || 'https://your-clinic-domain.com'}/auth/login" class="button">Login Now</a>
            </div>
            
            <div class="footer">
              <p><strong>ClinicCare Support Team</strong></p>
              <p>Need help? Contact your system administrator.</p>
              <p style="margin-top: 15px; font-size: 12px;">
                This system is HIPAA compliant and follows healthcare data security standards.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to ClinicCare
      
      Hello ${userName},
      
      Your ClinicCare account has been created successfully!
      
      Login URL: ${process.env.FRONTEND_URL || 'https://your-clinic-domain.com'}/auth/login
      Temporary Password: ${temporaryPassword}
      
      IMPORTANT: Change your password immediately after first login.
      
      ClinicCare Support Team
    `
  })
};

// Send email function
const sendEmail = async (to, template, ...templateArgs) => {
  try {
    const emailContent = emailTemplates[template](...templateArgs);
    
    const mailOptions = {
      from: `"ClinicCare Support" <${process.env.FROM_EMAIL || 'noreply@cliniccare.com'}>`,
      to,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text
    };

    const info = await transporter.sendMail(mailOptions);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('📧 Email sent successfully!');
      console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    }
    
    return {
      success: true,
      messageId: info.messageId,
      previewUrl: process.env.NODE_ENV === 'development' ? nodemailer.getTestMessageUrl(info) : null
    };
  } catch (error) {
    console.error('Email sending error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Test email configuration
const testEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email configuration is valid');
    return true;
  } catch (error) {
    console.error('❌ Email configuration error:', error.message);
    return false;
  }
};

module.exports = {
  sendEmail,
  testEmailConfig,
  emailTemplates
};