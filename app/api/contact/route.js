import nodemailer from 'nodemailer';
import { verifyRecaptcha } from '@/lib/recaptcha';

// Base URL for assets - update to your actual domain in production
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

export async function POST(request) {
  try {
    // Parse the incoming request body
    const body = await request.json();
    
    // Validate required fields
    if (!body.name || !body.email || !body.subject || !body.message) {
      return new Response(
        JSON.stringify({ error: 'All fields are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const hostnames = ['devicedecode.com', 'www.devicedecode.com'];
    if (process.env.NODE_ENV !== 'production') hostnames.push('localhost');
    const verified = await verifyRecaptcha(body.captchaToken, { action: 'contact', hostnames });
    if (!verified) {
      return new Response(
        JSON.stringify({ error: 'Security verification failed. Please try again.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Email configuration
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
      'X-Entity-Ref-ID': `device-decode-${Date.now()}`,
      'List-Unsubscribe': `<mailto:${fromEmail}>`,
      'Precedence': 'bulk',
      'X-Auto-Response-Suppress': 'OOF, AutoReply'
    };
    
    // Logo URL for email templates
    const logoUrl = `${BASE_URL}/3.png`;
    
    // HTML email template for the admin
    const adminHtmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Contact Form Submission</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
        
        body { 
          font-family: 'Poppins', Arial, sans-serif; 
          line-height: 1.6; 
          color: #333; 
          max-width: 650px; 
          margin: 0 auto; 
          padding: 0; 
          background-color: #f5f7fa;
        }
        .email-container { 
          border-radius: 12px; 
          overflow: hidden; 
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          margin: 20px;
          background-color: #ffffff;
        }
        .email-header { 
          background: linear-gradient(135deg, #1e3a8a, #3b82f6); 
          padding: 25px 20px; 
          text-align: center; 
        }
        .brand-container {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 5px;
        }
        .email-header img { 
          max-height: 50px; 
          margin-right: 15px;
        }
        .brand-name {
          color: white;
          font-size: 28px;
          font-weight: 700;
          letter-spacing: 0.5px;
          margin: 0;
          text-shadow: 1px 1px 3px rgba(0,0,0,0.2);
        }
        .email-body { 
          padding: 30px 25px; 
          background-color: #ffffff; 
        }
        .email-footer { 
          background-color: #f0f4f8; 
          padding: 20px; 
          text-align: center; 
          font-size: 13px; 
          color: #64748b; 
        }
        h1 { 
          color: #1e40af; 
          font-size: 24px; 
          font-weight: 600;
          margin-top: 0; 
          margin-bottom: 25px;
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 10px;
        }
        .field { 
          margin-bottom: 20px; 
        }
        .field-label { 
          font-weight: 600; 
          color: #334155; 
          margin-bottom: 5px;
          display: block;
        }
        .field-value {
          color: #475569;
        }
        .message-content { 
          background-color: #f8fafc; 
          padding: 15px; 
          border-radius: 8px; 
          margin-top: 5px; 
          white-space: pre-line; 
          border-left: 4px solid #3b82f6;
        }
        .divider { 
          height: 1px; 
          background-color: #e5e7eb; 
          margin: 25px 0; 
        }
        .timestamp {
          font-style: italic;
          color: #64748b;
          font-size: 14px;
        }
        .copyright {
          margin-top: 15px;
          font-weight: 500;
        }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <div class="brand-container">
            <img src="${logoUrl}" alt="Device Decode Logo">
            <h2 class="brand-name">Device Decode</h2>
          </div>
        </div>
        <div class="email-body">
          <h1>New Contact Form Submission</h1>
          
          <div class="field">
            <div class="field-label">Name:</div> 
            <div class="field-value">${body.name}</div>
          </div>
          
          <div class="field">
            <div class="field-label">Email:</div> 
            <div class="field-value">${body.email}</div>
          </div>
          
          <div class="field">
            <div class="field-label">Subject:</div> 
            <div class="field-value">${body.subject}</div>
          </div>
          
          <div class="field">
            <div class="field-label">Message:</div>
            <div class="message-content">${body.message.replace(/\n/g, '<br>')}</div>
          </div>
          
          <div class="divider"></div>
          
          <p class="timestamp">Received: ${new Date().toLocaleString()}</p>
        </div>
        <div class="email-footer">
          <p class="copyright">© ${new Date().getFullYear()} Device Decode. All rights reserved.</p>
          <p>This is an automated message from the Device Decode contact system.</p>
        </div>
      </div>
    </body>
    </html>
    `;
    
    // HTML email template for the user confirmation
    const userHtmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Thank You for Contacting Device Decode</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
        
        body { 
          font-family: 'Poppins', Arial, sans-serif; 
          line-height: 1.6; 
          color: #333; 
          max-width: 650px; 
          margin: 0 auto; 
          padding: 0;
          background-color: #f5f7fa; 
        }
        .email-container { 
          border-radius: 12px; 
          overflow: hidden;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          margin: 20px;
          background-color: #ffffff;
        }
        .email-header { 
          background: linear-gradient(135deg, #1e3a8a, #3b82f6); 
          padding: 25px 20px; 
          text-align: center; 
        }
        .brand-container {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 5px;
        }
        .email-header img { 
          max-height: 50px; 
          margin-right: 15px;
        }
        .brand-name {
          color: white;
          font-size: 28px;
          font-weight: 700;
          letter-spacing: 0.5px;
          margin: 0;
          text-shadow: 1px 1px 3px rgba(0,0,0,0.2);
        }
        .email-body { 
          padding: 30px 25px; 
          background-color: #ffffff; 
        }
        .email-footer { 
          background-color: #f0f4f8; 
          padding: 20px; 
          text-align: center; 
          font-size: 13px; 
          color: #64748b; 
        }
        h1 { 
          color: #1e40af; 
          font-size: 26px; 
          font-weight: 600;
          margin-top: 0; 
          margin-bottom: 25px;
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 10px;
        }
        p { 
          margin-bottom: 18px; 
          color: #475569;
        }
        .greeting {
          font-size: 18px;
          font-weight: 500;
          color: #1e3a8a;
        }
        .message-summary { 
          background-color: #f8fafc; 
          padding: 15px; 
          border-radius: 8px; 
          margin: 25px 0; 
          font-style: italic;
          border-left: 4px solid #3b82f6;
        }
        .social-links { 
          margin: 25px 0; 
          text-align: center; 
        }
        .social-links a { 
          display: inline-block; 
          margin: 0 10px; 
          color: #3b82f6; 
          text-decoration: none; 
        }
        .cta-button { 
          display: inline-block; 
      
          color: #2563eb; 
          text-decoration: none; 
          padding: 12px 25px; 
          border-radius: 6px; 
          margin: 25px 0;
          font-weight: 500;
          letter-spacing: 0.5px;
          box-shadow: 0 2px 5px rgba(37, 99, 235, 0.3);
          transition: all 0.3s ease;
        }
        .cta-button:hover {
          background-color: #444548FF;
          color: white;
          box-shadow: 0 4px 8px rgba(37, 99, 235, 0.4);
        }
        .signature {
          margin-top: 30px;
        }
        .team-name {
          font-weight: 600;
          color: #1e3a8a;
        }
        .copyright {
          margin-top: 15px;
          font-weight: 500;
        }
        .button-container {
          text-align: center;
          margin: 30px 0;
        }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <div class="brand-container">
            <img src="${logoUrl}" alt="Device Decode Logo">
            <h2 class="brand-name">Device Decode</h2>
          </div>
        </div>
        <div class="email-body">
          <h1>Thank You for Contacting Us!</h1>
          
          <p class="greeting">Dear ${body.name},</p>
          
          <p>Thank you for reaching out to Device Decode. We have received your message and will get back to you as soon as possible.</p>
          
          <div class="message-summary">
            <strong>Subject:</strong> ${body.subject}<br><br>
            <strong>Message:</strong> ${body.message.substring(0, 100)}${body.message.length > 100 ? '...' : ''}
          </div>
          
          <p>While you wait for our response, feel free to explore our latest tech reviews and insights on our website.</p>
          
          <div class="button-container">
            <a href="${BASE_URL}" class="cta-button">Visit Device Decode</a>
          </div>
          
          <p>We appreciate your interest in Device Decode and look forward to assisting you.</p>
          
          <p class="signature">Best regards,<br><span class="team-name">The Device Decode Team</span></p>
          
        </div>
        <div class="email-footer">
          <p class="copyright">© ${new Date().getFullYear()} Device Decode. All rights reserved.</p>
          <p>If you didn't submit this contact form, please disregard this email.</p>
        </div>
      </div>
    </body>
    </html>
    `;
    
    // Plain text versions for clients that don't support HTML
    const adminTextVersion = `
New Contact Form Submission

Name: ${body.name}
Email: ${body.email}
Subject: ${body.subject}

Message:
${body.message}

Date: ${new Date().toLocaleString()}

This is an automated message from the Device Decode contact system.
© ${new Date().getFullYear()} Device Decode. All rights reserved.
    `;
    
    const userTextVersion = `
Thank You for Contacting Device Decode

Dear ${body.name},

Thank you for reaching out to Device Decode. We have received your message and will get back to you as soon as possible.

Subject: ${body.subject}
Message: ${body.message.substring(0, 100)}${body.message.length > 100 ? '...' : ''}

While you wait for our response, feel free to explore our latest tech reviews and insights on our website: ${BASE_URL}

We appreciate your interest in Device Decode and look forward to assisting you.

Best regards,
The Device Decode Team

© ${new Date().getFullYear()} Device Decode. All rights reserved.
If you didn't submit this contact form, please disregard this email.
    `;
    
    // Admin notification email
    const adminMailOptions = {
      from: {
        name: 'Device Decode',
        address: fromEmail
      },
      to: toEmail,
      subject: `New Contact Form: ${body.subject}`,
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
      subject: 'Thank You for Contacting Device Decode',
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
        message: 'Your message has been sent successfully',
        adminEmailId: adminEmailResult.messageId,
        userEmailId: userEmailResult.messageId
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Contact form submission error:', error);
    
    // Return error response with appropriate details
    return new Response(
      JSON.stringify({
        error: 'Failed to send message. Please try again later.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}