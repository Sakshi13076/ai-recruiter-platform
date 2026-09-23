import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Activity, Database, Cpu, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function HealthStatus() {
  const [backendHealth, setBackendHealth] = useState({ loading: true, status: null, error: null });
  const [aiHealth, setAiHealth] = useState({ loading: true, status: null, error: null });

  const fetchHealth = async () => {
    setBackendHealth({ loading: true, status: null, error: null });
    setAiHealth({ loading: true, status: null, error: null });

    // Fetch Backend Health
    try {
      const resBackend = await axiosClient.get('/health');
      setBackendHealth({ loading: false, status: resBackend, error: null });
    } catch (err) {
      setBackendHealth({ loading: false, status: null, error: err.message });
    }

    // Fetch AI Service Health via Backend Proxy
    try {
      const resAi = await axiosClient.get('/ai-health');
      setAiHealth({ loading: false, status: resAi, error: null });
    } catch (err) {
      setAiHealth({ loading: false, status: null, error: err.message });
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Activity className="w-8 h-8 text-indigo-400 animate-pulse" />
            AI Recruiter Platform Status
          </h1>
          <p className="text-slate-400 mt-1">Step 1 — Foundation Diagnostic & Service Health Monitor</p>
        </div>
        <button
          onClick={fetchHealth}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Node.js Backend Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold">
              <Activity className="w-5 h-5" />
              <span>Node Backend</span>
            </div>
            {backendHealth.loading ? (
              <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full animate-pulse">Checking...</span>
            ) : backendHealth.status?.status === 'ok' ? (
              <span className="flex items-center gap-1 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-full font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Offline
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono">Port: 5000</p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Endpoint: <span className="text-slate-200">/api/health</span>
          </p>
          {backendHealth.error && (
            <div className="mt-3 p-2 bg-rose-950/50 border border-rose-900 text-rose-300 text-xs rounded">
              {backendHealth.error}
            </div>
          )}
        </div>

        {/* MongoDB Database Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <Database className="w-5 h-5" />
              <span>MongoDB Database</span>
            </div>
            {backendHealth.loading ? (
              <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full animate-pulse">Checking...</span>
            ) : backendHealth.status?.database === 'connected' ? (
              <span className="flex items-center gap-1 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Disconnected
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono">Mongoose Connection</p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            DB Name: <span className="text-slate-200">recruiter_ai</span>
          </p>
        </div>

        {/* FastAPI AI Service Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-purple-400 font-semibold">
              <Cpu className="w-5 h-5" />
              <span>Python AI Engine</span>
            </div>
            {aiHealth.loading ? (
              <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full animate-pulse">Checking...</span>
            ) : aiHealth.status?.status === 'ok' ? (
              <span className="flex items-center gap-1 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-full font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Offline
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 font-mono">Port: 8000</p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Endpoint: <span className="text-slate-200">/health (via proxy)</span>
          </p>
          {aiHealth.error && (
            <div className="mt-3 p-2 bg-rose-950/50 border border-rose-900 text-rose-300 text-xs rounded">
              {aiHealth.error}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-xl">
        <h3 className="text-sm font-semibold text-slate-300 mb-2">Inter-Service Connectivity Diagnostic</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Step 1 establishes the core foundation. The React Vite frontend requests <code className="text-indigo-400 bg-slate-800 px-1 py-0.5 rounded">/api/health</code> to verify the Node backend and MongoDB. It requests <code className="text-purple-400 bg-slate-800 px-1 py-0.5 rounded">/api/ai-health</code> to test Express proxying requests to FastAPI AI Service.
        </p>
      </div>
    </div>
  );
}
