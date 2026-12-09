// app/api/write-for-us/route.js
import nodemailer from 'nodemailer';

// Base URL for assets
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

export async function POST(request) {
  try {
    // Parse the incoming request body
    const body = await request.json();
    
    // Validate required fields (simplified)
    if (!body.name || !body.email || !body.writingSamples) {
      return new Response(
        JSON.stringify({ error: 'Name, Email, and Writing Samples are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Email configuration - Same as contact form
    const host = 'premium210.web-hosting.com';
    const port = 465;
    const user = 'webmail@devicedecode.com';
    const pass = process.env.EMAIL_PASSWORD;
    const fromEmail = 'webmail@devicedecode.com';
    const toEmail = 'betapixstudio@gmail.com';
    
    // Create email transporter
    const transporter = nodemailer.createTransport({
      host: host,
      port: port,
      secure: true,
      auth: {
        user: user,
        pass: pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    // Enhanced headers for better deliverability
    const enhancedHeaders = {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'High',
      'X-Entity-Ref-ID': `device-decode-writeup-${Date.now()}`,
      'List-Unsubscribe': `<mailto:${fromEmail}>`,
      'Precedence': 'bulk',
      'X-Auto-Response-Suppress': 'OOF, AutoReply'
    };
    
    // Logo URL for email templates
    const logoUrl = `${BASE_URL}/3.png`;
    
    // Simple HTML email template for the admin
    const adminHtmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Guest Post Submission</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        body { 
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
          line-height: 1.6; 
          color: #1f2937; 
          margin: 0;
          padding: 0; 
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .email-wrapper {
          padding: 40px 20px;
        }
        .email-container { 
          max-width: 600px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        }
        .email-header { 
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 40px 30px;
          text-align: center;
        }
        .logo-section {
          margin-bottom: 20px;
        }
        .logo-section img { 
          height: 60px;
          filter: brightness(0) invert(1);
        }
        .header-title {
          color: #ffffff;
          font-size: 28px;
          font-weight: 700;
          margin: 0;
          letter-spacing: -0.5px;
        }
        .header-subtitle {
          color: rgba(255, 255, 255, 0.9);
          font-size: 16px;
          margin: 8px 0 0 0;
          font-weight: 500;
        }
        .email-body { 
          padding: 40px 30px;
        }
        .info-card {
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 24px;
          border: 1px solid #e2e8f0;
        }
        .info-row {
          display: flex;
          padding: 12px 0;
          border-bottom: 1px solid #e2e8f0;
        }
        .info-row:last-child {
          border-bottom: none;
        }
        .info-label {
          font-weight: 600;
          color: #475569;
          min-width: 120px;
          font-size: 14px;
        }
        .info-value {
          color: #1e293b;
          flex: 1;
          font-size: 14px;
        }
        .message-box {
          background: #ffffff;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          padding: 20px;
          margin-top: 24px;
          white-space: pre-line;
          font-size: 14px;
          line-height: 1.7;
          color: #334155;
        }
        .message-title {
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 12px;
          font-size: 15px;
        }
        .email-footer { 
          background: #f8fafc;
          padding: 30px;
          text-align: center;
          border-top: 1px solid #e2e8f0;
        }
        .footer-text {
          color: #64748b;
          font-size: 13px;
          margin: 8px 0;
        }
        .timestamp {
          display: inline-block;
          background: #667eea;
          color: white;
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
          margin-top: 16px;
        }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <div class="email-container">
          <div class="email-header">
            <div class="logo-section">
              <img src="${logoUrl}" alt="Device Decode">
            </div>
            <h1 class="header-title">New Guest Post Submission</h1>
            <p class="header-subtitle">Write For Us Inquiry</p>
          </div>
          
          <div class="email-body">
            <div class="info-card">
              <div class="info-row">
                <span class="info-label">Name:</span>
                <span class="info-value">${body.name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Email:</span>
                <span class="info-value">${body.email}</span>
              </div>
              ${body.website ? `
              <div class="info-row">
                <span class="info-label">Website:</span>
                <span class="info-value">${body.website}</span>
              </div>
              ` : ''}
            </div>

            <div class="message-box">
              <div class="message-title">✍️ Writing Samples:</div>
              ${body.writingSamples.replace(/\n/g, '<br>')}
            </div>

            ${body.additionalInfo ? `
            <div class="message-box">
              <div class="message-title">💬 Additional Info:</div>
              ${body.additionalInfo.replace(/\n/g, '<br>')}
            </div>
            ` : ''}

            <div style="text-align: center;">
              <span class="timestamp">⏰ ${new Date().toLocaleString()}</span>
            </div>
          </div>
          
          <div class="email-footer">
            <p class="footer-text"><strong>Device Decode</strong> - Write For Us</p>
            <p class="footer-text">© ${new Date().getFullYear()} All rights reserved</p>
          </div>
        </div>
      </div>
    </body>
    </html>
    `;
    
    // Beautiful HTML email template for the user confirmation
    const userHtmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Submission Received</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        body { 
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
          line-height: 1.6; 
          color: #1f2937; 
          margin: 0;
          padding: 0; 
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .email-wrapper {
          padding: 40px 20px;
        }
        .email-container { 
          max-width: 600px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        }
        .email-header { 
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 50px 30px;
          text-align: center;
          position: relative;
        }
        .logo-section {
          margin-bottom: 24px;
        }
        .logo-section img { 
          height: 70px;
          filter: brightness(0) invert(1);
        }
        .header-icon {
          font-size: 64px;
          margin-bottom: 16px;
          display: block;
          animation: bounce 2s infinite;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .header-title {
          color: #ffffff;
          font-size: 32px;
          font-weight: 700;
          margin: 0;
          letter-spacing: -0.5px;
        }
        .header-subtitle {
          color: rgba(255, 255, 255, 0.95);
          font-size: 18px;
          margin: 12px 0 0 0;
          font-weight: 500;
        }
        .email-body { 
          padding: 50px 40px;
        }
        .greeting {
          font-size: 20px;
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 24px;
        }
        .main-message {
          font-size: 16px;
          color: #475569;
          line-height: 1.8;
          margin-bottom: 32px;
        }
        .highlight-box {
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border-left: 4px solid #667eea;
          border-radius: 8px;
          padding: 24px;
          margin: 32px 0;
        }
        .highlight-title {
          font-size: 18px;
          font-weight: 600;
          color: #1e40af;
          margin: 0 0 12px 0;
        }
        .highlight-text {
          font-size: 15px;
          color: #1e40af;
          margin: 0;
          line-height: 1.6;
        }
        .cta-container {
          text-align: center;
          margin: 40px 0;
        }
        .cta-button {
          display: inline-block;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: #ffffff;
          text-decoration: none;
          padding: 16px 40px;
          border-radius: 50px;
          font-weight: 600;
          font-size: 16px;
          box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
          transition: all 0.3s ease;
        }
        .cta-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 40px rgba(102, 126, 234, 0.5);
        }
        .signature {
          margin-top: 40px;
          padding-top: 24px;
          border-top: 2px solid #e2e8f0;
        }
        .signature-text {
          font-size: 15px;
          color: #64748b;
          margin: 4px 0;
        }
        .team-name {
          font-weight: 600;
          color: #667eea;
        }
        .email-footer { 
          background: #f8fafc;
          padding: 30px;
          text-align: center;
          border-top: 1px solid #e2e8f0;
        }
        .footer-text {
          color: #64748b;
          font-size: 13px;
          margin: 8px 0;
        }
      </style>
    </head>
    <body>
      <div class="email-wrapper">
        <div class="email-container">
          <div class="email-header">
            <div class="logo-section">
              <img src="${logoUrl}" alt="Device Decode">
            </div>
            <span class="header-icon">✨</span>
            <h1 class="header-title">Thank You!</h1>
            <p class="header-subtitle">We've received your submission</p>
          </div>
          
          <div class="email-body">
            <p class="greeting">Hi ${body.name},</p>
            
            <p class="main-message">
              Thank you for your interest in writing for Device Decode! We're excited to review your submission and will get back to you soon.
            </p>

            <div class="highlight-box">
              <h3 class="highlight-title">📬 What's Next?</h3>
              <p class="highlight-text">
                Our editorial team will review your submission and contact you within <strong>3-5 business days</strong>. 
                We carefully evaluate each proposal to ensure it aligns with our content standards and audience interests.
              </p>
            </div>

            <p class="main-message">
              While you wait, feel free to explore our latest tech articles and see what our community is reading!
            </p>

            <div class="cta-container">
              <a href="${BASE_URL}" class="cta-button">Visit Device Decode →</a>
            </div>

            <div class="signature">
              <p class="signature-text">Best regards,</p>
              <p class="signature-text"><span class="team-name">The Device Decode Team</span></p>
            </div>
          </div>
          
          <div class="email-footer">
            <p class="footer-text"><strong>Device Decode</strong></p>
            <p class="footer-text">© ${new Date().getFullYear()} All rights reserved</p>
            <p class="footer-text" style="margin-top: 16px;">
              If you didn't submit this request, please ignore this email.
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>
    `;
    
    // Plain text versions
    const adminTextVersion = `
New Guest Post Submission - Device Decode

Name: ${body.name}
Email: ${body.email}
${body.website ? `Website: ${body.website}` : ''}

Writing Samples:
${body.writingSamples}

${body.additionalInfo ? `Additional Information:\n${body.additionalInfo}\n` : ''}

Received: ${new Date().toLocaleString()}

Device Decode - Write For Us
© ${new Date().getFullYear()} All rights reserved
    `;
    
    const userTextVersion = `
Thank You for Your Submission!

Hi ${body.name},

Thank you for your interest in writing for Device Decode! We're excited to review your submission and will get back to you soon.

What's Next?
Our editorial team will review your submission and contact you within 3-5 business days.

While you wait, feel free to explore our latest tech articles at ${BASE_URL}

Best regards,
The Device Decode Team

Device Decode
© ${new Date().getFullYear()} All rights reserved

If you didn't submit this request, please ignore this email.
    `;
    
    // Admin notification email
    const adminMailOptions = {
      from: {
        name: 'Device Decode - Write For Us',
        address: fromEmail
      },
      to: toEmail,
      subject: `📝 New Guest Post Submission from ${body.name}`,
      html: adminHtmlTemplate,
      text: adminTextVersion,
      headers: enhancedHeaders
    };
    
    // User confirmation email
    const userMailOptions = {
      from: {
        name: 'Device Decode',
        address: fromEmail
      },
      to: body.email,
      subject: '✨ Thank You - We\'ll Contact You Soon',
      html: userHtmlTemplate,
      text: userTextVersion,
      headers: enhancedHeaders
    };
    
    // Send both emails
    const adminEmailResult = await transporter.sendMail(adminMailOptions);
    const userEmailResult = await transporter.sendMail(userMailOptions);
    
    console.log('Admin email sent:', adminEmailResult.messageId);
    console.log('User email sent:', userEmailResult.messageId);
    
    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Your submission has been received successfully',
        adminEmailId: adminEmailResult.messageId,
        userEmailId: userEmailResult.messageId
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Write for us submission error:', error);
    
    // Return error response
    return new Response(
      JSON.stringify({
        error: 'Failed to submit. Please try again later.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}