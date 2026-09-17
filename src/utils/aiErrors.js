export function getFriendlyAiError(message) {
  const text = String(message || '').toLowerCase();
  if (text.includes('quota') || text.includes('rate limit') || text.includes('too many requests')) {
    return { title: 'AI service busy', message: 'The AI service is rate-limited. Please wait a moment and try again.', type: 'rate_limit', retryable: true };
  }
  if (text.includes('timeout') || text.includes('timed out')) {
    return { title: 'AI request timed out', message: 'The AI request took too long. Please try again.', type: 'timeout', retryable: true };
  }
  if (text.includes('unauthorized') || text.includes('forbidden') || text.includes('invalid api key')) {
    return { title: 'AI service unauthorized', message: 'AI credentials appear invalid. Contact support.', type: 'auth', retryable: false };
  }
  return { title: 'AI error', message: message || 'An unexpected AI error occurred.', type: 'unknown', retryable: false };
}
