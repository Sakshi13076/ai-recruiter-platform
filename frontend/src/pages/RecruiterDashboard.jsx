import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import {
  Users, Briefcase, Calendar, PhoneCall, PlusCircle, ShieldCheck, ArrowRight, Sparkles, CheckCircle2, AlertCircle, Award, ChevronRight, FileText
} from 'lucide-react';
import CreateJobModal from '../components/CreateJobModal';
import VoiceCallModal from '../components/VoiceCallModal';
import ScheduleInterviewModal from '../components/ScheduleInterviewModal';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  // Modals state
  const [isCreateJobOpen, setIsCreateJobOpen] = useState(false);
  const [voiceCallTarget, setVoiceCallTarget] = useState(null);
  const [interviewTarget, setInterviewTarget] = useState(null);

  const fetchProfileAndJobs = async () => {
    try {
      setLoadingJobs(true);
      const [profRes, jobsRes] = await Promise.all([
        axiosClient.get('/recruiters/profile').catch(() => ({ recruiter: null })),
        axiosClient.get('/jobs/recruiter'),
      ]);

      setProfile(profRes.recruiter);
      setJobs(jobsRes.jobs || []);
      if (jobsRes.jobs && jobsRes.jobs.length > 0) {
        setSelectedJob(jobsRes.jobs[0]);
      }
      setLoadingJobs(false);
    } catch (err) {
      console.error('Failed to load recruiter data:', err);
      setLoadingJobs(false);
    }
  };

  const fetchApplicantsForJob = async (jobId) => {
    if (!jobId) return;
    try {
      setLoadingApplicants(true);
      const res = await axiosClient.get(`/applications/job/${jobId}`);
      setApplicants(res.applications || []);
      setLoadingApplicants(false);
    } catch (err) {
      console.error('Failed to fetch job applicants:', err);
      setApplicants([]);
      setLoadingApplicants(false);
    }
  };

  useEffect(() => {
    fetchProfileAndJobs();
  }, []);

  useEffect(() => {
    if (selectedJob?._id) {
      fetchApplicantsForJob(selectedJob._id);
    }
  }, [selectedJob]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await axiosClient.put(`/applications/${appId}/status`, { status: newStatus });
      fetchApplicantsForJob(selectedJob._id);
    } catch (err) {
      console.error('Failed to update applicant status:', err);
    }
  };

  const totalCallsInitiated = applicants.reduce((acc, app) => acc + (app.callLogs?.length || 0), 0);
  const totalInterviewsScheduled = applicants.filter(a => a.status === 'interview_scheduled').length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Welcome & Action Banner */}
      <div className="bg-gradient-to-r from-purple-900/60 via-slate-900 to-slate-900 border border-purple-500/20 rounded-2xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold mb-3">
              Recruiter Command Portal
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Post job openings, view AI candidate match rankings, trigger automated Tunk.ai Voice AI screening calls, and schedule interviews.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setIsCreateJobOpen(true)}
              className="flex items-center justify-center gap-2 py-3 px-5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/20 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> Post New Job
            </button>
            <Link
              to="/recruiter/profile"
              className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition-all"
            >
              Company Profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-purple-400 mb-3">
            <Briefcase className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Active Jobs</span>
          </div>
          <p className="text-2xl font-bold text-white">{jobs.length}</p>
          <p className="text-xs text-slate-400 mt-1">Posted Positions</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-indigo-400 mb-3">
            <Users className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Applicants</span>
          </div>
          <p className="text-2xl font-bold text-white">{applicants.length}</p>
          <p className="text-xs text-slate-400 mt-1">Candidates in Pipeline</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-emerald-400 mb-3">
            <Calendar className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Interviews</span>
          </div>
          <p className="text-2xl font-bold text-white">{totalInterviewsScheduled}</p>
          <p className="text-xs text-slate-400 mt-1">Scheduled Sessions</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
          <div className="flex items-center justify-between text-amber-400 mb-3">
            <PhoneCall className="w-5 h-5" />
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Voice Agent</span>
          </div>
          <p className="text-2xl font-bold text-white">{totalCallsInitiated}</p>
          <p className="text-xs text-slate-400 mt-1">Tunk.ai Voice Calls Triggered</p>
        </div>
      </div>

      {/* Main Job & Applicant Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Posted Jobs Selector */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-purple-400" /> Posted Openings ({jobs.length})
            </h2>
          </div>

          {loadingJobs ? (
            <div className="p-8 text-center text-slate-500 text-sm bg-slate-900 rounded-2xl border border-slate-800">
              Loading jobs...
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-white">No active job listings</p>
              <p className="text-xs text-slate-500">Create your first job posting to start receiving AI-matched applications.</p>
              <button
                onClick={() => setIsCreateJobOpen(true)}
                className="mt-2 py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl"
              >
                Post Job
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => {
                const isSelected = selectedJob?._id === job._id;
                return (
                  <div
                    key={job._id}
                    onClick={() => setSelectedJob(job)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-950/40 border-purple-500/50 shadow-lg shadow-purple-950/30'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white">{job.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{job.department} • {job.location}</p>
                      </div>
                      <span className="text-[10px] font-semibold bg-slate-950 px-2.5 py-1 rounded-md text-slate-300 border border-slate-800">
                        {job.employmentType}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-purple-400 font-mono font-semibold">{job.salaryRange}</span>
                      <span className="text-slate-400 text-[11px] flex items-center gap-1">
                        Req: {job.experienceYears}y exp <ChevronRight className="w-3 h-3 text-purple-400" />
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {job.requiredSkills?.slice(0, 4).map((s, idx) => (
                        <span key={idx} className="text-[10px] bg-slate-950 text-slate-400 px-2 py-0.5 rounded border border-slate-800">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: AI Candidate Match Leaderboard */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" /> AI Applicant Match Leaderboard
              </h2>
              {selectedJob && (
                <p className="text-xs text-slate-400 mt-0.5">
                  Showing pre-ranked candidate applications for <strong className="text-purple-400">{selectedJob.title}</strong>
                </p>
              )}
            </div>
            {applicants.length > 0 && (
              <span className="text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full">
                AI Sorted by Match %
              </span>
            )}
          </div>

          {loadingApplicants ? (
            <div className="p-12 text-center text-slate-500 text-sm bg-slate-900 rounded-2xl border border-slate-800">
              Evaluating AI resume matching scores...
            </div>
          ) : applicants.length === 0 ? (
            <div className="p-12 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <Users className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-white">No applications received yet for this position</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                When candidates submit applications, the Python FastAPI microservice automatically scores their skills and resume alignment.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {applicants.map((app, idx) => {
                const candidateName = app.candidateId?.name || 'Applicant';
                const candidateEmail = app.candidateId?.email || '';
                const candidatePhone = app.candidateId?.phone || '';
                const matchScore = app.matchScore ?? 0;
                const matchBreakdown = app.matchBreakdown || {};
                const candidateProfile = app.candidateProfile || {};

                return (
                  <div
                    key={app._id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-4 shadow-xl"
                  >
                    {/* Header: Candidate Info & Match Score */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 font-bold text-base shrink-0">
                          #{idx + 1}
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white flex items-center gap-2">
                            {candidateName}
                            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded capitalize">
                              {app.status.replace('_', ' ')}
                            </span>
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {candidateEmail} • <span className="text-indigo-400 font-mono">{candidatePhone || 'No phone set'}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="text-right">
                          <div className="text-2xl font-black text-emerald-400">{matchScore}%</div>
                          <div className="text-[10px] text-slate-500 font-medium">AI Match Score</div>
                        </div>
                      </div>
                    </div>

                    {/* 5-Dimension Match Score Breakdown Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px] bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                      <div className="bg-slate-900 p-2 rounded border border-slate-800/80 text-center">
                        <span className="text-slate-400 block font-medium">Skills (40%)</span>
                        <span className="text-emerald-400 font-bold text-xs">{matchBreakdown.skillsScore ?? matchBreakdown.skillMatchPercentage ?? 0}%</span>
                      </div>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800/80 text-center">
                        <span className="text-slate-400 block font-medium">Exp (20%)</span>
                        <span className="text-indigo-400 font-bold text-xs">{matchBreakdown.experienceScore ?? 0}%</span>
                      </div>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800/80 text-center">
                        <span className="text-slate-400 block font-medium">Edu (10%)</span>
                        <span className="text-purple-400 font-bold text-xs">{matchBreakdown.educationScore ?? 0}%</span>
                      </div>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800/80 text-center">
                        <span className="text-slate-400 block font-medium">Projects (15%)</span>
                        <span className="text-amber-400 font-bold text-xs">{matchBreakdown.projectScore ?? 0}%</span>
                      </div>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800/80 text-center col-span-2 sm:col-span-1">
                        <span className="text-slate-400 block font-medium">Semantic (15%)</span>
                        <span className="text-cyan-400 font-bold text-xs">{matchBreakdown.semanticScore ?? 0}%</span>
                      </div>
                    </div>

                    {/* Matched vs Missing Skills Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/60">
                      <div>
                        <span className="text-emerald-400 font-semibold text-[11px] block mb-1">
                          ✓ Matched Skills ({matchBreakdown.matchedSkills?.length || 0}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {matchBreakdown.matchedSkills?.length > 0 ? (
                            matchBreakdown.matchedSkills.map((s, i) => (
                              <span key={i} className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-medium">
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-500 italic text-[11px]">No skill overlaps</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="text-amber-400 font-semibold text-[11px] block mb-1">
                          ⚠ Missing Skills ({matchBreakdown.missingSkills?.length || 0}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {matchBreakdown.missingSkills?.length > 0 ? (
                            matchBreakdown.missingSkills.map((s, i) => (
                              <span key={i} className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded text-[10px] font-medium">
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-emerald-400 italic text-[11px]">Matches all required skills!</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* AI Matching Reasons & Recommendations */}
                    {(matchBreakdown.matchingReasons?.length > 0 || matchBreakdown.recommendations?.length > 0) && (
                      <div className="bg-purple-950/20 p-3 rounded-xl border border-purple-500/20 text-xs space-y-1">
                        <span className="text-purple-400 font-bold text-[11px] flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> AI Matching Rationales & Recommendations:
                        </span>
                        <ul className="list-disc list-inside text-slate-300 text-[11px] space-y-0.5 pl-1">
                          {matchBreakdown.matchingReasons?.map((reason, i) => (
                            <li key={i}>{reason}</li>
                          ))}
                          {matchBreakdown.recommendations?.map((rec, i) => (
                            <li key={`rec-${i}`} className="text-amber-300">{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Actions: Voice Call, Schedule Interview, Update Status */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 font-medium">Status:</span>
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app._id, e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-purple-500 capitalize"
                        >
                          <option value="applied">Applied</option>
                          <option value="screening">Screening</option>
                          <option value="interview_scheduled">Interview Scheduled</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                          <option value="offered">Offered</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setVoiceCallTarget(app)}
                          className="flex items-center gap-1.5 py-1.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold rounded-xl transition-all"
                        >
                          <PhoneCall className="w-3.5 h-3.5" /> Trigger Voice AI Call
                        </button>

                        <button
                          onClick={() => setInterviewTarget(app)}
                          className="flex items-center gap-1.5 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                        >
                          <Calendar className="w-3.5 h-3.5" /> Schedule Interview
                        </button>
                      </div>
                    </div>

                    {/* Call logs history if available */}
                    {app.callLogs && app.callLogs.length > 0 && (
                      <div className="mt-3 bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-1.5">
                        <div className="flex items-center justify-between text-amber-400 font-semibold text-[11px]">
                          <span className="flex items-center gap-1"><PhoneCall className="w-3 h-3" /> Tunk.ai Voice Call History</span>
                          <span>{new Date(app.callLogs[app.callLogs.length - 1].timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-slate-300 font-mono text-[11px] leading-relaxed">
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

      {/* Modals */}
      <CreateJobModal
        isOpen={isCreateJobOpen}
        onClose={() => setIsCreateJobOpen(false)}
        onJobCreated={fetchProfileAndJobs}
      />

      <VoiceCallModal
        isOpen={!!voiceCallTarget}
        onClose={() => setVoiceCallTarget(null)}
        application={voiceCallTarget}
        onCallDispatched={() => fetchApplicantsForJob(selectedJob._id)}
      />

      <ScheduleInterviewModal
        isOpen={!!interviewTarget}
        onClose={() => setInterviewTarget(null)}
        application={interviewTarget}
        onInterviewScheduled={() => fetchApplicantsForJob(selectedJob._id)}
      />
    </div>
  );
}
