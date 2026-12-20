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
    error.retryAfter = Number(response.headers.get('Retry-After')) || 10;
    throw error;
  }
  return result;
}

export async function waitBetweenEmails(isPaused, seconds = 10, sleep = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  for (let elapsed = 0; elapsed < seconds && !isPaused(); elapsed++) {
    await sleep(1000);
  }
  return !isPaused();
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
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [recipientMode, setRecipientMode] = useState('selected');
  const [sender, setSender] = useState({ email: '', password: '' });
  const [contact, setContact] = useState({ email: '', companyName: '', website: '', category: '' });
  const [editingContact, setEditingContact] = useState(null);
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
  const [contactHistory, setContactHistory] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('');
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

  const refreshContacts = useCallback(async (search = contactSearch, selectedCategory = category) => {
    const requestId = ++contactsRequest.current;
    const data = showSelectedOnly
      ? await api('selectedContacts', { emails: [...selected], search, category: selectedCategory, history: historyFilter })
      : await api(`contacts&search=${encodeURIComponent(search)}&category=${encodeURIComponent(selectedCategory)}&history=${encodeURIComponent(historyFilter)}`);
    if (requestId === contactsRequest.current) {
      setContacts(data.contacts);
      setContactsHasMore(data.hasMore);
    }
  }, [contactSearch, category, selected, showSelectedOnly, historyFilter]);
  const latestRefreshContacts = useRef(refreshContacts);
  latestRefreshContacts.current = refreshContacts;

  function clearVisibleContacts() {
    contactsRequest.current++;
    setContacts([]);
    setContactsHasMore(false);
  }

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
      setSelected(new Set(result.newEmails));
      setShowSelectedOnly(true);
      setRecipientMode('selected');
      setCategory('');
      setCategorySearch('');
      setContactSearch('');
      setHistoryFilter('');
      clearVisibleContacts();
      await refresh();
      setNotice(`${result.added} new contacts added and selected; ${result.skipped} duplicate rows skipped without changes.${result.added > 1000 ? ' Select at most 1000 contacts per campaign.' : ''}`);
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
      for (let index = 0; index < pending.length; index++) {
        if (pause.current) break;
        const recipient = pending[index];
        let status = 'sent';
        let finished = false;
        while (!finished && !pause.current) {
          try {
            await api('send', { id, email: recipient.email });
            sent++;
            finished = true;
          } catch (err) {
            if (err.status === 429) {
              setNotice(`Waiting ${err.retryAfter} seconds for the server before continuing.`);
              await waitBetweenEmails(() => pause.current, err.retryAfter);
            } else if (err.status === 409) {
              status = 'sending';
              finished = true;
            } else {
              throw new Error(`${recipient.email}: ${err.message}`);
            }
          }
        }
        if (!finished) break;
        setCampaignData(current => current?.campaign._id === id ? {
          ...current,
          deliveries: [...current.deliveries.filter(item => item.email !== recipient.email),
            { email: recipient.email, status }],
        } : current);
        if (index < pending.length - 1 && !pause.current) {
          setNotice(`SMTP accepted ${sent} emails. Waiting 10 seconds before the next recipient.`);
          await waitBetweenEmails(() => pause.current);
        }
      }
      setNotice(`SMTP accepted ${sent} emails in this run.${pause.current ? ' Sending paused.' : ''}`);
    } catch (err) {
      setError(`${err.message} Sending stopped; check campaign status before continuing.`);
    } finally {
      try { await refreshCampaign(id); } catch (err) {
        setError(current => `${current ? `${current} ` : ''}Could not refresh campaign: ${err.message}`);
      }
      try { await latestRefreshContacts.current(); } catch (err) {
        setError(current => `${current ? `${current} ` : ''}Could not refresh contacts: ${err.message}`);
      }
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
        <p className="mb-3 text-sm text-slate-600">Use one email per row. Excel import skips existing emails and selects only newly added contacts.</p>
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
        {editingContact && <form className="mt-4 grid gap-3 rounded border border-slate-200 p-3 md:grid-cols-5" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const result = await api('editContact', editingContact);
            setEditingContact(null);
            await refresh();
            await refreshContacts();
            setNotice(`${result.message}. Existing campaign snapshots are unchanged.`);
          });
        }}>
          <label className="text-sm">Email (unchanged)<input className={inputClass} value={editingContact.email} readOnly /></label>
          <label className="text-sm">Company<input className={inputClass} value={editingContact.companyName}
            onChange={event => setEditingContact({ ...editingContact, companyName: event.target.value })} /></label>
          <label className="text-sm">Website<input className={inputClass} value={editingContact.website}
            onChange={event => setEditingContact({ ...editingContact, website: event.target.value })} /></label>
          <label className="text-sm">Categories<input className={inputClass} value={editingContact.category}
            onChange={event => setEditingContact({ ...editingContact, category: event.target.value })} /></label>
          <div className="flex items-end gap-2">
            <button className={buttonClass} disabled={busy || sending}>Save changes</button>
            <button type="button" className={buttonClass} disabled={busy || sending} onClick={() => setEditingContact(null)}>Cancel</button>
          </div>
          <p className="text-sm text-slate-600 md:col-span-5">To correct an email address, add it as a new contact. Existing campaigns keep their original recipient details.</p>
        </form>}
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <label className="text-sm">Search company, email or website<input className={inputClass} value={contactSearch}
            onChange={event => { clearVisibleContacts(); setContactSearch(event.target.value); }} /></label>
          <label className="text-sm">Find category<input className={inputClass} value={categorySearch}
            onChange={event => { if (category) clearVisibleContacts(); setCategorySearch(event.target.value); setCategory(''); }} /></label>
          <label className="text-sm">Filter category<select className={inputClass} value={category}
            onChange={event => { clearVisibleContacts(); setCategory(event.target.value); }}>
            <option value="">All categories</option>
            {categories.map(item => <option key={item} value={item}>{item}</option>)}
          </select></label>
          <label className="text-sm">Filter email history<select className={inputClass} value={historyFilter}
            onChange={event => {
              clearVisibleContacts();
              setHistoryFilter(event.target.value);
              setShowSelectedOnly(false);
            }}>
            <option value="">All contacts</option>
            <option value="no-attempts">No recorded attempts</option>
            <option value="once">Exactly 1 SMTP accepted</option>
            <option value="multiple">2 or more SMTP accepted</option>
            <option value="unconfirmed">Unconfirmed attempts</option>
          </select></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <button type="button" className={buttonClass} disabled={busy || sending || !contacts.length}
            onClick={() => {
              const next = new Set([...selected, ...contacts.map(item => item.email)]);
              if (next.size > 2000) { setError('Select at most 2000 contacts for review and 1000 per campaign.'); return; }
              setRecipientMode('selected');
              setSelected(next);
            }}>Select visible</button>
          <button type="button" className={buttonClass} disabled={busy || sending || !contacts.length}
            onClick={() => {
              setRecipientMode('selected');
              setSelected(new Set(contacts.map(item => item.email)));
            }}>Select only visible</button>
          <button type="button" className={buttonClass} disabled={busy || sending || !contacts.some(item => item.deliveryHistory.acceptedCount)}
            onClick={() => {
              const next = new Set([...selected, ...contacts.filter(item => item.deliveryHistory.acceptedCount).map(item => item.email)]);
              if (next.size > 2000) { setError('Select at most 2000 contacts for review and 1000 per campaign.'); return; }
              setRecipientMode('selected');
              setSelected(next);
            }}>Select previously accepted (visible)</button>
          <button type="button" className={buttonClass} disabled={busy || sending || !selected.size}
            onClick={() => setSelected(new Set())}>Clear selection</button>
          <label><input type="checkbox" checked={showSelectedOnly} disabled={busy || sending}
            onChange={event => { clearVisibleContacts(); setShowSelectedOnly(event.target.checked); }} /> Show selected only</label>
          <span>{selected.size} selected across categories. {contactsHasMore ? 'Showing first 1000 matches; narrow your search.' : `${contacts.length} matches shown.`}</span>
        </div>
        <div className="mt-2 max-h-48 overflow-auto text-sm">
          <table className="w-full text-left"><thead><tr><th>Select</th><th>Email</th><th>Company</th><th>Website</th><th>Categories</th><th>History</th><th>Action</th></tr></thead>
            <tbody>{contacts.map(item => <tr key={item.email} className="border-t border-slate-100">
              <td><input type="checkbox" aria-label={`Select ${item.email}`} checked={selected.has(item.email)}
                disabled={busy || sending} onChange={event => {
                  if (event.target.checked && selected.size >= 2000) {
                    setError('Select at most 2000 contacts for review and 1000 per campaign.');
                    return;
                  }
                  const next = new Set(selected);
                  if (event.target.checked) next.add(item.email); else next.delete(item.email);
                  setRecipientMode('selected');
                  setSelected(next);
                }} /></td>
              <td className="py-1">{item.email}</td><td>{item.companyName || '-'}</td><td>{item.website || '-'}</td>
              <td>{(item.categories || []).join(', ') || '-'}</td>
              <td>{item.deliveryHistory.acceptedCount} SMTP accepted{item.deliveryHistory.unconfirmedCount
                ? `, ${item.deliveryHistory.unconfirmedCount} unconfirmed` : ''}
                {item.deliveryHistory.lastAttemptAt ? `; last attempt ${new Date(item.deliveryHistory.lastAttemptAt).toLocaleString()}` : ''}</td>
              <td className="space-x-2">
                <button type="button" className={buttonClass} disabled={busy || sending} onClick={() => setEditingContact({
                  email: item.email, companyName: item.companyName || '', website: item.website || '',
                  category: (item.categories || []).join(', '),
                })}>Edit</button>
                <button type="button" className={buttonClass} disabled={busy || sending} onClick={() => run(async () => {
                  setContactHistory(null);
                  const result = await api(`contactHistory&email=${encodeURIComponent(item.email)}`);
                  setContactHistory({ email: item.email, ...result });
                })}>View history</button>
              </td></tr>)}</tbody></table>
        </div>
        <p className="mt-2 text-sm text-slate-600">Select only visible replaces the previous selection. Filters use retained app records;
          unconfirmed attempts are excluded from No recorded attempts. SMTP accepted does not confirm inbox delivery. Check bounce messages for delivery failures.</p>
        {contactHistory && <div className="mt-4 space-y-3 rounded border border-slate-200 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">History: {contactHistory.email}</h3>
            <button type="button" className={buttonClass} onClick={() => setContactHistory(null)}>Close</button>
          </div>
          <p className="text-sm text-slate-600">Messages show the saved campaign snapshot. SMTP accepted is not proof of inbox delivery; check bounce emails.</p>
          {!contactHistory.history.length && <p className="text-sm">No recorded attempts.</p>}
          {contactHistory.hasMore && <p className="text-sm">Showing the latest 100 recorded attempts.</p>}
          {contactHistory.history.map(item => <article key={item.id} className="rounded border border-slate-200 p-3 text-sm">
            <p><strong>{item.campaignName}</strong> — {item.status === 'sent' ? 'SMTP accepted' : `${item.status} (not confirmed)`}</p>
            <p>{item.updatedAt ? new Date(item.updatedAt).toLocaleString() : 'Time unavailable'}</p>
            <p className="mt-2"><strong>Subject:</strong> {item.subject ?? 'Snapshot unavailable'}</p>
            <pre className="mt-2 whitespace-pre-wrap break-words font-sans">{item.body ?? 'Message snapshot unavailable'}</pre>
          </article>)}
        </div>}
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
          <label className="text-sm">Recipients<select className={inputClass} value={recipientMode} disabled={busy || sending}
            onChange={event => setRecipientMode(event.target.value)}>
            <option value="selected">Selected contacts ({selected.size})</option>
            <option value="category">All contacts in {category || 'all categories'}</option>
          </select><span className="text-slate-600">Maximum 1,000 per campaign.</span></label>
          <div className="flex items-end"><button type="button" className={buttonClass}
            disabled={busy || sending || (recipientMode === 'selected' && !selected.size)}
            onClick={() => run(async () => {
              const result = await api('createCampaign', { ...draft, name: campaignName || draft.name,
                category: recipientMode === 'selected' ? '' : category,
                ...(recipientMode === 'selected' ? { emails: [...selected] } : {}) });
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
            Emails are spaced at least 10 seconds apart. Keep this page open while sending. Pausing or reopening resumes only untouched recipients.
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
