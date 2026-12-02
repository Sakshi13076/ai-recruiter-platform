import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import {
  User, Briefcase, FileText, Calendar, PhoneCall, CheckCircle2, Award, ExternalLink, ArrowRight, Sparkles, Send, MapPin, Building, AlertCircle
} from 'lucide-react';

export default function CandidateDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [availableJobs, setAvailableJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [profRes, jobsRes, appsRes, intRes] = await Promise.all([
        axiosClient.get('/candidates/profile').catch(() => ({ candidate: null })),
        axiosClient.get('/jobs'),
        axiosClient.get('/applications/candidate'),
        axiosClient.get('/interviews').catch(() => ({ interviews: [] })),
      ]);

      setProfile(profRes.candidate);
      setAvailableJobs(jobsRes.jobs || []);
      setApplications(appsRes.applications || []);
      setInterviews(intRes.interviews || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load candidate dashboard data:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApply = async (jobId) => {
    setApplyingJobId(jobId);
    setMessage({ type: '', text: '' });
    try {
      await axiosClient.post('/applications', { jobId });
      setMessage({ type: 'success', text: 'Application submitted! AI Match score computed.' });
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message || 'Failed to submit application' });
    } finally {
      setApplyingJobId(null);
    }
  };

  const appliedJobIds = new Set(applications.map((app) => app.jobId?._id || app.jobId));
  const avgMatchScore = applications.length > 0
    ? Math.round(applications.reduce((acc, app) => acc + (app.matchScore || 0), 0) / applications.length)
    : '--';

  const voiceCallsCount = applications.reduce((acc, app) => acc + (app.callLogs?.length || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900/60 via-slate-900 to-slate-900 border border-indigo-500/20 rounded-2xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-3">
              Candidate Command Portal
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Discover active job listings, submit one-click applications with AI compatibility scoring, track interviews, and view Tunk.ai Voice AI screening logs.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl flex items-center gap-4 shrink-0">
              <div className="w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-lg">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-xs text-slate-400">Registered Candidate</p>
                <p className="text-sm font-semibold text-white">{user?.email}</p>
                <p className="text-xs text-indigo-400 font-mono mt-0.5">{user?.phone || 'No phone set'}</p>
              </div>
            </div>

            <Link
              to="/candidate/profile"
              className="flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
            >
              Update Profile & Skills <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-indigo-400 mb-3">
            <Briefcase className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Applications</span>
          </div>
          <p className="text-2xl font-bold text-white">{applications.length}</p>
          <p className="text-xs text-slate-400 mt-1">Applied Positions</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-emerald-400 mb-3">
            <Award className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">AI Compatibility</span>
          </div>
          <p className="text-2xl font-bold text-white">{avgMatchScore}{typeof avgMatchScore === 'number' ? '%' : ''}</p>
          <p className="text-xs text-slate-400 mt-1">Avg AI Resume Match Score</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-purple-400 mb-3">
            <Calendar className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Interviews</span>
          </div>
          <p className="text-2xl font-bold text-white">{interviews.length}</p>
          <p className="text-xs text-slate-400 mt-1">Scheduled Sessions</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-amber-400 mb-3">
            <PhoneCall className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Voice Calls</span>
          </div>
          <p className="text-2xl font-bold text-white">{voiceCallsCount}</p>
          <p className="text-xs text-slate-400 mt-1">Tunk.ai AI Calls Received</p>
        </div>
      </div>

      {/* Notification Toast */}
      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center gap-2 border animate-in fade-in ${
            message.type === 'error'
              ? 'bg-red-500/10 border-red-500/20 text-red-400'
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}
        >
          {message.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* Main Candidate Tabs Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Available Jobs with 1-Click Apply */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-400" /> Discover Open Positions ({availableJobs.length})
          </h2>

          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm bg-slate-900 rounded-2xl border border-slate-800">
              Loading open job positions...
            </div>
          ) : availableJobs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800">
              No active job openings available at the moment.
            </div>
          ) : (
            <div className="space-y-4">
              {availableJobs.map((job) => {
                const hasApplied = appliedJobIds.has(job._id);
                const isApplying = applyingJobId === job._id;

                return (
                  <div
                    key={job._id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-3 shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white">{job.title}</h3>
                        <p className="text-xs text-indigo-400 font-semibold mt-0.5">{job.companyName || 'Recruiting Partner'} • {job.location}</p>
                      </div>
                      <span className="text-[10px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-md">
                        {job.employmentType}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills?.map((skill, i) => (
                        <span key={i} className="text-[10px] bg-slate-950 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-emerald-400">{job.salaryRange}</span>
                      {hasApplied ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApply(job._id)}
                          disabled={isApplying}
                          className="flex items-center gap-1.5 py-1.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          {isApplying ? 'Evaluating...' : <><Sparkles className="w-3.5 h-3.5" /> 1-Click Apply</>}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Applications & AI Match Analytics */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" /> My Applications & AI Compatibility
          </h2>

          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm bg-slate-900 rounded-2xl border border-slate-800">
              Loading application history...
            </div>
          ) : applications.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800 space-y-2">
              <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-white">No job applications submitted yet</p>
              <p className="text-xs text-slate-500">Apply to any open job on the left to get instant AI resume matching analysis.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => {
                const jobTitle = app.jobId?.title || 'Job Opening';
                const companyName = app.jobId?.companyName || 'Hiring Company';
                const matchScore = app.matchScore || 0;
                const breakdown = app.matchBreakdown || {};

                return (
                  <div
                    key={app._id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-3 shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white">{jobTitle}</h3>
                        <p className="text-xs text-slate-400">{companyName}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-emerald-400">{matchScore}%</span>
                        <div className="text-[10px] text-slate-500 font-medium">AI Match</div>
                      </div>
                    </div>

                    {/* 5-Dimension Match Score Breakdown */}
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-3">
                      <div className="flex justify-between items-center text-[11px] pb-2 border-b border-slate-800/80">
                        <span className="text-slate-400">Application Status:</span>
                        <span className="font-bold text-indigo-400 capitalize bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          {app.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px]">
                        <div className="bg-slate-900 p-2 rounded border border-slate-800 text-center">
                          <span className="text-slate-400 block font-medium">Skills (40%)</span>
                          <span className="text-emerald-400 font-bold text-xs">{breakdown.skillsScore ?? breakdown.skillMatchPercentage ?? 0}%</span>
                        </div>
                        <div className="bg-slate-900 p-2 rounded border border-slate-800 text-center">
                          <span className="text-slate-400 block font-medium">Exp (20%)</span>
                          <span className="text-indigo-400 font-bold text-xs">{breakdown.experienceScore ?? 0}%</span>
                        </div>
                        <div className="bg-slate-900 p-2 rounded border border-slate-800 text-center">
                          <span className="text-slate-400 block font-medium">Edu (10%)</span>
                          <span className="text-purple-400 font-bold text-xs">{breakdown.educationScore ?? 0}%</span>
                        </div>
                        <div className="bg-slate-900 p-2 rounded border border-slate-800 text-center">
                          <span className="text-slate-400 block font-medium">Projects (15%)</span>
                          <span className="text-amber-400 font-bold text-xs">{breakdown.projectScore ?? 0}%</span>
                        </div>
                        <div className="bg-slate-900 p-2 rounded border border-slate-800 text-center col-span-2 sm:col-span-1">
                          <span className="text-slate-400 block font-medium">Semantic (15%)</span>
                          <span className="text-cyan-400 font-bold text-xs">{breakdown.semanticScore ?? 0}%</span>
                        </div>
                      </div>

                      {/* Matched & Missing Skills */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                        {breakdown.matchedSkills && breakdown.matchedSkills.length > 0 && (
                          <div>
                            <span className="text-emerald-400 font-semibold block mb-1">
                              ✓ Matched Skills:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {breakdown.matchedSkills.map((s, idx) => (
                                <span key={idx} className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px]">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {breakdown.missingSkills && breakdown.missingSkills.length > 0 && (
                          <div>
                            <span className="text-amber-400 font-semibold block mb-1">
                              ⚠ Skill Gaps to Improve:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {breakdown.missingSkills.map((s, idx) => (
                                <span key={idx} className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded text-[10px]">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Reasons & Recommendations */}
                      {breakdown.matchingReasons && breakdown.matchingReasons.length > 0 && (
                        <div className="pt-1 text-[10px] text-slate-400 border-t border-slate-800/80">
                          <span className="text-indigo-400 font-semibold block mb-0.5">Matching Insights:</span>
                          <ul className="list-disc list-inside space-y-0.5">
                            {breakdown.matchingReasons.map((reason, i) => (
                              <li key={i}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Interview Details if Scheduled */}
                    {app.interviewDetails?.scheduledDate && (
                      <div className="bg-purple-950/40 p-3.5 rounded-xl border border-purple-500/30 text-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-purple-400 font-bold">
                          <Calendar className="w-4 h-4" /> Interview Scheduled!
                        </div>
                        <p className="text-white font-medium">
                          Date: {new Date(app.interviewDetails.scheduledDate).toLocaleString()}
                        </p>
                        {app.interviewDetails.meetingLink && (
                          <a
                            href={app.interviewDetails.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-purple-300 underline font-semibold text-[11px] mt-1"
                          >
                            Join Video Interview <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Voice Call log if present */}
                    {app.callLogs && app.callLogs.length > 0 && (
                      <div className="bg-amber-950/30 p-3 rounded-xl border border-amber-500/20 text-xs space-y-1">
                        <div className="flex items-center justify-between text-amber-400 font-bold text-[11px]">
                          <span className="flex items-center gap-1"><PhoneCall className="w-3.5 h-3.5" /> Tunk.ai Voice Screening Call</span>
                          <span className="capitalize text-slate-400">{app.callLogs[app.callLogs.length - 1].status}</span>
                        </div>
                        <p className="text-slate-300 text-[11px] font-mono leading-relaxed">
                          {app.callLogs[app.callLogs.length - 1].transcript}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
