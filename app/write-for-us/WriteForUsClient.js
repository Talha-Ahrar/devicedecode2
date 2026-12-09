// app/write-for-us/WriteForUsClient.js
'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle,
  FileText,
  Info,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

const initialFormData = {
  name: '',
  email: '',
  website: '',
  writingSamples: '',
  additionalInfo: '',
};

export default function WriteForUsClient() {
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [offlineForms, setOfflineForms] = useState(0);
  const [toasts, setToasts] = useState([]);

  const showToast = (type, title, message) => {
    const id = Date.now();

    setToasts((previous) => [
      ...previous,
      { id, type, title, message },
    ]);

    window.setTimeout(() => {
      setToasts((previous) =>
        previous.filter((toast) => toast.id !== id)
      );
    }, 5000);
  };

  const dismissToast = (id) => {
    setToasts((previous) =>
      previous.filter((toast) => toast.id !== id)
    );
  };

  const syncOfflineForms = async () => {
    let savedForms = [];

    try {
      savedForms = JSON.parse(
        localStorage.getItem('savedWriteForUsForms') || '[]'
      );
    } catch {
      savedForms = [];
    }

    if (savedForms.length === 0) {
      setOfflineForms(0);
      return;
    }

    let successCount = 0;
    const remainingForms = [];

    for (const savedForm of savedForms) {
      try {
        const response = await fetch('/api/write-for-us', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(savedForm),
        });

        if (response.ok) {
          successCount += 1;
        } else {
          remainingForms.push(savedForm);
        }
      } catch {
        remainingForms.push(savedForm);
      }
    }

    localStorage.setItem(
      'savedWriteForUsForms',
      JSON.stringify(remainingForms)
    );

    setOfflineForms(remainingForms.length);

    if (successCount > 0) {
      showToast(
        'success',
        'Submissions sent',
        `${successCount} saved submission(s) were sent successfully.`
      );
    }
  };

  useEffect(() => {
    try {
      const savedForms = JSON.parse(
        localStorage.getItem('savedWriteForUsForms') || '[]'
      );
      setOfflineForms(savedForms.length);
    } catch {
      setOfflineForms(0);
    }

    const handleOnline = () => {
      syncOfflineForms();
    };

    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
    };
    // The sync function intentionally runs only when connectivity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage('');

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.writingSamples.trim()
    ) {
      const validationMessage =
        'Please provide your name, email address and proposal or writing samples.';

      setErrorMessage(validationMessage);
      setSubmitStatus('error');
      setIsSubmitting(false);
      showToast('error', 'Required information missing', validationMessage);
      return;
    }

    if (!navigator.onLine) {
      let savedForms = [];

      try {
        savedForms = JSON.parse(
          localStorage.getItem('savedWriteForUsForms') || '[]'
        );
      } catch {
        savedForms = [];
      }

      savedForms.push({
        ...formData,
        timestamp: new Date().toISOString(),
      });

      localStorage.setItem(
        'savedWriteForUsForms',
        JSON.stringify(savedForms)
      );

      setOfflineForms(savedForms.length);
      setSubmitStatus('offline-saved');
      setIsSubmitting(false);
      setFormData(initialFormData);

      showToast(
        'info',
        'Proposal saved offline',
        'The proposal will be sent when your connection is restored.'
      );
      return;
    }

    try {
      const response = await fetch('/api/write-for-us', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      let responseData = {};

      try {
        responseData = await response.json();
      } catch {
        responseData = {};
      }

      if (!response.ok) {
        throw new Error(
          responseData.error ||
            'The proposal could not be submitted. Please try again.'
        );
      }

      setFormData(initialFormData);
      setSubmitStatus('success');

      showToast(
        'success',
        'Proposal received',
        'Thank you. DeviceDecode will review the proposal and contact you if it is a suitable editorial fit.'
      );

      window.setTimeout(() => {
        setSubmitStatus(null);
      }, 7000);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      console.error('Write-for-us submission error:', error);
      setErrorMessage(message);
      setSubmitStatus('error');
      showToast('error', 'Submission failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="bg-gradient-to-br from-indigo-50 via-white to-sky-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {offlineForms > 0 && (
            <div className="mb-6 rounded-xl border-l-4 border-amber-400 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <Info
                  className="mt-0.5 h-5 w-5 flex-none text-amber-600"
                  aria-hidden="true"
                />
                <p className="text-sm leading-6 text-amber-900">
                  You have {offlineForms} proposal
                  {offlineForms === 1 ? '' : 's'} saved offline. It will be
                  submitted automatically when your connection returns.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
              <div className="mb-7">
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-700">
                  Contributor proposal
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                  Submit your article idea
                </h2>
                <p className="mt-3 leading-7 text-slate-600">
                  Send a focused pitch and examples of your work. Do not submit
                  a full article until DeviceDecode confirms the topic and next
                  steps.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Full name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Email address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="website"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Website or portfolio
                  </label>
                  <input
                    type="url"
                    id="website"
                    name="website"
                    maxLength={500}
                    autoComplete="url"
                    value={formData.website}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="https://yourwebsite.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="writingSamples"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Article proposal and writing samples *
                  </label>
                  <textarea
                    id="writingSamples"
                    name="writingSamples"
                    required
                    minLength={40}
                    maxLength={5000}
                    rows={7}
                    value={formData.writingSamples}
                    onChange={handleChange}
                    className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="Include the proposed title, a short outline, why it suits DeviceDecode, your experience with the topic, and links to 2–3 relevant writing samples."
                  />
                </div>

                <div>
                  <label
                    htmlFor="additionalInfo"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Additional information
                  </label>
                  <textarea
                    id="additionalInfo"
                    name="additionalInfo"
                    maxLength={3000}
                    rows={5}
                    value={formData.additionalInfo}
                    onChange={handleChange}
                    className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="Mention first-hand product access, expertise, original images, source material, conflicts of interest, brand relationships or other relevant details."
                  />
                </div>

                {submitStatus === 'success' && (
                  <div
                    className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                    role="status"
                  >
                    <CheckCircle
                      className="mt-0.5 h-5 w-5 flex-none"
                      aria-hidden="true"
                    />
                    Your proposal was submitted successfully.
                  </div>
                )}

                {submitStatus === 'offline-saved' && (
                  <div
                    className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"
                    role="status"
                  >
                    <Info
                      className="mt-0.5 h-5 w-5 flex-none"
                      aria-hidden="true"
                    />
                    Your proposal is saved and will be sent when you are
                    online.
                  </div>
                )}

                {submitStatus === 'error' && errorMessage && (
                  <div
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
                    role="alert"
                  >
                    <XCircle
                      className="mt-0.5 h-5 w-5 flex-none"
                      aria-hidden="true"
                    />
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-4 text-base font-bold text-white transition hover:from-indigo-700 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <span
                        className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        aria-hidden="true"
                      />
                      Submitting proposal…
                    </>
                  ) : (
                    <>
                      <Send className="h-5 w-5" aria-hidden="true" />
                      Submit proposal
                    </>
                  )}
                </button>
              </form>
            </section>

            <aside className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
                <FileText
                  className="h-8 w-8 text-indigo-700"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-xl font-bold text-slate-950">
                  A useful pitch includes
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                  {[
                    'One specific proposed headline',
                    'A brief outline or key sections',
                    'Why DeviceDecode readers will benefit',
                    'Your relevant experience or product access',
                    'Links to your best related writing',
                    'Any brand relationship or sponsorship disclosure',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle
                        className="mt-1 h-4 w-4 flex-none text-emerald-600"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
                <ShieldCheck
                  className="h-8 w-8 text-indigo-700"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-xl font-bold text-slate-950">
                  Important link policy
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  DeviceDecode does not sell or guarantee dofollow backlinks.
                  Links must be relevant and useful to readers. Promotional,
                  affiliate, paid or sponsored links may be edited, removed or
                  marked with the appropriate link attribute.
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-lg">
                <h2 className="text-xl font-bold">What happens next?</h2>
                <ol className="mt-4 space-y-4 text-sm leading-6 text-slate-300">
                  <li>
                    <strong className="text-white">1. Editorial review:</strong>{' '}
                    The topic, relevance and samples are evaluated.
                  </li>
                  <li>
                    <strong className="text-white">2. Next steps:</strong>{' '}
                    Suitable contributors may receive feedback and an author
                    account.
                  </li>
                  <li>
                    <strong className="text-white">3. Publication review:</strong>{' '}
                    The completed article is checked before any publication.
                  </li>
                </ol>
              </section>
            </aside>
          </div>
        </div>
      </div>

      <div
        className="fixed right-4 top-4 z-50 w-[calc(100%-2rem)] max-w-sm space-y-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`overflow-hidden rounded-xl border shadow-xl ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50'
                : toast.type === 'error'
                  ? 'border-red-200 bg-red-50'
                  : 'border-blue-200 bg-blue-50'
            }`}
          >
            <div className="flex items-start gap-3 p-4">
              {toast.type === 'success' && (
                <CheckCircle
                  className="mt-0.5 h-5 w-5 flex-none text-emerald-600"
                  aria-hidden="true"
                />
              )}

              {toast.type === 'error' && (
                <XCircle
                  className="mt-0.5 h-5 w-5 flex-none text-red-600"
                  aria-hidden="true"
                />
              )}

              {toast.type === 'info' && (
                <Info
                  className="mt-0.5 h-5 w-5 flex-none text-blue-600"
                  aria-hidden="true"
                />
              )}

              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-950">{toast.title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-1 text-slate-500 hover:bg-white/70 hover:text-slate-900"
                aria-label="Close notification"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
