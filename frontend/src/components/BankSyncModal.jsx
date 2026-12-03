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
  Link2,
  Unlink,
} from 'lucide-react';
import { API_BASE_URL, authAPI, expensesAPI } from '../api/client';

const BankSyncModal = ({ isOpen, onClose, onImported }) => {
  const [activeTab, setActiveTab] = useState('oauth');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState(null);

  // Gmail OAuth state
  const [gmailStatus, setGmailStatus] = useState({
    configured: true,
    connected: false,
    email: '',
    lastSyncedAt: null,
  });
  const [loadingGmail, setLoadingGmail] = useState(false);
  const [syncingGmail, setSyncingGmail] = useState(false);

  // Webhook fallback state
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
      var res = UrlFetchApp.fetch(WEBHOOK_URL, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify({
          subject: msg.getSubject(),
          body: msg.getPlainBody().slice(0, 2500),
          date: msg.getDate().toISOString(),
          messageId: msg.getId()
        }),
        muteHttpExceptions: true
      });
      if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) msg.markRead();
    }
  }
}`;

  const loadStatus = () => {
    setLoadingGmail(true);
    authAPI
      .getGmailStatus()
      .then(({ data }) => {
        if (data?.success) {
          setGmailStatus({
            configured: data.configured,
            connected: data.connected,
            email: data.email || '',
            lastSyncedAt: data.lastSyncedAt || null,
          });
        }
      })
      .catch((err) => console.error('Gmail status error:', err))
      .finally(() => setLoadingGmail(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    setResultMsg(null);
    loadStatus();
    setLoadingToken(true);
    authAPI
      .getWebhookToken()
      .then(({ data }) => {
        if (data?.webhookToken) setWebhookToken(data.webhookToken);
      })
      .catch((err) => console.error('Webhook token error:', err))
      .finally(() => setLoadingToken(false));
  }, [isOpen]);

  const handleConnectGmail = async () => {
    setResultMsg(null);
    setLoadingGmail(true);
    try {
      const { data } = await authAPI.getGmailConnectUrl();
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setResultMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Google OAuth is not configured on the backend yet.',
      });
      setLoadingGmail(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncingGmail(true);
    setResultMsg(null);
    try {
      const { data } = await expensesAPI.syncGmail();
      setResultMsg({
        type: 'success',
        text: data.message || 'Gmail synced successfully.',
      });
      loadStatus();
      onImported?.();
    } catch (err) {
      setResultMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to sync Gmail.',
      });
    } finally {
      setSyncingGmail(false);
    }
  };

  const handleDisconnectGmail = async () => {
    setLoadingGmail(true);
    try {
      await authAPI.disconnectGmail();
      setResultMsg({ type: 'info', text: 'Gmail disconnected.' });
      loadStatus();
    } catch {
      setResultMsg({ type: 'error', text: 'Could not disconnect Gmail.' });
    } finally {
      setLoadingGmail(false);
    }
  };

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
      // ignore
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
                Connect Gmail OAuth or paste bank alerts to auto-log expenses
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
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('oauth');
              setResultMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'oauth'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Gmail OAuth
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('paste');
              setResultMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'paste'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Paste Alert
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('gmail');
              setResultMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'gmail'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Apps Script
          </button>
        </div>

        {resultMsg && (
          <div
            className={`flex items-start gap-2.5 p-3.5 rounded-xl text-sm border mb-4 ${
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

        {activeTab === 'oauth' && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              {loadingGmail ? (
                <p className="text-sm text-slate-500">Checking Gmail status...</p>
              ) : gmailStatus.connected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Connected
                      </span>
                      <p className="text-sm font-bold text-slate-800 dark:text-white mt-2">
                        {gmailStatus.email}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Auto-syncs every 15 minutes ·{' '}
                        {gmailStatus.lastSyncedAt
                          ? `Last synced: ${new Date(gmailStatus.lastSyncedAt).toLocaleString()}`
                          : 'Not synced yet'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSyncNow}
                        disabled={syncingGmail}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-semibold shadow-md disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${syncingGmail ? 'animate-spin' : ''}`}
                        />
                        {syncingGmail ? 'Syncing...' : 'Sync Now'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDisconnectGmail}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-semibold border border-rose-200 dark:border-rose-800"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        Disconnect
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3 py-2">
                  <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto">
                    <Mail className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-white">
                    Connect Your Gmail Account
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Read-only access (`gmail.readonly`) to scan bank debit alerts every 15 minutes and automatically log your expenses.
                  </p>

                  {!gmailStatus.configured && (
                    <div className="text-left text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 p-3 rounded-xl border border-amber-200 dark:border-amber-800">
                      <strong>Server Setup Needed:</strong> Set{' '}
                      <code>GOOGLE_CLIENT_ID</code> and{' '}
                      <code>GOOGLE_CLIENT_SECRET</code> in Render environment variables, and add{' '}
                      <code>{API_BASE_URL}/api/user/gmail/callback</code> as an Authorized Redirect URI in Google Cloud Console.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleConnectGmail}
                    disabled={!gmailStatus.configured}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-semibold shadow-md disabled:opacity-50"
                  >
                    <Link2 className="w-4 h-4" />
                    Connect Gmail with Google
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'paste' && (
          <form onSubmit={handleImport} className="space-y-4">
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
        )}

        {activeTab === 'gmail' && (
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
                  Google Apps Script (Alternative)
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

              <pre className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-44">
                {appsScriptCode}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BankSyncModal;
