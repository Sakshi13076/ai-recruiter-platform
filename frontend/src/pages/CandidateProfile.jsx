import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export default function CandidateProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const [resumeUrl, setResumeUrl] = useState('');
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [summary, setSummary] = useState('');
  const [location, setLocation] = useState('');

  // Experience state
  const [experience, setExperience] = useState([]);
  const [expCompany, setExpCompany] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expStartDate, setExpStartDate] = useState('');
  const [expEndDate, setExpEndDate] = useState('');

  // Education state
  const [education, setEducation] = useState([]);
  const [eduSchool, setEduSchool] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduField, setEduField] = useState('');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await axiosClient.get('/candidates/profile');
      if (data.candidate) {
        setResumeUrl(data.candidate.resumeUrl || '');
        setSkills(data.candidate.skills || []);
        setSummary(data.candidate.profile?.summary || '');
        setLocation(data.candidate.profile?.location || '');
        setExperience(data.candidate.experience || []);
        setEducation(data.candidate.education || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch candidate profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    setMessage(null);
    setError(null);

    try {
      const response = await axiosClient.post('/candidates/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumeUrl(response.resumeUrl);
      if (response.candidate) {
        setSkills(response.candidate.skills || []);
        if (response.candidate.profile?.summary) {
          setSummary(response.candidate.profile.summary);
        }
      }
      setMessage('Resume uploaded and parsed successfully!');
    } catch (err) {
      setError(err.message || 'Failed to upload resume file');
    } finally {
      setUploading(false);
    }
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    const incoming = newSkill
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const existingLower = new Set(skills.map((s) => s.toLowerCase()));
    const toAdd = incoming.filter((s) => !existingLower.has(s.toLowerCase()));
    if (toAdd.length > 0) {
      setSkills([...skills, ...toAdd]);
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleAddExperience = (e) => {
    e.preventDefault();
    if (!expCompany.trim() || !expTitle.trim()) return;
    setExperience([
      ...experience,
      {
        company: expCompany,
        title: expTitle,
        startDate: expStartDate,
        endDate: expEndDate,
      },
    ]);
    setExpCompany('');
    setExpTitle('');
    setExpStartDate('');
    setExpEndDate('');
  };

  const handleRemoveExperience = (index) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const handleAddEducation = (e) => {
    e.preventDefault();
    if (!eduSchool.trim() || !eduDegree.trim()) return;
    setEducation([
      ...education,
      { school: eduSchool, degree: eduDegree, fieldOfStudy: eduField },
    ]);
    setEduSchool('');
    setEduDegree('');
    setEduField('');
  };

  const handleRemoveEducation = (index) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      await axiosClient.put('/candidates/profile', {
        skills,
        experience,
        education,
        profile: { summary, location },
      });
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Failed to update candidate profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-6 gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Step 3 Candidate Setup
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Candidate Profile & Resume</h1>
          <p className="text-slate-400 text-sm mt-1">Upload your resume and customize your skills for AI Job Matching</p>
        </div>

        <button
          onClick={handleSaveProfile}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Profile
        </button>
      </div>

      {message && (
        <div className="p-4 bg-emerald-950/60 border border-emerald-900/60 text-emerald-300 text-sm rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-950/60 border border-rose-900/60 text-rose-300 text-sm rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Resume File Upload Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Resume Document</h2>
              <p className="text-xs text-slate-400">PDF or Word (.doc, .docx) up to 5MB</p>
            </div>
          </div>
          {resumeUrl && (
            <a
              href={`http://localhost:5000${resumeUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-lg transition-colors font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Uploaded File
            </a>
          )}
        </div>

        <div className="border-2 border-dashed border-slate-800 hover:border-indigo-500/50 rounded-xl p-8 text-center transition-colors bg-slate-950/50 relative">
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleResumeUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="flex flex-col items-center justify-center gap-2">
            <UploadCloud className="w-10 h-10 text-indigo-400 animate-bounce" />
            {uploading ? (
              <p className="text-sm text-indigo-400 font-semibold flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Uploading resume...
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-200">
                  Click or drag resume file to upload
                </p>
                <p className="text-xs text-slate-500">
                  {resumeUrl ? `Current file: ${resumeUrl.split('/').pop()}` : 'No resume uploaded yet'}
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Summary & Location */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-bold text-white">Personal Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Location / Timezone</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. San Francisco, CA (UTC-7)"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Professional Summary</label>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Brief description of your background, career focus, and strengths..."
            className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Skills Manager */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-bold text-white">Technical Skills</h2>

        <form onSubmit={handleAddSkill} className="flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="e.g. Python, React, MongoDB, FastAPI"
            className="flex-grow px-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm rounded-lg transition-all"
          >
            <Plus className="w-4 h-4" /> Add Skill
          </button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {skills.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No skills added yet.</p>
          ) : (
            skills.map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 bg-indigo-950/60 border border-indigo-800/80 text-indigo-300 text-xs px-3 py-1 rounded-full font-medium"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-rose-400 transition-colors"
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
      </div>

      {/* Experience Builder */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-400" />
            Work Experience
          </h2>
        </div>

        <form onSubmit={handleAddExperience} className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
          <input
            type="text"
            placeholder="Company Name"
            value={expCompany}
            onChange={(e) => setExpCompany(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
          />
          <input
            type="text"
            placeholder="Job Title"
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
          />
          <input
            type="text"
            placeholder="Start (e.g. 2022)"
            value={expStartDate}
            onChange={(e) => setExpStartDate(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="End (e.g. Present)"
              value={expEndDate}
              onChange={(e) => setExpEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shrink-0"
            >
              Add
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {experience.map((exp, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-950/40 border border-slate-800 rounded-xl text-xs">
              <div>
                <p className="font-bold text-white">{exp.title} <span className="text-slate-400 font-normal">at {exp.company}</span></p>
                <p className="text-[11px] text-slate-500">{exp.startDate} - {exp.endDate || 'Present'}</p>
              </div>
              <button onClick={() => handleRemoveExperience(i)} className="text-slate-500 hover:text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Education Builder */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-purple-400" />
          Education & Credentials
        </h2>

        <form onSubmit={handleAddEducation} className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
          <input
            type="text"
            placeholder="School / University"
            value={eduSchool}
            onChange={(e) => setEduSchool(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
          />
          <input
            type="text"
            placeholder="Degree (e.g. B.Tech CS)"
            value={eduDegree}
            onChange={(e) => setEduDegree(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Field of Study"
              value={eduField}
              onChange={(e) => setEduField(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shrink-0"
            >
              Add
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {education.map((edu, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-950/40 border border-slate-800 rounded-xl text-xs">
              <div>
                <p className="font-bold text-white">{edu.degree} <span className="text-slate-400 font-normal">({edu.fieldOfStudy})</span></p>
                <p className="text-[11px] text-slate-500">{edu.school}</p>
              </div>
              <button onClick={() => handleRemoveEducation(i)} className="text-slate-500 hover:text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
