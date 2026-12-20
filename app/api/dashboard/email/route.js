import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { connectDB } from '@/lib/mongodb';
import {
  EmailCredentialsConfigurationError,
  decryptPassword, encryptPassword, normalizeContacts, normalizeEmail, personalize, validateTemplate,
} from '@/lib/emailCampaigns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function authorize(request, write = false) {
  if (write) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    let originUrl;
    try { originUrl = new URL(origin); } catch { throw new RequestError('Invalid request origin', 403); }
    if (!['http:', 'https:'].includes(originUrl.protocol)) throw new RequestError('Invalid request origin', 403);
    const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
    if (!host || (originUrl.host !== host && originUrl.origin !== publicOrigin)) {
      throw new RequestError('Invalid request origin', 403);
    }
  }
  const token = request.cookies.get('token')?.value;
  if (!token) throw new RequestError('Unauthorized', 401);
  let user;
  try { user = verify(token, process.env.JWT_SECRET); } catch { throw new RequestError('Unauthorized', 401); }
  if (user.role !== 'admin' || !ObjectId.isValid(user.userId)) throw new RequestError('Forbidden', 403);
  const db = await connectDB();
  const admin = await db.collection('xadmins').findOne({ _id: new ObjectId(user.userId), role: 'admin' });
  if (!admin || admin.isActive === false) throw new RequestError('Forbidden', 403);
  return db;
}

function id(value) {
  if (typeof value !== 'string' || !ObjectId.isValid(value)) throw new RequestError('Invalid ID');
  return new ObjectId(value);
}

function fail(error) {
  if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof EmailCredentialsConfigurationError) {
    console.error('Email credentials encryption is not configured correctly.');
    return NextResponse.json({
      error: 'Set a valid EMAIL_CREDENTIALS_KEY on the server and restart the app.',
    }, { status: 503 });
  }
  console.error('Email management error:', error);
  return NextResponse.json({ error: 'Email management failed. Check server logs.' }, { status: 500 });
}

function inputError(action) {
  try { return action(); } catch (error) { throw new RequestError(error.message); }
}

async function getCampaign(db, campaignId) {
  const campaign = await db.collection('email_campaigns').findOne({ _id: id(campaignId) });
  if (!campaign) throw new RequestError('Campaign not found', 404);
  return campaign;
}

