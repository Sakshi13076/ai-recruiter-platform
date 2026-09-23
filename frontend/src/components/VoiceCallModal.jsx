import React, { useState } from 'react';
import { X, PhoneCall, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function VoiceCallModal({ isOpen, onClose, application, onCallDispatched }) {
  const [notes, setNotes] = useState('Initial screening call for candidate evaluation.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen || !application) return null;

  const candidateName = application.candidateId?.name || 'Candidate';
  const candidatePhone = application.candidateId?.phone || '+1 555-019-2834';
  const jobTitle = application.jobId?.title || 'Job Opening';

  const handleDispatchCall = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/voice/call', {
        applicationId: application._id,
        notes,
      });

      setLoading(false);
      const providerName = res.data?.callResult?.provider || 'Voice AI';
      setSuccessMsg(`${providerName} Screening Call Dispatched Successfully!`);
      setTimeout(() => {
        onCallDispatched();
        onClose();
        setSuccessMsg('');
      }, 1500);
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || err.message || 'Failed to dispatch Voice call');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-400">
            <PhoneCall className="w-5 h-5" />
            <h2 className="text-lg font-bold text-white">Trigger Voice AI Screening Call</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <form onSubmit={handleDispatchCall} className="p-6 space-y-4">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Candidate:</span>
              <span className="text-white font-semibold">{candidateName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Phone:</span>
              <span className="text-amber-400 font-mono font-semibold">{candidatePhone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Position:</span>
              <span className="text-purple-400 font-semibold">{jobTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">AI Match Score:</span>
              <span className="text-emerald-400 font-bold">{application.matchScore}%</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Call Instructions & Context</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Custom agent prompt variables or specific questions..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Supports Vapi.ai, Retell AI, Tunk.ai, and Fallback Voice Simulation. Automated phone calls are dispatched directly to candidate numbers.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
            >
              {loading ? 'Initiating Call...' : <><PhoneCall className="w-4 h-4" /> Start Voice Screening Call</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
