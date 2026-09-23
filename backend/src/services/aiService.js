const axios = require('axios');

const getAIServiceUrl = () => process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

const checkAIHealth = async () => {
  try {
    const url = `${getAIServiceUrl()}/health`;
    const response = await axios.get(url, { timeout: 3000 });
    return {
      connected: true,
      data: response.data,
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message,
    };
  }
};

const matchCandidateToJob = async (candidateSkills = [], requiredSkills = [], candidateExp = 0, requiredExp = 0, resumeText = '') => {
  try {
    const url = `${getAIServiceUrl()}/match-job`;
    const response = await axios.post(url, {
      candidate_skills: candidateSkills,
      required_skills: requiredSkills,
      candidate_experience_years: candidateExp,
      required_experience_years: requiredExp,
      resume_text: resumeText,
    }, { timeout: 5000 });

    if (response.data && response.data.data) {
      return response.data.data;
    }
    throw new Error('Invalid response from AI engine');
  } catch (error) {
    console.warn('AI Match fallback activated:', error.message);
    // Fallback matching calculation if AI microservice is unreachable
    const normCand = candidateSkills.map(s => s.lowerCase?.() || String(s).toLowerCase());
    const normReq = requiredSkills.map(s => s.lowerCase?.() || String(s).toLowerCase());
    const matched = requiredSkills.filter((s, idx) => normCand.includes(normReq[idx]));
    const missing = requiredSkills.filter((s, idx) => !normCand.includes(normReq[idx]));
    const ratio = requiredSkills.length > 0 ? matched.length / requiredSkills.length : 1.0;
    const score = Math.round(ratio * 70 + (candidateExp >= requiredExp ? 30 : 15));

    return {
      score: Math.min(score, 100),
      matched_skills: matched,
      missing_skills: missing,
      skill_match_percentage: Math.round(ratio * 100),
      summary: score >= 75 ? 'Strong Candidate Match' : 'Partial Match',
    };
  }
};

module.exports = {
  checkAIHealth,
  matchCandidateToJob,
};
