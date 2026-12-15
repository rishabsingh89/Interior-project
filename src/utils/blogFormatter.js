// =====================================================
// EFIVE STUDIO — blogFormatter.js
// Automatically turns personal writing into editorial
// sections, clean lead excerpts, takeaways & studio tips.
// =====================================================

const HEADING_MARKER_RE = /^#{1,3}\s+(.+)$/;
const BULLET_MARKER_RE = /^(?:[-*•]+|\d+[.)])\s+(.+)$/;
const TIP_MARKER_RE = /^(?:tip|pro tip|note|studio tip|insight)\s*:\s*(.+)$/i;
const QUOTE_MARKER_RE = /^>\s*(.+)$/;
const TAKEAWAYS_HEADER_RE = /^(?:key takeaways?|highlights?|summary points?)\s*:?\s*$/i;

function isLikelyStandaloneHeading(line, nextLine) {
  if (!line || line.length > 68) return false;
  if (/^https?:\/\//i.test(line)) return false;
  if (/[.!?]$/.test(line)) return false;
  if (line.endsWith(':')) return true;
  if (nextLine && nextLine.trim() && !BULLET_MARKER_RE.test(nextLine.trim())) {
    const wordCount = line.split(/\s+/).filter(Boolean).length;
    return wordCount >= 2 && wordCount <= 9 && /^[A-Z0-9]/.test(line);
  }
  return false;
}

function summarizeLeadText(text = '') {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= 185) return clean;
  const sentenceMatch = clean.match(/^.{60,185}?[.!?](?=\s|$)/);
  if (sentenceMatch) return sentenceMatch[0].trim();
  return `${clean.slice(0, 178).replace(/\s+\S*$/, '')}...`;
}

/**
 * Parses a personal blog description into structured editorial blocks
 * (lead excerpt, titled sections, takeaway highlights, studio tip callout,
 * and automatic read time estimate).
 */
export function parseSmartBlogDescription(rawText = '', explicitExcerpt = '') {
  const source = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const lines = source ? source.split('\n') : [];

  const leadParagraphs = [];
  const sections = [];
  const highlights = [];
  const tips = [];

  let currentSection = null;
  let paragraphBuffer = [];
  let inTakeawaysBlock = false;

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(' ').replace(/\s+/g, ' ').trim();
    paragraphBuffer = [];
    if (!text) return;

    if (currentSection) {
      currentSection.paragraphs.push(text);
    } else if (leadParagraphs.length === 0) {
      leadParagraphs.push(text);
    } else {
      currentSection = { heading: 'Design Perspective', paragraphs: [text] };
      sections.push(currentSection);
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    const nextLine = lines[i + 1] || '';

    if (!line) {
      flushParagraph();
      continue;
    }

    if (TAKEAWAYS_HEADER_RE.test(line)) {
      flushParagraph();
      inTakeawaysBlock = true;
      continue;
    }

    const tipMatch = line.match(TIP_MARKER_RE) || line.match(QUOTE_MARKER_RE);
    if (tipMatch) {
      flushParagraph();
      inTakeawaysBlock = false;
      tips.push(tipMatch[1].trim());
      continue;
    }

    const bulletMatch = line.match(BULLET_MARKER_RE);
    if (bulletMatch) {
      flushParagraph();
      highlights.push(bulletMatch[1].trim());
      continue;
    }

    const mdHeadingMatch = line.match(HEADING_MARKER_RE);
    if (mdHeadingMatch) {
      flushParagraph();
      inTakeawaysBlock = false;
      const heading = mdHeadingMatch[1].replace(/:$/, '').trim();
      if (heading) {
        currentSection = { heading, paragraphs: [] };
        sections.push(currentSection);
      }
      continue;
    }

    if (isLikelyStandaloneHeading(line, nextLine)) {
      flushParagraph();
      inTakeawaysBlock = false;
      const heading = line.replace(/:$/, '').trim();
      if (heading) {
        currentSection = { heading, paragraphs: [] };
        sections.push(currentSection);
        continue;
      }
    }

    if (inTakeawaysBlock) {
      highlights.push(line);
      continue;
    }

    paragraphBuffer.push(line);
  }

  flushParagraph();

  const populatedSections = sections
    .map((sec) => ({
      heading: sec.heading,
      body: sec.paragraphs.join('\n\n').trim(),
    }))
    .filter((sec) => sec.body || sec.heading);

  const rawLead = leadParagraphs.join(' ').trim();
  const firstSectionBody = populatedSections[0]?.body || '';
  const excerpt = String(explicitExcerpt || '').trim() || summarizeLeadText(rawLead || firstSectionBody || highlights.join(' '));
  const fullLead = rawLead || '';

  const wordCount = source ? source.split(/\s+/).filter(Boolean).length : 0;
  const readMinutes = Math.max(2, Math.ceil(wordCount / 160));
  const readTime = wordCount > 0 ? `${readMinutes} min read` : '3 min read';

  return {
    lead: fullLead,
    excerpt,
    sections: populatedSections,
    highlights,
    tip: tips[0] || '',
    wordCount,
    readTime,
  };
}

/**
 * Reconstructs clean personal description text from an existing structured blog post
 * so pre-seeded studio articles open naturally inside the single description editor.
 */
export function blogPostToRawDescription(post, { includeExcerpt = true } = {}) {
  if (!post) return '';
  if (typeof post.description === 'string' && post.description.trim()) {
    return post.description.trim();
  }

  const parts = [];
  if (includeExcerpt && post.excerpt) {
    parts.push(String(post.excerpt).trim());
  }

  if (Array.isArray(post.sections)) {
    for (const sec of post.sections) {
      const heading = String(sec?.heading || '').trim();
      const body = String(sec?.body || '').trim();
      if (heading && body) {
        parts.push(`## ${heading}\n${body}`);
      } else if (body) {
        parts.push(body);
      }
    }
  }

  if (post.tip) {
    parts.push(`Pro Tip: ${String(post.tip).trim()}`);
  }

  if (Array.isArray(post.highlights) && post.highlights.length > 0) {
    const bulletLines = post.highlights.map((h) => `- ${String(h || '').trim()}`).filter(Boolean);
    if (bulletLines.length > 0) {
      parts.push(`Key Takeaways:\n${bulletLines.join('\n')}`);
    }
  }

  return parts.join('\n\n');
}

/**
 * Auto-formats messy single-block writing into structured paragraphs & key highlights.
 */
export function autoBeautifyPersonalText(rawText = '') {
  const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return '';

  // Already structured with headings or bullets -> normalize spacing only
  if (/^#{1,3}\s+/m.test(clean) || /^[-*•]\s+/m.test(clean)) {
    return clean.replace(/\n{3,}/g, '\n\n');
  }

  const sentences = clean
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 2) {
    return clean;
  }

  const lead = sentences.slice(0, 2).join(' ');
  const rest = sentences.slice(2);
  const splitAt = Math.max(1, Math.ceil(rest.length / 2));
  const detailPara = rest.slice(0, splitAt).join(' ');
  const keyBullets = rest.slice(splitAt).map((s) => `- ${s}`);

  const blocks = [lead];
  if (detailPara) {
    blocks.push(`## Design & Planning Perspective\n${detailPara}`);
  }
  if (keyBullets.length > 0) {
    blocks.push(`Key Takeaways:\n${keyBullets.join('\n')}`);
  }
  return blocks.join('\n\n');
}
