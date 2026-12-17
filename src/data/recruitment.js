export const domains = ['Technical', 'PR', 'Design', 'Social Media and Event Coverage', 'Event Organisation', 'Documentation'];
export const wordCount = value => String(value || '').trim().split(/\s+/u).filter(Boolean).length;
export function validateAnswers(data) {
  if (!domains.includes(data.domain)) return 'Choose your preferred domain.';
  if (typeof data.domainReason !== 'string' || wordCount(data.domainReason) < 50) return 'Please write at least 50 words about your domain interest.';
  if (typeof data.dqReason !== 'string' || wordCount(data.dqReason) < 30) return 'Please write at least 30 words about your interest in DQ.';
  if ([data.domainReason, data.dqReason, data.expectations || ''].some(v => typeof v !== 'string' || v.length > 5000)) return 'Keep each answer under 5,000 characters.';
  return '';
}
