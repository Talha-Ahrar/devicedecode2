import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { hash } from 'bcryptjs';
import { GET as verify } from '../../../../auth/verify/route';
import nodemailer from 'nodemailer';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

/**
 * Sends an account update notification email to the user.
 */
async function sendUpdateEmail(userData, customEmail) {
    if (!userData.isGuestPost) {
        console.log(`Email skipped: User ${userData.email} is not a guest.`);
        return false;
    }

    if (!customEmail) {
        console.log(`Email skipped: Admin did not choose to send an update notification for user ${userData.email}.`);
        return false;
    }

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

        const subject = customEmail?.subject?.trim() || 'Your Device Decode Account Has Been Updated';
        const customMessage = customEmail?.message?.trim() || 'Your account settings have been updated by an administrator.';
        const currentQuota = userData.articleQuota || {};

        // Build article limits HTML table
        const renderLimits = () => {
            let rows = [];

            if (currentQuota.news?.allowed > 0) {
                const remaining = currentQuota.news.allowed - (currentQuota.news.used || 0);
                rows.push(`<tr><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;color:#374151;">News Articles</td><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;color:#7c3aed;">${remaining} / ${currentQuota.news.allowed}</td></tr>`);
            }
            if (currentQuota.articles?.allowed > 0) {
                const remaining = currentQuota.articles.allowed - (currentQuota.articles.used || 0);
                rows.push(`<tr><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;color:#374151;">Articles</td><td style="padding:10px 15px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;color:#7c3aed;">${remaining} / ${currentQuota.articles.allowed}</td></tr>`);
            }
            if (currentQuota.gadget?.allowed > 0) {
                const remaining = currentQuota.gadget.allowed - (currentQuota.gadget.used || 0);
                rows.push(`<tr><td style="padding:10px 15px;color:#374151;">Gadget Reviews</td><td style="padding:10px 15px;text-align:center;font-weight:700;color:#7c3aed;">${remaining} / ${currentQuota.gadget.allowed}</td></tr>`);
            }

            if (rows.length === 0) return '';

            return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:25px 0;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
<tr style="background:#7c3aed;">
<td style="padding:12px 15px;color:#ffffff;font-weight:600;">Content Type</td>
<td style="padding:12px 15px;color:#ffffff;font-weight:600;text-align:center;">Remaining / Total</td>
</tr>
${rows.join('')}
</table>`;
        };

        const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Account Update - Device Decode</title>
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;font-size:15px;line-height:1.6;color:#1f2937;background-color:#f3f4f6;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6;padding:40px 20px;">
<tr>
<td align="center">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;">
<tr>
<td style="background:linear-gradient(135deg,#1e40af 0%,#3b82f6 100%);padding:35px 40px;text-align:center;">
<h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">Device Decode</h1>
<p style="margin:6px 0 0;color:#bfdbfe;font-size:13px;font-weight:400;">Account Update</p>
</td>
</tr>
<tr>
<td style="padding:35px 40px;">
<h2 style="margin:0 0 20px;color:#1e40af;font-size:20px;font-weight:600;">Hello, ${userData.FullName}!</h2>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 25px;">
<tr>
<td style="padding:18px 22px;">
<p style="margin:0;color:#1e40af;font-size:14px;">${customMessage}</p>
</td>
</tr>
</table>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;">
<tr>
<td style="padding:0;">
<p style="margin:0 0 8px;color:#6b7280;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Account Status</p>
<span style="display:inline-block;padding:6px 14px;border-radius:20px;font-size:13px;font-weight:600;${userData.isActive ? 'background-color:#d1fae5;color:#065f46;' : 'background-color:#fee2e2;color:#991b1b;'}">${userData.isActive ? 'Active' : 'Inactive'}</span>
</td>
</tr>
</table>
${renderLimits()}
<p style="margin:25px 0 0;color:#6b7280;font-size:14px;">If you have any questions about these changes, please contact our support team.</p>
<p style="margin:20px 0 0;color:#374151;font-size:14px;">Best regards,<br><strong>The Device Decode Team</strong></p>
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
            subject: subject,
            html: htmlTemplate
        });

        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
}

export async function PUT(request, { params }) {
    try {
        const isAuthenticated = await verify(request);
        if (!isAuthenticated) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;

        if (!ObjectId.isValid(id)) {
             return NextResponse.json({ error: 'Invalid User ID' }, { status: 400 });
        }

        const {
            username,
            FullName,
            email,
            password,
            isActive,
            routes,
            isGuestPost,
            articleLimits,
            customEmail
        } = await request.json();

        if (!username || !FullName || !email || !routes) {
            return NextResponse.json({ error: 'Username, Full Name, Email, and Routes are required' }, { status: 400 });
        }

        const db = await connectDB();

        const userExists = await db.collection('usersadmin').findOne({ _id: new ObjectId(id) });
        if (!userExists) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const existingUser = await db.collection('usersadmin').findOne({
            $and: [
                { _id: { $ne: new ObjectId(id) } },
                { $or: [{ email }, { username }] }
            ]
        });

        if (existingUser) {
            return NextResponse.json(
                { error: existingUser.email === email ? 'Email already taken by another user' : 'Username already taken by another user' },
                { status: 400 }
            );
        }

        const validRoutes = ['news', 'articles', 'gadget', 'mobiles'];
        const invalidRoutes = routes.filter(route => !validRoutes.includes(route));
        if (invalidRoutes.length > 0) {
            return NextResponse.json({ error: 'Invalid routes specified' }, { status: 400 });
        }

        const updateData = {
            username,
            FullName,
            email,
            isActive,
            routes,
            isGuestPost: isGuestPost || false,
            lastModified: new Date()
        };

        if (password) {
            updateData.password = await hash(password, 12);
        }

        if (isGuestPost && articleLimits) {
            const currentQuotas = userExists.articleQuota || {};

            updateData.articleQuota = {
                news: {
                    allowed: articleLimits.news || 0,
                    used: currentQuotas?.news?.used || 0
                },
                articles: {
                    allowed: articleLimits.articles || 0,
                    used: currentQuotas?.articles?.used || 0
                },
                gadget: {
                    allowed: articleLimits.gadget || 0,
                    used: currentQuotas?.gadget?.used || 0
                }
            };
        }

        let updateQuery = { $set: updateData };

        const fieldsToRemove = {};
        if (!isGuestPost) {
            fieldsToRemove.articleQuota = '';
            fieldsToRemove.articleLimits = '';
        } else if (isGuestPost && articleLimits) {
            fieldsToRemove.articleLimits = '';
        }

        if (Object.keys(fieldsToRemove).length > 0) {
            updateQuery.$unset = fieldsToRemove;
        }

        console.log('Update query:', JSON.stringify(updateQuery, null, 2));

        const result = await db.collection('usersadmin').updateOne(
            { _id: new ObjectId(id) },
            updateQuery
        );

        console.log('Update result:', result);

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const updatedUser = await db.collection('usersadmin').findOne(
            { _id: new ObjectId(id) },
            { projection: { password: 0 } }
        );

        if (updatedUser.isGuestPost) {
            await sendUpdateEmail(updatedUser, customEmail);
        }

        return NextResponse.json(
            { message: 'User updated successfully', user: updatedUser },
            { status: 200 }
        );

    } catch (error) {
        console.error('Update user error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            details: error.message
        }, { status: 500 });
    }
}
