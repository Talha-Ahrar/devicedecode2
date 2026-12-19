'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const EMPTY_DRAFT = { name: '', subject: '', body: '' };
const inputClass = 'w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const buttonClass = 'rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
const cardClass = 'rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm';

async function api(action, data) {
  const url = data === undefined ? `/api/dashboard/email?action=${action}` : '/api/dashboard/email';
  const response = await fetch(url, data === undefined ? {
    cache: 'no-store',
  } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return result;
}

function field(row, ...names) {
  const keys = Object.keys(row);
  for (const name of names) {
    const key = keys.find(item => item.toLowerCase().replace(/[^a-z0-9]/g, '') === name);
    if (key !== undefined && row[key] != null) return String(row[key]).trim();
  }
  return '';
}

export default function EmailManagement() {
  const [overview, setOverview] = useState({ settings: {}, categories: [], templates: [], campaigns: [] });
  const [contacts, setContacts] = useState([]);
  const [contactsHasMore, setContactsHasMore] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [sender, setSender] = useState({ email: '', password: '' });
  const [contact, setContact] = useState({ email: '', companyName: '', website: '', category: '' });
  const [defaultCategory, setDefaultCategory] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [campaignName, setCampaignName] = useState('');
  const [category, setCategory] = useState('');
  const [campaignData, setCampaignData] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const pause = useRef(false);
  const contactsRequest = useRef(0);

  const refresh = useCallback(async () => {
    const data = await api('overview');
    setOverview(data);
    return data;
  }, []);

  const refreshCampaign = useCallback(async id => {
    const data = await api(`campaign&id=${encodeURIComponent(id)}`);
    setCampaignData(data);
    return data;
  }, []);

  const refreshContacts = useCallback(async () => {
    const requestId = ++contactsRequest.current;
    const data = await api(`contacts&search=${encodeURIComponent(contactSearch)}&category=${encodeURIComponent(category)}`);
    if (requestId === contactsRequest.current) {
      setContacts(data.contacts);
      setContactsHasMore(data.hasMore);
    }
  }, [contactSearch, category]);

  useEffect(() => {
    refresh().then(data => setSender({ email: data.settings.email || '', password: '' }))
      .catch(err => setError(err.message));
  }, [refresh]);

  useEffect(() => () => { pause.current = true; }, []);

  useEffect(() => {
    let active = true;
    const requestCounter = contactsRequest;
    const timer = setTimeout(() => {
      refreshContacts().catch(err => { if (active) setError(err.message); });
    }, 250);
    return () => { active = false; clearTimeout(timer); requestCounter.current++; };
  }, [refreshContacts]);

  const categories = useMemo(() => overview.categories.filter(item =>
    item.toLowerCase().includes(categorySearch.trim().toLowerCase()))
    .sort((a, b) => a.localeCompare(b)), [overview.categories, categorySearch]);
  const statuses = useMemo(() => new Map((campaignData?.deliveries || [])
    .map(delivery => [delivery.email, delivery.status])), [campaignData]);
  const pending = campaignData?.campaign.recipients.filter(item => !statuses.has(item.email)) || [];
  const sentCount = campaignData?.deliveries.filter(item => item.status === 'sent').length || 0;
  const unresolvedCount = campaignData?.deliveries.filter(item => item.status !== 'sent').length || 0;

  async function run(task) {
    setBusy(true);
    setError('');
    setNotice('');
    try { await task(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  async function downloadFormat() {
    await run(async () => {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet([
        ['Email', 'Company Name', 'Website', 'Category'],
      ]);
      XLSX.utils.book_append_sheet(workbook, sheet, 'Contacts');
      XLSX.writeFile(workbook, 'email-contacts-template.xlsx');
    });
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await run(async () => {
      if (file.size > 2_000_000) throw new Error('Excel file must be 2 MB or smaller');
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
      if (!workbook.SheetNames.length) throw new Error('The workbook has no sheets');
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
      if (!rows.length) throw new Error('The first sheet has no contacts');
      const contacts = rows.map(row => ({
        email: field(row, 'email', 'emailaddress'),
        companyName: field(row, 'companyname', 'company'),
        website: field(row, 'website', 'websitelink'),
        category: field(row, 'category', 'categories'),
      }));
      const result = await api('contacts', { contacts, defaultCategory });
      await refresh();
      await refreshContacts();
      setNotice(`${result.added} new contacts added; ${result.skipped} duplicate rows skipped without changes.`);
    });
  }

  async function sendPending() {
    if (!campaignData || !pending.length) return;
    if (!window.confirm(`Send to ${pending.length} pending recipients in this campaign?`)) return;
    setSending(true);
    setError('');
    setNotice('');
    pause.current = false;
    const id = campaignData.campaign._id;
    let sent = 0;
    try {
      for (const recipient of pending) {
        if (pause.current) break;
        let status = 'sent';
        try {
          await api('send', { id, email: recipient.email });
          sent++;
        } catch (err) {
          if (err.status !== 409) throw new Error(`${recipient.email}: ${err.message}`);
          status = 'sending';
        }
        setCampaignData(current => current?.campaign._id === id ? {
          ...current,
          deliveries: [...current.deliveries.filter(item => item.email !== recipient.email),
            { email: recipient.email, status }],
        } : current);
      }
      setNotice(`SMTP accepted ${sent} emails in this run.${pause.current ? ' Sending paused.' : ''}`);
    } catch (err) {
      setError(`${err.message} Sending stopped; check campaign status before continuing.`);
    } finally {
      try { await refreshCampaign(id); } catch (err) { setError(`Could not refresh campaign: ${err.message}`); }
      setSending(false);
    }
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">Email campaigns</h1>
        <p className="mt-1 text-sm text-slate-500">Import company contacts, personalize messages and track each campaign.</p>
      </div>
      {error && <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">{notice}</div>}

      <section className={cardClass}>
        <h2 className="mb-3 text-lg font-semibold">Sending account</h2>
        <p className="mb-3 text-sm text-slate-600">SMTP host and port come from the server environment. The password is encrypted in the database; leave it blank to keep it unchanged.</p>
        <form className="grid gap-3 md:grid-cols-3" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const result = await api('settings', sender);
            setSender(current => ({ ...current, password: '' }));
            await refresh();
            setNotice(result.message);
          });
        }}>
          <label className="text-sm">Sending email<input className={inputClass} type="email" required value={sender.email}
            onChange={event => setSender({ ...sender, email: event.target.value })} /></label>
          <label className="text-sm">Password<input className={inputClass} type="password" autoComplete="new-password"
            placeholder={overview.settings.hasPassword ? 'Unchanged' : 'Required'}
            value={sender.password} onChange={event => setSender({ ...sender, password: event.target.value })} /></label>
          <div className="flex items-end"><button className={buttonClass} disabled={busy || sending}>Save account</button></div>
        </form>
      </section>

      <section className={cardClass}>
        <h2 className="mb-3 text-lg font-semibold">Company contacts</h2>
        <p className="mb-3 text-sm text-slate-600">Use one email per row. Categories can be comma-separated. Excel import skips existing emails without changing them.</p>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <button type="button" className={buttonClass} disabled={busy || sending} onClick={downloadFormat}>Download Excel format</button>
          <label className="text-sm">Category for this upload<input className={inputClass} value={defaultCategory}
            placeholder="Optional" onChange={event => setDefaultCategory(event.target.value)} /></label>
          <label className="text-sm">Upload Excel<input className="block max-w-[240px] text-sm" type="file" accept=".xlsx,.xls,.csv"
            disabled={busy || sending} onChange={uploadFile} /></label>
        </div>
        <form className="grid gap-3 md:grid-cols-5" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const result = await api('contacts', { contacts: [contact], updateExisting: true });
            setContact({ email: '', companyName: '', website: '', category: '' });
            await refresh();
            await refreshContacts();
            setNotice(result.message);
          });
        }}>
          <label className="text-sm">Email<input className={inputClass} type="email" required value={contact.email}
            onChange={event => setContact({ ...contact, email: event.target.value })} /></label>
          <label className="text-sm">Company<input className={inputClass} value={contact.companyName}
            onChange={event => setContact({ ...contact, companyName: event.target.value })} /></label>
          <label className="text-sm">Website<input className={inputClass} value={contact.website}
            onChange={event => setContact({ ...contact, website: event.target.value })} /></label>
          <label className="text-sm">Categories<input className={inputClass} value={contact.category}
            onChange={event => setContact({ ...contact, category: event.target.value })} /></label>
          <div className="flex items-end"><button className={buttonClass} disabled={busy || sending}>Add / update</button></div>
        </form>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="text-sm">Search company, email or website<input className={inputClass} value={contactSearch}
            onChange={event => setContactSearch(event.target.value)} /></label>
          <label className="text-sm">Find category<input className={inputClass} value={categorySearch}
            onChange={event => { setCategorySearch(event.target.value); setCategory(''); setSelected(new Set()); }} /></label>
          <label className="text-sm">Filter category<select className={inputClass} value={category}
            onChange={event => { setCategory(event.target.value); setSelected(new Set()); }}>
            <option value="">All categories</option>
            {categories.map(item => <option key={item} value={item}>{item}</option>)}
          </select></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <button type="button" className={buttonClass} disabled={busy || sending || !contacts.length}
            onClick={() => setSelected(current => new Set([...current, ...contacts.map(item => item.email)]))}>Select visible</button>
          <button type="button" className={buttonClass} disabled={busy || sending || !selected.size}
            onClick={() => setSelected(new Set())}>Clear selection</button>
          <span>{selected.size} selected. {contactsHasMore ? 'Showing first 1000 matches; narrow your search.' : `${contacts.length} matches shown.`}</span>
        </div>
        <div className="mt-2 max-h-48 overflow-auto text-sm">
          <table className="w-full text-left"><thead><tr><th>Select</th><th>Email</th><th>Company</th><th>Website</th><th>Categories</th></tr></thead>
            <tbody>{contacts.map(item => <tr key={item.email} className="border-t border-slate-100">
              <td><input type="checkbox" aria-label={`Select ${item.email}`} checked={selected.has(item.email)}
                disabled={busy || sending} onChange={event => setSelected(current => {
                  const next = new Set(current);
                  if (event.target.checked) next.add(item.email); else next.delete(item.email);
                  return next;
                })} /></td>
              <td className="py-1">{item.email}</td><td>{item.companyName || '-'}</td><td>{item.website || '-'}</td>
              <td>{(item.categories || []).join(', ') || '-'}</td></tr>)}</tbody></table>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-3 text-lg font-semibold">Message templates</h2>
        <label className="block text-sm">Saved template<select className={inputClass} value={templateId}
          disabled={busy || sending} onChange={event => {
            const selected = overview.templates.find(item => item._id === event.target.value);
            setTemplateId(event.target.value);
            setDraft(selected ? { name: selected.name, subject: selected.subject, body: selected.body } : EMPTY_DRAFT);
          }}>
          <option value="">New template</option>
          {overview.templates.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
        </select></label>
        <div className="mt-3 grid gap-3">
          <label className="text-sm">Template name<input className={inputClass} value={draft.name}
            onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
          <label className="text-sm">Subject<input className={inputClass} value={draft.subject}
            onChange={event => setDraft({ ...draft, subject: event.target.value })} /></label>
          <label className="text-sm">Message<textarea className={inputClass} rows={8} value={draft.body}
            onChange={event => setDraft({ ...draft, body: event.target.value })} /></label>
          <p className="text-sm text-slate-600">Placeholders: {'{{companyName}}'}, {'{{website}}'}, {'{{email}}'}. Messages are sent as plain text.</p>
          <div><button type="button" className={buttonClass} disabled={busy || sending} onClick={() => run(async () => {
            const result = await api('template', { ...draft, id: templateId });
            setTemplateId(result.id);
            await refresh();
            setNotice('Template saved');
          })}>Save template</button></div>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-3 text-lg font-semibold">Campaigns</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm">Campaign name<input className={inputClass} value={campaignName}
            placeholder="Defaults to template name" onChange={event => setCampaignName(event.target.value)} /></label>
          <p className="self-end text-sm text-slate-600">Category: {category || 'All'}. {selected.size
            ? `${selected.size} selected contacts will be used.`
            : 'No selection: all contacts in this category will be used.'} Maximum 1,000 per campaign.</p>
          <div className="flex items-end"><button type="button" className={buttonClass} disabled={busy || sending}
            onClick={() => run(async () => {
              const result = await api('createCampaign', { ...draft, name: campaignName || draft.name, category,
                ...(selected.size ? { emails: [...selected] } : {}) });
              await refresh();
              await refreshCampaign(result.id);
              setNotice(`Campaign created with ${result.count} recipients. Review it before sending.`);
            })}>Create campaign</button></div>
        </div>
        <label className="mt-4 block text-sm">Open campaign<select className={inputClass}
          disabled={busy || sending} value={campaignData?.campaign._id || ''} onChange={event => {
            if (!event.target.value) { setCampaignData(null); return; }
            run(() => refreshCampaign(event.target.value));
          }}>
          <option value="">Select a campaign</option>
          {overview.campaigns.map(item => <option key={item._id} value={item._id}>{item.name} ({new Date(item.createdAt).toLocaleString()})</option>)}
        </select></label>
        {campaignData && <div className="mt-4 space-y-3">
          <p className="text-sm"><strong>{campaignData.campaign.name}</strong> — {campaignData.campaign.category || 'All categories'}:
            {' '}{sentCount} accepted, {pending.length} pending, {unresolvedCount} unconfirmed / in progress.</p>
          <p className="text-sm text-slate-600">Sent means the SMTP server accepted the email, not that it reached the inbox.
            Keep this page open while sending. Pausing or reopening resumes only untouched recipients.
            Unconfirmed or in-progress emails are never automatically resent; check your mail server first.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} disabled={busy || sending || !pending.length} onClick={sendPending}>Send pending</button>
            {sending && <button type="button" className={buttonClass} onClick={() => { pause.current = true; }}>Pause after current email</button>}
            <button type="button" className={buttonClass} disabled={busy || sending} onClick={() => run(async () => {
              const result = await api('syncCampaign', { id: campaignData.campaign._id,
                ...(selected.size ? { emails: [...selected] } : {}) });
              await refreshCampaign(campaignData.campaign._id);
              setNotice(`${result.added} new contacts added; existing recipients were not reset.`);
            })}>Add {selected.size ? 'selected' : 'new matching'} contacts</button>
            <button type="button" className={buttonClass} disabled={busy || sending}
              onClick={() => run(() => refreshCampaign(campaignData.campaign._id))}>Refresh status</button>
          </div>
          <div className="max-h-64 overflow-auto text-sm"><table className="w-full text-left">
            <thead><tr><th>Email</th><th>Company</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{campaignData.campaign.recipients.map(item => <tr key={item.email} className="border-t border-slate-100">
              <td className="py-1">{item.email}</td><td>{item.companyName || '-'}</td><td>{statuses.get(item.email) || 'pending'}</td>
              <td>{statuses.get(item.email) === 'uncertain' && <button type="button" className={buttonClass}
                disabled={busy || sending} onClick={() => {
                  if (!window.confirm(`Check your mail server first. Only continue if ${item.email} did not receive this email. Mark it pending for retry?`)) return;
                  run(async () => {
                    await api('retryUncertain', { id: campaignData.campaign._id, email: item.email });
                    await refreshCampaign(campaignData.campaign._id);
                    setNotice('Recipient marked pending. Send pending to retry.');
                  });
                }}>Mark for retry</button>}</td>
            </tr>)}</tbody>
          </table></div>
        </div>}
      </section>
    </div>
  );
}
