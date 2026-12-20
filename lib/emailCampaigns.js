import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export class EmailCredentialsConfigurationError extends Error {
  constructor() {
    super('EMAIL_CREDENTIALS_KEY must be a base64-encoded 32-byte key');
    this.name = 'EmailCredentialsConfigurationError';
  }
}

export function normalizeEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw new Error('Invalid email address');
  return email;
}

function text(value, maxLength, field, required = false) {
  if (typeof value !== 'string') throw new Error(`${field} must be text`);
  const result = value.trim();
  if ((required && !result) || result.length > maxLength) {
    throw new Error(`Invalid ${field}`);
  }
  return result;
}

export function normalizeContacts(rows, defaultCategory = '') {
  if (!Array.isArray(rows) || !rows.length || rows.length > 2000) {
    throw new Error('Import must contain between 1 and 2000 contacts');
  }
  const fallback = text(defaultCategory, 100, 'category');
  const contacts = new Map();
  rows.forEach((row, index) => {
    try {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Invalid row');
      const email = normalizeEmail(row.email);
      const companyName = text(row.companyName || '', 200, 'company name');
      if (/[\r\n]/.test(companyName)) throw new Error('Company name cannot contain line breaks');
      let website = text(row.website || '', 500, 'website');
      if (website) {
        const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(website) ? website : `https://${website}`);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
          throw new Error('Website must use http or https without credentials');
        }
        website = url.toString();
      }
      const categoryText = text(row.category || '', 500, 'category');
      const categories = [...new Set([fallback, ...categoryText.split(',')]
        .map(category => category.trim()).filter(Boolean))];
      if (categories.some(category => category.length > 100) || categories.length > 20) {
        throw new Error('Invalid categories');
      }
      const previous = contacts.get(email);
      contacts.set(email, {
        email,
        companyName: companyName || previous?.companyName || '',
        website: website || previous?.website || '',
        categories: [...new Set([...(previous?.categories || []), ...categories])],
      });
    } catch (error) {
      throw new Error(`Row ${index + 2}: ${error.message}`);
    }
  });
  return [...contacts.values()];
}

export function validateTemplate(input) {
  const name = text(input.name || '', 120, 'template name', true);
  const subject = text(input.subject || '', 300, 'subject', true);
  const body = text(input.body || '', 30000, 'message', true);
  if (/[\r\n]/.test(subject)) throw new Error('Subject cannot contain line breaks');
  return { name, subject, body };
}

export function personalize(template, contact) {
  const values = {
    companyName: contact.companyName || '',
    website: contact.website || '',
    email: contact.email,
  };
  return template.replace(/\{\{\s*(companyName|website|email)\s*\}\}/g,
    (_, key) => values[key]);
}

function encryptionKey() {
  const value = process.env.EMAIL_CREDENTIALS_KEY;
  if (!value || !/^[A-Za-z0-9+/]{43}=$/.test(value)) {
    throw new EmailCredentialsConfigurationError();
  }
  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) throw new EmailCredentialsConfigurationError();
  return key;
}

export function encryptPassword(password) {
  if (typeof password !== 'string' || !password || password.length > 1024) {
    throw new Error('A valid email password is required');
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

export function decryptPassword(encrypted) {
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(encrypted.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(encrypted.tag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
