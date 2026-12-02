const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PDFParse } = require('pdf-parse');

// Comprehensive skill taxonomy covering Software Engineering, Data/AI, Cloud/DevOps, and UI/UX Design
const KNOWN_SKILLS = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'R',
  // Frontend & UI/UX
  'HTML', 'HTML5', 'CSS', 'CSS3', 'React', 'React.js', 'React Native', 'Next.js', 'Vue.js', 'Angular', 'Svelte',
  'Tailwind CSS', 'Bootstrap', 'Sass', 'SCSS', 'Material UI', 'Chakra UI', 'Redux', 'jQuery', 'Webflow', 'Framer',
  'Figma', 'Adobe XD', 'Sketch', 'Adobe Photoshop', 'Adobe Illustrator', 'InVision', 'Zeplin', 'Canva',
  'UI Design', 'UX Design', 'UI/UX Design', 'User Interface Design', 'User Experience Design',
  'Wireframing', 'Prototyping', 'Design Systems', 'Typography', 'Color Theory', 'Visual Design',
  'Responsive Design', 'User Research', 'Usability Testing', 'Interaction Design', 'Accessibility',
  // Backend & APIs
  'Node.js', 'Express.js', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'ASP.NET', 'GraphQL', 'REST API', 'Microservices',
  // Databases & ORM
  'SQL', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Firebase', 'Supabase', 'SQLAlchemy', 'Prisma', 'Mongoose', 'DynamoDB',
  // DevOps, Cloud & Tools
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git', 'GitHub', 'GitLab', 'CI/CD', 'Linux', 'Vercel', 'Render', 'Netlify',
  'Jira', 'Postman', 'Webpack', 'Vite',
  // Data & AI/ML
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'XGBoost', 'Pandas', 'NumPy',
  'Apache Spark', 'ETL', 'Data Warehousing', 'Streamlit', 'Natural Language Processing', 'Computer Vision',
];

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractXmlText(xmlString) {
  if (!xmlString) return '';
  // Remove non-content positioning / drawing metadata blocks before extracting text
  const cleanedXml = xmlString
    .replace(/<wp:positionH[\s\S]*?<\/wp:positionH>/g, '')
    .replace(/<wp:positionV[\s\S]*?<\/wp:positionV>/g, '')
    .replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/g, '')
    .replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, '');

  // Insert structural whitespace/newlines for WordprocessingML elements
  const structured = cleanedXml
    .replace(/<w:tab[^>]*\/>/g, '\t')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:tc>/g, ' | ')
    .replace(/<[^>]+>/g, '');

  return decodeXmlEntities(structured)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/**
 * Pure-Node ZIP parser to extract XML text from .docx archives without external dependencies.
 * Reads Central Directory to handle streaming/data-descriptor ZIP files reliably.
 */
function extractTextFromDocxBuffer(buffer) {
  // Locate End of Central Directory (EOCD) signature: 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid DOCX/ZIP archive: EOCD not found');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  const xmlParts = [];
  let offset = cdOffset;

  for (let idx = 0; idx < totalEntries && offset + 46 <= buffer.length; idx++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;

    const compressionMethod = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const fileNameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);

    const fileName = buffer.toString('utf8', offset + 46, offset + 46 + fileNameLen);
    offset += 46 + fileNameLen + extraLen + commentLen;

    const isTargetXml =
      fileName === 'word/document.xml' ||
      /^word\/header\d*\.xml$/i.test(fileName) ||
      /^word\/footer\d*\.xml$/i.test(fileName);

    if (!isTargetXml) continue;

    // Parse Local File Header to find exact start of compressed payload
    if (localHeaderOffset + 30 > buffer.length) continue;
    if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

    const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) continue;

    const compressedData = buffer.subarray(dataStart, dataEnd);
    let xmlBytes;
    if (compressionMethod === 0) {
      xmlBytes = compressedData;
    } else if (compressionMethod === 8) {
      xmlBytes = zlib.inflateRawSync(compressedData);
    } else {
      continue;
    }

    const xmlText = extractXmlText(xmlBytes.toString('utf8'));
    if (xmlText) {
      // Put document.xml first, headers/footers around it
      if (fileName === 'word/document.xml') {
        xmlParts.unshift(xmlText);
      } else {
        xmlParts.push(xmlText);
      }
    }
  }

  return xmlParts.join('\n').trim();
}

async function extractTextFromResumeFile(filePath, mimetype = '', originalName = '') {
  if (!filePath || !fs.existsSync(filePath)) {
    return '';
  }

  const ext = path.extname(originalName || filePath).toLowerCase();
  const dataBuffer = fs.readFileSync(filePath);

  if (ext === '.pdf' || mimetype === 'application/pdf') {
    const parser = new PDFParse({ data: dataBuffer });
    try {
      const result = await parser.getText();
      return (result?.text || '').replace(/\r\n/g, '\n').trim();
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (
    ext === '.docx' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    (dataBuffer.length >= 2 && dataBuffer[0] === 0x50 && dataBuffer[1] === 0x4b)
  ) {
    return extractTextFromDocxBuffer(dataBuffer);
  }

  if (ext === '.txt' || mimetype.startsWith('text/')) {
    return dataBuffer.toString('utf8').trim();
  }

  // Legacy binary .doc fallback: extract readable ASCII runs
  const raw = dataBuffer.toString('latin1');
  const runs = raw.match(/[A-Za-z0-9\s.,;:'"()\/+\-#@&|]{5,}/g) || [];
  return runs.join(' ').replace(/\s+/g, ' ').trim();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitSkillList(rawSkills = []) {
  const result = [];
  const categoryPattern = /\b(languages|web\s*development|frontend|backend|databases|tools\s*&\s*platforms|tools|platforms|frameworks|cloud|design\s*tools|design|technical\s*skills|other\s*skills)\s*:/gi;

  for (const raw of rawSkills) {
    if (!raw || typeof raw !== 'string') continue;
    const replaced = raw.replace(categoryPattern, ',');
    const parts = replaced.split(/[,;\n|•]+/);
    for (let part of parts) {
      part = part.replace(/^[\s\-–—:.*•]+|[\s.,;:*•]+$/g, '').trim();
      if (part && part.length <= 60) {
        result.push(part);
      }
    }
  }
  return Array.from(new Set(result));
}

function parseResumeLocally(text = '') {
  if (!text || typeof text !== 'string') {
    return {
      extracted_skills: [],
      extracted_experience: [],
      extracted_education: [],
      extracted_projects: [],
      email: null,
      phone: null,
      summary: '',
    };
  }

  const lowerText = text.toLowerCase();
  const extractedSkills = [];
  for (const skill of KNOWN_SKILLS) {
    const pattern = new RegExp(`(?<![a-zA-Z0-9+#])${escapeRegex(skill.toLowerCase())}(?![a-zA-Z0-9+#])`, 'i');
    if (pattern.test(lowerText)) {
      extractedSkills.push(skill);
    }
  }

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);

  return {
    extracted_skills: Array.from(new Set(extractedSkills)),
    extracted_experience: [],
    extracted_education: [],
    extracted_projects: [],
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0] : null,
    summary: text.slice(0, 350).trim(),
  };
}

module.exports = {
  KNOWN_SKILLS,
  extractTextFromDocxBuffer,
  extractTextFromResumeFile,
  splitSkillList,
  parseResumeLocally,
};
