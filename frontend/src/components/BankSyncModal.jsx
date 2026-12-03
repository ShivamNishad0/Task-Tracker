import React, { useEffect, useState } from 'react';
import {
  Mail,
  X,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Code2,
} from 'lucide-react';
import { API_BASE_URL, authAPI, expensesAPI } from '../api/client';

const BankSyncModal = ({ isOpen, onClose, onImported }) => {
  const [activeTab, setActiveTab] = useState('paste');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState(null);

  const [webhookToken, setWebhookToken] = useState('');
  const [loadingToken, setLoadingToken] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const webhookUrl = webhookToken
    ? `${API_BASE_URL}/api/expenses/webhook/email?token=${webhookToken}`
    : '';

  const appsScriptCode = `function syncBankDebits() {
  var WEBHOOK_URL = "${webhookUrl || 'YOUR_WEBHOOK_URL'}";
  var query = 'is:unread (debited OR "spent on" OR "UPI" OR "withdrawn") newer_than:2d';
  var threads = GmailApp.search(query, 0, 20);

  for (var i = 0; i < threads.length; i++) {
    var messages = threads[i].getMessages();
    for (var j = 0; j < messages.length; j++) {
      var msg = messages[j];
      if (!msg.isUnread()) continue;

      var payload = {
        subject: msg.getSubject(),
        body: msg.getPlainBody().slice(0, 2500),
        date: msg.getDate().toISOString(),
        messageId: msg.getId()
      };

      var res = UrlFetchApp.fetch(WEBHOOK_URL, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });

      if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
        msg.markRead();
      }
    }
  }
}`;

  useEffect(() => {
    if (!isOpen) return;
    setResultMsg(null);
    setLoadingToken(true);
    authAPI
      .getWebhookToken()
      .then(({ data }) => {
        if (data?.webhookToken) setWebhookToken(data.webhookToken);
      })
      .catch((err) => console.error('Failed to load webhook token:', err))
      .finally(() => setLoadingToken(false));
  }, [isOpen]);

  const handleRegenerate = async () => {
    setLoadingToken(true);
    try {
      const { data } = await authAPI.regenerateWebhookToken();
      if (data?.webhookToken) setWebhookToken(data.webhookToken);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingToken(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!subject.trim() && !body.trim()) return;
    setImporting(true);
    setResultMsg(null);
    try {
      const { data } = await expensesAPI.importEmail({ subject, body });
      if (data.skipped) {
        setResultMsg({ type: 'info', text: data.message });
      } else {
        setResultMsg({
          type: 'success',
          text: `Added $${Number(data.expense.amount).toFixed(2)} (${data.expense.category}) — ${data.expense.note}`,
        });
        setSubject('');
        setBody('');
        onImported?.();
      }
    } catch (err) {
      setResultMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to parse email.',
      });
    } finally {
      setImporting(false);
    }
  };

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-7 animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Bank Debit Email Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-extract debited amounts from Gmail alerts using AI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'paste'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Paste &amp; Extract
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gmail')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'gmail'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Gmail Auto-Sync Setup
          </button>
        </div>

        {activeTab === 'paste' ? (
          <form onSubmit={handleImport} className="space-y-4">
            {resultMsg && (
              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-xl text-sm border ${
                  resultMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : resultMsg.type === 'error'
                      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                }`}
              >
                {resultMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{resultMsg.text}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Email Subject (Optional)
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Transaction Alert: Rs. 450 debited from HDFC Bank"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Bank Email / SMS Body *
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Paste bank alert text here, e.g.: INR 450.00 debited from A/c XX1234 on 03-Dec-26 towards Swiggy via UPI Ref 4321..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-500 resize-none"
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={importing || (!subject.trim() && !body.trim())}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-md disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {importing ? 'Extracting...' : 'Extract & Add Expense'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Your Personal Webhook URL
                </span>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={loadingToken}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={loadingToken ? 'Loading...' : webhookUrl}
                  className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-700 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => copyText(webhookUrl, setCopiedUrl)}
                  className="px-3 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  {copiedUrl ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedUrl ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Google Apps Script (2-min Setup)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(appsScriptCode, setCopiedScript)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-violet-600 text-white text-xs font-semibold"
                >
                  {copiedScript ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedScript ? 'Script Copied' : 'Copy Script'}
                </button>
              </div>

              <pre className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-48">
                {appsScriptCode}
              </pre>

              <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-decimal list-inside pt-1">
                <li>
                  Open <strong>script.google.com</strong> → Click <strong>New project</strong> and paste the script above.
                </li>
                <li>
                  Click <strong>Triggers (clock icon)</strong> → <strong>Add Trigger</strong> → Run <code>syncBankDebits</code> every <strong>5 minutes</strong>.
                </li>
                <li>
                  Authorize Gmail access once — every new bank debit email will auto-appear in Expenses!
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BankSyncModal;
