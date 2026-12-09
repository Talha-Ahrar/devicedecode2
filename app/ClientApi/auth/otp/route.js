import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { hash, compare } from 'bcryptjs';
import nodemailer from 'nodemailer';
import crypto from 'crypto';

// Base URL for assets - update to your actual domain in production
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

// Email configuration
const host = 'premium210.web-hosting.com';
const port = 465;
const user = 'verify@devicedecode.com';
const fromEmail = 'verify@devicedecode.com';

// Create email transporter
const transporter = nodemailer.createTransport({
  host: host,
  port: port,
  secure: true,
  auth: {
    user: user,
    pass: process.env.EMAIL_PASSWORDVERIFY
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Function to generate 6-digit OTP
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

// Send OTP Email
async function sendOTPEmail(email, otp) {
  const logoUrl = `${BASE_URL}/3.png`;

  const htmlTemplate = `
  <!DOCTYPE html>
  <html>
  <head>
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
      .otp-code {
        background-color: #f8fafc;
        padding: 15px;
        border-radius: 8px;
        text-align: center;
        font-size: 24px;
        letter-spacing: 10px;
        color: #1e40af;
        font-weight: 600;
        margin: 20px 0;
        border: 1px solid #e5e7eb;
      }
      h1 { 
        color: #1e40af; 
        font-size: 24px; 
        font-weight: 600;
        margin-top: 0; 
        margin-bottom: 25px;
        text-align: center;
      }
      p { 
        text-align: center;
        color: #475569;
        margin-bottom: 20px;
      }
      .email-footer { 
        background-color: #f0f4f8; 
        padding: 20px; 
        text-align: center; 
        font-size: 13px; 
        color: #64748b; 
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
        <h1>Your Verification Code</h1>
        
        <p>To complete your registration, please use the following verification code:</p>
        
        <div class="otp-code">${otp}</div>
        
        <p>This code will expire in 10 minutes. Do not share this code with anyone.</p>
      </div>
      <div class="email-footer">
        <p>© ${new Date().getFullYear()} Device Decode. All rights reserved.</p>
        <p>If you did not request this code, please ignore this email.</p>
      </div>
    </div>
  </body>
  </html>
  `;

  const textVersion = `
Your Verification Code for Device Decode

Your 6-digit verification code is: ${otp}

This code will expire in 10 minutes. Do not share this code with anyone.

© ${new Date().getFullYear()} Device Decode. All rights reserved.
  `;

  await transporter.sendMail({
    from: {
      name: 'Device Decode',
      address: fromEmail
    },
    to: email,
    subject: 'Your Verification Code',
    html: htmlTemplate,
    text: textVersion
  });
}

// Generate and send OTP
export async function POST(request) {
  try {
    const { email } = await request.json();
    const db = await connectDB();

    // Check if email already exists
    const existingUser = await db.collection('clientuser').findOne({ email });
    if (existingUser) {
      return NextResponse.json({ message: 'Email already registered' }, { status: 400 });
    }

    // Generate OTP
    const otp = generateOTP();
    const hashedOTP = await hash(otp, 10);

    // Store OTP in database with expiration
    await db.collection('otpverification').insertOne({
      email,
      otp: hashedOTP,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    });

    // Send OTP via email
    await sendOTPEmail(email, otp);

    return NextResponse.json({ 
      message: 'OTP sent successfully',
      email: email
    }, { status: 200 });

  } catch (error) {
    console.error('OTP generation error:', error);
    return NextResponse.json({ 
      message: 'Failed to send OTP',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}

// Verify OTP
export async function PUT(request) {
  try {
    const { email, otp } = await request.json();
    const db = await connectDB();

    // Find the most recent OTP for this email
    const otpRecord = await db.collection('otpverification')
      .findOne({ 
        email, 
        expiresAt: { $gt: new Date() } 
      }, 
      { sort: { createdAt: -1 } }
    );

    if (!otpRecord) {
      return NextResponse.json({ message: 'OTP expired or not found' }, { status: 400 });
    }

    // Verify OTP
    const isOTPValid = await compare(otp, otpRecord.otp);
    
    if (!isOTPValid) {
      return NextResponse.json({ message: 'Invalid OTP' }, { status: 400 });
    }

    // Delete used OTP records for this email
    await db.collection('otpverification').deleteMany({ email });

    return NextResponse.json({ 
      message: 'OTP verified successfully',
      email: email,
      verified: true
    }, { status: 200 });

  } catch (error) {
    console.error('OTP verification error:', error);
    return NextResponse.json({ 
      message: 'Failed to verify OTP',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}