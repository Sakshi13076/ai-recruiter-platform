const axios = require('axios');
const { localCalculateMatch } = require('../utils/localMatcher');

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

const matchCandidateToJob = async (matchPayload = {}) => {
  const {
    candidateId = '',
    jobId = '',
    candidateSkills = [],
    requiredSkills = [],
    candidateExp = 0,
    requiredExp = 0,
    resumeText = '',
    candidateEducation = [],
    jobEducationReq = '',
    candidateProjects = [],
    candidateExperienceList = [],
    candidateSummary = '',
    jobTitle = '',
    jobDescription = '',
  } = matchPayload;

  try {
    const url = `${getAIServiceUrl()}/match-job`;
    console.log(`[Matching Engine] Invoking AI microservice at ${url}...`);

    const response = await axios.post(
      url,
      {
        candidate_id: candidateId,
        job_id: jobId,
        candidate_skills: candidateSkills,
        required_skills: requiredSkills,
        candidate_experience_years: candidateExp,
        required_experience_years: requiredExp,
        resume_text: resumeText,
        candidate_education: candidateEducation,
        job_education_req: jobEducationReq,
        candidate_projects: candidateProjects,
        candidate_experience_list: candidateExperienceList,
        candidate_summary: candidateSummary,
        job_title: jobTitle,
        job_description: jobDescription,
      },
      { timeout: 7000 }
    );

    if (response.data && response.data.data) {
      console.log(`[Matching Engine] AI engine calculated score: ${response.data.data.matchScore}`);
      return response.data.data;
    }
    throw new Error('Invalid response structure from AI microservice');
  } catch (error) {
    console.warn('[Matching Engine Warning] AI microservice call failed or unreachable:', error.message);
    console.warn('[Matching Engine] Executing 5-dimension local matching engine...');
    return localCalculateMatch(matchPayload);
  }
};

module.exports = {
  checkAIHealth,
  matchCandidateToJob,
};
