import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { hash } from 'bcryptjs';
import { GET as verify } from '../../../auth/verify/route';
import nodemailer from 'nodemailer';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

async function sendWelcomeEmail(userData) {
  try {
    const transporter = nodemailer.createTransport({
      host: 'premium210.web-hosting.com',
      port: 465,
      secure: true,
      auth: {
        user: 'webmail@devicedecode.com',
        pass: process.env.EMAIL_PASSWORD
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Build article limits HTML table
    const renderLimits = () => {
      if (!userData.isGuestPost || !userData.articleQuota) return '';

      const limits = userData.articleQuota;
      let rows = [];

      if (limits.news?.allowed > 0) {
        rows.push(`<tr><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;color:#374151;">News Articles</td><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;color:#7c3aed;">${limits.news.allowed}</td></tr>`);
      }
      if (limits.articles?.allowed > 0) {
        rows.push(`<tr><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;color:#374151;">Articles</td><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;color:#7c3aed;">${limits.articles.allowed}</td></tr>`);
      }
      if (limits.gadget?.allowed > 0) {
        rows.push(`<tr><td style="padding:10px 15px;color:#374151;">Gadget Reviews</td><td style="padding:10px 15px;text-align:center;font-weight:700;color:#7c3aed;">${limits.gadget.allowed}</td></tr>`);
      }

      if (rows.length === 0) return '';

      return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:25px 0;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
<tr style="background:#7c3aed;">
<td style="padding:12px 15px;color:#ffffff;font-weight:600;">Content Type</td>
<td style="padding:12px 15px;color:#ffffff;font-weight:600;text-align:center;">Allowed Posts</td>
</tr>
${rows.join('')}
</table>`;
    };

    const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Welcome to Device Decode</title>
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;font-size:15px;line-height:1.6;color:#1f2937;background-color:#f3f4f6;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6;padding:40px 20px;">
<tr>
<td align="center">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;">
<tr>
<td style="background:linear-gradient(135deg,#1e40af 0%,#3b82f6 100%);padding:35px 40px;text-align:center;">
<h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">Device Decode</h1>
<p style="margin:6px 0 0;color:#bfdbfe;font-size:13px;font-weight:400;">Guest Author Portal</p>
</td>
</tr>
<tr>
<td style="padding:35px 40px;">
<h2 style="margin:0 0 20px;color:#1e40af;font-size:20px;font-weight:600;">Welcome, ${userData.FullName}!</h2>
<p style="margin:0 0 25px;color:#4b5563;">Your <strong style="color:#1e40af;">${userData.isGuestPost ? 'Guest Author' : 'Admin'}</strong> account has been successfully created. Below are your login credentials:</p>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
<tr>
<td style="padding:20px 25px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0">
<tr>
<td style="padding:8px 0;color:#64748b;font-size:13px;width:90px;">Username</td>
<td style="padding:8px 0;color:#0f172a;font-weight:600;font-size:15px;">${userData.username}</td>
</tr>
<tr>
<td style="padding:8px 0;color:#64748b;font-size:13px;">Password</td>
<td style="padding:8px 0;color:#0f172a;font-weight:600;font-size:15px;">${userData.password}</td>
</tr>
<tr>
<td style="padding:8px 0;color:#64748b;font-size:13px;">Email</td>
<td style="padding:8px 0;color:#0f172a;font-weight:600;font-size:15px;">${userData.email}</td>
</tr>
</table>
</td>
</tr>
</table>
${renderLimits()}
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0;">
<tr>
<td align="center">
<a href="https://www.devicedecode.com/userlogin" style="display:inline-block;background-color:#3b82f6;color:#ffffff;padding:14px 35px;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px;">Login to Your Account</a>
</td>
</tr>
</table>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fef3c7;border-radius:6px;">
<tr>
<td style="padding:14px 18px;">
<p style="margin:0;color:#92400e;font-size:13px;"><strong>Security Tip:</strong> Please change your password after your first login for security.</p>
</td>
</tr>
</table>
<p style="margin:25px 0 0;color:#6b7280;font-size:14px;">If you have any questions, feel free to contact our support team.</p>
</td>
</tr>
<tr>
<td style="padding:25px 40px;background-color:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
<p style="margin:0;color:#9ca3af;font-size:12px;">&copy; ${new Date().getFullYear()} Device Decode. All rights reserved.</p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;

    await transporter.sendMail({
      from: {
        name: 'Device Decode',
        address: 'webmail@devicedecode.com'
      },
      to: userData.email,
      subject: `Welcome to Device Decode - Your ${userData.isGuestPost ? 'Guest Author' : 'Admin'} Account`,
      html: htmlTemplate
    });

    return true;
  } catch (error) {
    console.error('Email sending error:', error);
    return false;
  }
}

export async function POST(request) {
  try {
    const isAuthenticated = await verify(request);
    if (!isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { username, FullName, email, password, isActive, routes, isGuestPost, articleLimits } = await request.json();

    if (!username || !FullName || !email || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const db = await connectDB();

    const existingUser = await db.collection('usersadmin').findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return NextResponse.json(
        { error: existingUser.email === email ? 'Email already exists' : 'Username already exists' },
        { status: 400 }
      );
    }

    const validRoutes = ['news', 'articles', 'gadget', 'mobiles'];
    const invalidRoutes = routes.filter(route => !validRoutes.includes(route));
    if (invalidRoutes.length > 0) {
      return NextResponse.json({ error: 'Invalid routes specified' }, { status: 400 });
    }

    if (isGuestPost && routes.includes('mobiles')) {
        return NextResponse.json({ error: 'Guest users cannot be assigned "mobiles" route' }, { status: 400 });
    }

    const hashedPassword = await hash(password, 12);

    let articleQuota = {};

    if (isGuestPost) {
        const initialLimits = articleLimits || {};

        articleQuota = {
            news: { allowed: parseInt(initialLimits.news) || 0, used: 0 },
            articles: { allowed: parseInt(initialLimits.articles) || 0, used: 0 },
            gadget: { allowed: parseInt(initialLimits.gadget) || 0, used: 0 }
        };
    }

    const newUser = {
      username,
      FullName,
      email,
      password: hashedPassword,
      isActive,
      routes,
      isGuestPost: isGuestPost || false,
      ...(isGuestPost && { articleQuota }),
      createdAt: new Date(),
      lastModified: new Date()
    };

    await db.collection('usersadmin').insertOne(newUser);

    await sendWelcomeEmail({
      ...newUser,
      password: password,
      articleQuota: isGuestPost ? articleQuota : undefined
    });

    const { password: _, ...userWithoutPassword } = newUser;
    return NextResponse.json(
      { message: 'User created successfully', user: userWithoutPassword },
      { status: 201 }
    );

  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