async function reserveSendSlot(db) {
  const control = db.collection('email_send_control');
  try {
    await control.updateOne({ _id: 'smtp' },
      { $setOnInsert: { nextAllowedAt: new Date(0) } }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  const slot = await control.findOneAndUpdate(
    { _id: 'smtp', $expr: { $lte: ['$nextAllowedAt', '$$NOW'] } },
    [{ $set: { nextAllowedAt: { $add: ['$$NOW', 10000] } } }],
    { returnDocument: 'after' }
  );
  return !!slot;
}

function contactFilter(search, category) {
  if (typeof search !== 'string' || typeof category !== 'string' || search.length > 200 || category.length > 100) {
    throw new RequestError('Invalid search');
  }
  const filter = {};
  if (category) filter.categories = category;
  if (search.trim()) {
    const pattern = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['email', 'companyName', 'website'].map(field => ({ [field]: { $regex: pattern, $options: 'i' } }));
  }
  return filter;
}

async function listContacts(db, filter, historyFilter = '') {
  const historyMatches = {
    'no-attempts': { 'deliveryHistory.attemptCount': 0 },
    once: { 'deliveryHistory.acceptedCount': 1 },
    multiple: { 'deliveryHistory.acceptedCount': { $gte: 2 } },
    unconfirmed: { 'deliveryHistory.unconfirmedCount': { $gte: 1 } },
  };
  if (typeof historyFilter !== 'string' || (historyFilter && !Object.hasOwn(historyMatches, historyFilter))) {
    throw new RequestError('Invalid history filter');
  }
  if (historyFilter) {
    await db.collection('email_deliveries').createIndex({ email: 1 });
    const contacts = await db.collection('email_contacts').aggregate([
      { $match: filter },
      { $sort: { email: 1 } },
      { $lookup: {
        from: 'email_deliveries', localField: 'email', foreignField: 'email',
        pipeline: [{ $group: {
          _id: null,
          attemptCount: { $sum: 1 },
          acceptedCount: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
          unconfirmedCount: { $sum: { $cond: [{ $in: ['$status', ['sending', 'uncertain']] }, 1, 0] } },
          lastAttemptAt: { $max: '$updatedAt' },
        } }],
        as: 'deliveryHistory',
      } },
      { $set: { deliveryHistory: { $ifNull: [
        { $arrayElemAt: ['$deliveryHistory', 0] },
        { attemptCount: 0, acceptedCount: 0, unconfirmedCount: 0, lastAttemptAt: null },
      ] } } },
      { $match: historyMatches[historyFilter] },
      { $limit: 1001 },
    ]).toArray();
    return { contacts: contacts.slice(0, 1000), hasMore: contacts.length > 1000 };
  }
  const contacts = await db.collection('email_contacts').find(filter).sort({ email: 1 }).limit(1001).toArray();
  const visibleContacts = contacts.slice(0, 1000);
  const deliveries = db.collection('email_deliveries');
  let history = [];
  if (visibleContacts.length) {
    await deliveries.createIndex({ email: 1 });
    history = await deliveries.aggregate([
      { $match: { email: { $in: visibleContacts.map(contact => contact.email) } } },
      { $group: {
        _id: '$email',
        acceptedCount: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
        unconfirmedCount: { $sum: { $cond: [{ $in: ['$status', ['sending', 'uncertain']] }, 1, 0] } },
        lastAttemptAt: { $max: '$updatedAt' },
      } },
    ]).toArray();
  }
  const historyByEmail = new Map(history.map(item => [item._id, item]));
  return {
    contacts: visibleContacts.map(contact => {
      const item = historyByEmail.get(contact.email);
      return { ...contact, deliveryHistory: {
        acceptedCount: item?.acceptedCount || 0,
        unconfirmedCount: item?.unconfirmedCount || 0,
        lastAttemptAt: item?.lastAttemptAt || null,
      } };
    }),
    hasMore: contacts.length > 1000,
  };
}

export async function GET(request) {
  try {
    const db = await authorize(request);
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    if (action === 'overview') {
      const [settings, categories, templates, campaigns] = await Promise.all([
        db.collection('email_settings').findOne({ _id: 'smtp' }),
        db.collection('email_contacts').distinct('categories'),
        db.collection('email_templates').find({}).sort({ name: 1 }).toArray(),
        db.collection('email_campaigns').find({}, { projection: { recipients: 0, body: 0 } })
          .sort({ createdAt: -1 }).limit(100).toArray(),
      ]);
      return NextResponse.json({
        settings: { email: settings?.email || '', hasPassword: !!settings?.password },
        categories, templates, campaigns,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (action === 'contacts') {
      const filter = contactFilter(searchParams.get('search') || '', searchParams.get('category') || '');
      return NextResponse.json(await listContacts(db, filter, searchParams.get('history') || ''),
        { headers: { 'Cache-Control': 'no-store' } });
    }
    if (action === 'contactHistory') {
      const email = inputError(() => normalizeEmail(searchParams.get('email')));
      const deliveries = db.collection('email_deliveries');
      await deliveries.createIndex({ email: 1 });
      const records = await deliveries.find({ email }).sort({ updatedAt: -1 }).limit(101).toArray();
      const visible = records.slice(0, 100);
      const ids = [...new Set(visible.map(item => item.campaignId)
        .filter(value => typeof value === 'string' && ObjectId.isValid(value)))].map(value => new ObjectId(value));
      const campaigns = ids.length ? await db.collection('email_campaigns').find(
        { _id: { $in: ids } }, { projection: { name: 1, subject: 1, body: 1, recipients: 1 } }
      ).toArray() : [];
      const byId = new Map(campaigns.map(campaign => [campaign._id.toString(), campaign]));
      return NextResponse.json({
        history: visible.map(record => {
          const campaign = byId.get(record.campaignId);
          const recipient = campaign?.recipients?.find(item => item.email === email);
          return {
            id: record._id,
            campaignName: campaign?.name || 'Campaign unavailable',
            status: record.status,
            updatedAt: record.updatedAt,
            subject: recipient && typeof campaign.subject === 'string'
              ? personalize(campaign.subject, recipient) : null,
            body: recipient && typeof campaign.body === 'string'
              ? personalize(campaign.body, recipient) : null,
          };
        }),
        hasMore: records.length > 100,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (action === 'campaign') {
      const campaign = await getCampaign(db, searchParams.get('id'));
      const deliveryCollection = db.collection('email_deliveries');
      await deliveryCollection.createIndex({ campaignId: 1 });
      const deliveries = await deliveryCollection.find(
        { campaignId: campaign._id.toString() },
        { projection: { email: 1, status: 1, updatedAt: 1, error: 1 } }
      ).toArray();
      return NextResponse.json({ campaign, deliveries }, { headers: { 'Cache-Control': 'no-store' } });
    }
    throw new RequestError('Unknown action');
  } catch (error) { return fail(error); }
}

export async function POST(request) {
  try {
    const db = await authorize(request, true);
    const length = Number(request.headers.get('content-length') || 0);
    if (length > 2_000_000) throw new RequestError('Request is too large', 413);
    const raw = await request.text();
    if (raw.length > 2_000_000) throw new RequestError('Request is too large', 413);
    let data;
    try { data = JSON.parse(raw); } catch { throw new RequestError('Invalid JSON'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new RequestError('Invalid request');

    if (data.action === 'selectedContacts') {
      if (!Array.isArray(data.emails) || data.emails.length > 2000) throw new RequestError('Invalid contact selection');
      const filter = contactFilter(data.search || '', data.category || '');
      filter._id = { $in: inputError(() => [...new Set(data.emails.map(normalizeEmail))]) };
      return NextResponse.json(await listContacts(db, filter, data.history ?? ''), { headers: { 'Cache-Control': 'no-store' } });
    }
    if (data.action === 'settings') {
      const email = inputError(() => normalizeEmail(data.email));
      const existing = await db.collection('email_settings').findOne({ _id: 'smtp' });
      if (data.password !== undefined && typeof data.password !== 'string') throw new RequestError('Invalid password');
      if (data.password?.length > 1024) throw new RequestError('Invalid password');
      const password = data.password ? encryptPassword(data.password) : existing?.password;
      if (!password) throw new RequestError('Email password is required');
      if (existing && existing.email !== email && !data.password) {
        throw new RequestError('Enter the password when changing the sending email');
      }
      await db.collection('email_settings').updateOne({ _id: 'smtp' },
        { $set: { email, password, updatedAt: new Date() } }, { upsert: true });
      return NextResponse.json({ message: 'Sender settings saved' });
    }
    if (data.action === 'contacts') {
      const contacts = inputError(() => normalizeContacts(data.contacts, data.defaultCategory || ''));
      if (data.updateExisting !== undefined && typeof data.updateExisting !== 'boolean') {
        throw new RequestError('Invalid update mode');
      }
      const operations = contacts.map(contact => {
        const fields = { updatedAt: new Date() };
        if (contact.companyName) fields.companyName = contact.companyName;
        if (contact.website) fields.website = contact.website;
        const update = data.updateExisting ? {
          $set: fields,
          $setOnInsert: { email: contact.email, createdAt: new Date() },
          $addToSet: { categories: { $each: contact.categories } },
        } : {
          $setOnInsert: {
            email: contact.email, companyName: contact.companyName, website: contact.website,
            categories: contact.categories, createdAt: new Date(), updatedAt: new Date(),
          },
        };
        return { updateOne: {
          filter: { _id: contact.email },
          update,
          upsert: true,
        } };
      });
      const result = await db.collection('email_contacts').bulkWrite(operations, { ordered: true });
      const newEmails = Object.values(result.upsertedIds);
      return NextResponse.json({ message: `Processed ${contacts.length} unique contacts`,
        imported: contacts.length, added: result.upsertedCount,
        skipped: data.updateExisting ? 0 : data.contacts.length - result.upsertedCount,
        newEmails });
    }
    if (data.action === 'editContact') {
      const originalEmail = inputError(() => normalizeEmail(data.email));
      const [contact] = inputError(() => normalizeContacts([{
        email: originalEmail, companyName: data.companyName, website: data.website, category: data.category,
      }]));
      const result = await db.collection('email_contacts').updateOne({ _id: originalEmail }, {
        $set: { companyName: contact.companyName, website: contact.website,
          categories: contact.categories, updatedAt: new Date() },
      });
      if (!result.matchedCount) throw new RequestError('Contact not found', 404);
      return NextResponse.json({ message: 'Contact updated' });
    }
    if (data.action === 'template') {
      const template = inputError(() => validateTemplate(data));
      const collection = db.collection('email_templates');
      let templateId = data.id;
      if (data.id) {
        const result = await collection.updateOne({ _id: id(data.id) },
          { $set: { ...template, updatedAt: new Date() } });
        if (!result.matchedCount) throw new RequestError('Template not found', 404);
      } else {
        const result = await collection.insertOne({ ...template, createdAt: new Date(), updatedAt: new Date() });
        templateId = result.insertedId.toString();
      }
      return NextResponse.json({ message: 'Template saved', id: templateId });
    }
    if (data.action === 'createCampaign') {
      const template = inputError(() => validateTemplate(data));
      if (typeof data.category !== 'string' || data.category.length > 100) throw new RequestError('Invalid category');
      const filter = data.category ? { categories: data.category } : {};
      if (data.emails !== undefined) {
        if (!Array.isArray(data.emails) || !data.emails.length || data.emails.length > 1000) {
          throw new RequestError('Select between 1 and 1000 contacts');
        }
        filter._id = { $in: inputError(() => [...new Set(data.emails.map(normalizeEmail))]) };
      }
      const contacts = await db.collection('email_contacts').find(filter).limit(1001).toArray();
      if (!contacts.length) throw new RequestError('No contacts in this category');
      if (contacts.length > 1000) throw new RequestError('Select at most 1000 contacts');
      if (filter._id && contacts.length !== filter._id.$in.length) throw new RequestError('Some selected contacts do not match this category');
      const settings = await db.collection('email_settings').findOne({ _id: 'smtp' });
      if (!settings?.password) throw new RequestError('Save sender credentials first');
      const recipients = contacts.map(contact => ({
        email: contact.email, companyName: contact.companyName || '', website: contact.website || '',
      }));
      const campaign = { ...template, category: data.category, recipients, createdAt: new Date() };
      const result = await db.collection('email_campaigns').insertOne(campaign);
      return NextResponse.json({ id: result.insertedId.toString(), count: recipients.length });
    }
    if (data.action === 'syncCampaign') {
      const campaign = await getCampaign(db, data.id);
      const filter = campaign.category ? { categories: campaign.category } : {};
      if (data.emails !== undefined) {
        if (!Array.isArray(data.emails) || !data.emails.length || data.emails.length > 1000) {
          throw new RequestError('Select between 1 and 1000 contacts');
        }
        filter._id = { $in: inputError(() => [...new Set(data.emails.map(normalizeEmail))]) };
      } else {
        filter.createdAt = { $gte: campaign.createdAt };
      }
      const contacts = await db.collection('email_contacts').find(filter).limit(1001).toArray();
      if (filter._id && contacts.length !== filter._id.$in.length) throw new RequestError('Some selected contacts do not match the campaign category');
      const known = new Set(campaign.recipients.map(contact => contact.email));
      const added = contacts.filter(contact => !known.has(contact.email)).map(contact => ({
        email: contact.email, companyName: contact.companyName || '', website: contact.website || '',
      }));
      if (campaign.recipients.length + added.length > 1000 || contacts.length > 1000) {
        throw new RequestError('A campaign can contain at most 1000 contacts');
      }
      if (added.length) {
        const result = await db.collection('email_campaigns').updateOne(
          { _id: campaign._id, recipients: campaign.recipients },
          { $push: { recipients: { $each: added } } }
        );
        if (!result.matchedCount) throw new RequestError('Campaign changed; reload and try again', 409);
      }
      return NextResponse.json({ added: added.length });
    }
    if (data.action === 'retryUncertain') {
      const campaign = await getCampaign(db, data.id);
      const email = inputError(() => normalizeEmail(data.email));
      if (!campaign.recipients.some(contact => contact.email === email)) throw new RequestError('Recipient not found', 404);
      const result = await db.collection('email_deliveries').deleteOne({
        _id: `${campaign._id.toString()}:${email}`, status: 'uncertain',
      });
      if (!result.deletedCount) throw new RequestError('Only unconfirmed deliveries can be marked for retry', 409);
      return NextResponse.json({ message: 'Recipient marked pending after manual verification' });
    }
    if (data.action === 'send') {
      const campaign = await getCampaign(db, data.id);
      const email = inputError(() => normalizeEmail(data.email));
      const recipient = campaign.recipients.find(contact => contact.email === email);
      if (!recipient) throw new RequestError('Recipient is not in this campaign', 404);
      const settings = await db.collection('email_settings').findOne({ _id: 'smtp' });
      if (!settings?.email || !settings?.password) throw new RequestError('Sender credentials are missing');
      const host = process.env.EMAIL_HOST;
      const port = Number(process.env.EMAIL_PORT);
      if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('EMAIL_HOST and EMAIL_PORT must be configured');
      }
      const password = decryptPassword(settings.password);
      const deliveryId = `${campaign._id.toString()}:${email}`;
      const deliveries = db.collection('email_deliveries');
      if (await deliveries.findOne({ _id: deliveryId })) {
        return NextResponse.json({ status: 'already-attempted' }, { status: 409 });
      }
      if (!await reserveSendSlot(db)) {
        return NextResponse.json({ error: 'Please wait before sending the next email' },
          { status: 429, headers: { 'Retry-After': '10' } });
      }
      try {
        await deliveries.insertOne({ _id: deliveryId, campaignId: campaign._id.toString(),
          email, status: 'sending', updatedAt: new Date() });
      } catch (error) {
        if (error.code === 11000) return NextResponse.json({ status: 'already-attempted' }, { status: 409 });
        throw error;
      }
      try {
        const transporter = nodemailer.createTransport({
          host, port, secure: port === 465,
          requireTLS: port !== 465,
          connectionTimeout: 30000, greetingTimeout: 30000, socketTimeout: 60000,
          auth: { user: settings.email, pass: password },
        });
        const result = await transporter.sendMail({
          from: settings.email, to: email,
          subject: personalize(campaign.subject, recipient),
          text: personalize(campaign.body, recipient),
        });
        if (!result.accepted?.some(address => typeof address === 'string' && address.toLowerCase() === email) ||
            result.rejected?.length) throw new Error('SMTP did not accept the recipient');
        const saved = await deliveries.updateOne({ _id: deliveryId }, {
          $set: { status: 'sent', updatedAt: new Date(), messageId: result.messageId || '' },
        });
        if (!saved.matchedCount) throw new Error('Delivery record is missing');
        return NextResponse.json({ status: 'sent' });
      } catch (error) {
        console.error('Campaign delivery outcome uncertain:', error);
        await deliveries.updateOne({ _id: deliveryId }, {
          $set: { status: 'uncertain', updatedAt: new Date(), error: 'Delivery could not be confirmed' },
        });
        return NextResponse.json({ error: 'Delivery could not be confirmed. Check your mail server before resending.' },
          { status: 502 });
      }
    }
    throw new RequestError('Unknown action');
  } catch (error) { return fail(error); }
}
