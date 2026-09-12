export function getFriendlyAiError(error) {
  if (!error || typeof error !== 'string') {
    return {
      title: 'I couldn\'t prepare a reply',
      message: 'Something went wrong while generating the draft. Your conversation is safe.',
      type: 'generation_failure',
      retryable: true,
    };
  }

  const lower = error.toLowerCase();

  if (lower.includes('message not found') || lower.includes('messages_correlation_missing') || lower.includes('corresponding generic message row missing') || lower.includes('still syncing')) {
    return {
      title: 'The message is still syncing',
      message: 'This message hasn\'t finished syncing yet, so Bot can\'t prepare a reply just yet.',
      type: 'sync_pending',
      retryable: true,
    };
  }

  if (lower.includes('groq') || lower.includes('413') || lower.includes('request too large') || lower.includes('tpm limit')) {
    return {
      title: 'The request was too large',
      message: 'This conversation has a lot of history. Bot will try again with a shorter context.',
      type: 'context_too_large',
      retryable: true,
    };
  }

  if (lower.includes('network') || lower.includes('timeout') || lower.includes('unavailable') || lower.includes('502') || lower.includes('503')) {
    return {
      title: 'Bot is temporarily unavailable',
      message: 'Something went wrong on our end. Please try again in a moment.',
      type: 'service_unavailable',
      retryable: true,
    };
  }

  if (lower.includes('groq_api_key') || lower.includes('not configured')) {
    return {
      title: 'AI is not configured',
      message: 'The AI service is not set up yet. Please contact support.',
      type: 'not_configured',
      retryable: false,
    };
  }

  return {
    title: 'I couldn\'t prepare a reply',
    message: 'Something went wrong while generating the draft. Your conversation is safe.',
    type: 'generation_failure',
    retryable: true,
  };
}
