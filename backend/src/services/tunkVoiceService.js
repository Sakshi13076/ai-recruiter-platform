const axios = require('axios');

const normalizePhoneNumber = (phone) => {
  if (!phone) return null;

  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;

  return digits.length >= 10 ? `+${digits}` : null;
};

const getVoiceConfig = () => ({
  provider: (process.env.VOICE_PROVIDER || 'auto').toLowerCase(),
  allowSimulation: String(process.env.ALLOW_SIMULATION || 'false').toLowerCase() === 'true',

  vapiApiKey: (process.env.VAPI_API_KEY || '').trim(),
  vapiPhoneNumberId: (process.env.VAPI_PHONE_NUMBER_ID || '').trim(),
  vapiAssistantId: (process.env.VAPI_ASSISTANT_ID || '').trim(),

  retellApiKey: (process.env.RETELL_API_KEY || '').trim(),
  retellFromNumber: (process.env.RETELL_FROM_NUMBER || '').trim(),
  retellAgentId: (process.env.RETELL_AGENT_ID || '').trim(),

  tunkApiKey: (process.env.TUNK_AI_API_KEY || '').trim(),
  tunkAgentId: (process.env.TUNK_AI_AGENT_ID || '').trim(),
  tunkBaseUrl: (process.env.TUNK_AI_BASE_URL || 'https://api.tunk.ai/v1').trim(),
});

const attemptLiveCall = async (providerName, requestFn, errorMessage) => {
  try {
    const result = await requestFn();
    return {
      success: true,
      provider: providerName,
      callId: result?.data?.call_id || result?.data?.id || `call_${Date.now()}`,
      status: result?.data?.status || result?.data?.call_status || 'queued',
      simulated: false,
    };
  } catch (error) {
    console.error(`${providerName} live request error:`, error.response?.data || error.message);
    throw new Error(`${errorMessage}: ${error.response?.data?.message || error.response?.data?.error || error.message}`);
  }
};

const initiateVoiceCall = async ({ candidateName, candidatePhone, jobTitle, companyName, notes }) => {
  const config = getVoiceConfig();
  const targetPhone = normalizePhoneNumber(candidatePhone) || '+15550192834';

  if (config.provider === 'vapi' || (config.provider === 'auto' && config.vapiApiKey)) {
    if (!config.vapiApiKey) {
      throw new Error('Vapi.ai is selected but VAPI_API_KEY is missing.');
    }

    return await attemptLiveCall(
      'vapi.ai',
      () => axios.post(
        'https://api.vapi.ai/call/phone',
        {
          phoneNumberId: config.vapiPhoneNumberId,
          assistantId: config.vapiAssistantId,
          customer: { number: targetPhone, name: candidateName },
          assistantOverrides: {
            variableValues: {
              candidate_name: candidateName,
              job_title: jobTitle,
              company_name: companyName,
              notes: notes || 'Recruiter screening call',
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${config.vapiApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        }
      ),
      'Live Vapi.ai call failed'
    );
  }

  if (config.provider === 'retell' || (config.provider === 'auto' && config.retellApiKey)) {
    if (!config.retellApiKey) {
      throw new Error('Retell AI is selected but RETELL_API_KEY is missing.');
    }

    return await attemptLiveCall(
      'retell.ai',
      () => axios.post(
        'https://api.retellai.com/v2/create-phone-call',
        {
          from_number: config.retellFromNumber,
          to_number: targetPhone,
          override_agent_id: config.retellAgentId,
          retell_llm_dynamic_variables: {
            candidate_name: candidateName,
            job_title: jobTitle,
            company_name: companyName,
            custom_notes: notes || 'Recruiter screening call',
          },
        },
        {
          headers: {
            Authorization: `Bearer ${config.retellApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        }
      ),
      'Live Retell AI call failed'
    );
  }

  if (config.provider === 'tunk' || (config.provider === 'auto' && config.tunkApiKey)) {
    if (!config.tunkApiKey) {
      throw new Error('Tunk.ai is selected but TUNK_AI_API_KEY is missing.');
    }
    if (!config.tunkAgentId) {
      throw new Error('Tunk.ai call requires TUNK_AI_AGENT_ID to be set in your environment.');
    }

    return await attemptLiveCall(
      'tunk.ai',
      () => axios.post(
        `${config.tunkBaseUrl}/calls/dispatch`,
        {
          agent_id: config.tunkAgentId,
          recipient_phone: targetPhone,
          candidate_name: candidateName,
          prompt_variables: {
            candidate_name: candidateName,
            job_title: jobTitle,
            company_name: companyName,
            custom_notes: notes || 'Initial recruiter screening call',
          },
        },
        {
          headers: {
            Authorization: `Bearer ${config.tunkApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      ),
      'Live Tunk.ai call failed'
    );
  }

  if (config.allowSimulation) {
    return {
      success: true,
      provider: 'Voice AI Engine (Simulated)',
      callId: `voice_sim_${Math.random().toString(36).substring(2, 10)}`,
      status: 'completed',
      simulated: true,
      transcript: `[Voice AI Agent]: Hello ${candidateName}! Calling regarding your application for ${jobTitle} at ${companyName}.\n[${candidateName}]: Hello! Yes, I am very interested in this role.\n[Voice AI Agent]: Excellent! Could you share a quick overview of your relevant experience?\n[${candidateName}]: I have worked on full-stack web platforms and microservices.\n[Voice AI Agent]: Thank you! The recruiting team will schedule the technical interview round next.`,
      sentiment: 'positive',
    };
  }

  throw new Error('No live voice provider credentials are configured. Set TUNK_AI_API_KEY and TUNK_AI_AGENT_ID or another provider key to make a real call.');
};

module.exports = {
  initiateVoiceCall,
};
