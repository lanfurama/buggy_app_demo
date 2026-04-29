import { describe, it, expect } from 'vitest';
import { getUserFriendlyError, getErrorStatusCode } from './errorUtils.js';

describe('errorUtils', () => {
  it('should handle quota exceeded error', () => {
    const error = { message: 'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests', status: 429 };
    expect(getUserFriendlyError(error)).toContain('Chatbot service quota reached');
    expect(getErrorStatusCode(error)).toBe(429);
  });

  it('should handle RESOURCE_EXHAUSTED error', () => {
    const error = { message: 'ApiError: {"error":{"code":429,"message":"You exceeded your current quota...","status":"RESOURCE_EXHAUSTED"}}', status: 429 };
    expect(getUserFriendlyError(error)).toContain('Chatbot service quota reached');
    expect(getErrorStatusCode(error)).toBe(429);
  });

  it('should handle invalid API key error', () => {
    const error = { message: 'API_KEY_INVALID' };
    expect(getUserFriendlyError(error)).toContain('Invalid chatbot API key');
    expect(getErrorStatusCode(error)).toBe(401);
  });

  it('should handle database errors', () => {
    const error = { code: '23505', message: 'duplicate key value violates unique constraint' };
    expect(getUserFriendlyError(error)).toContain('already exists');
    expect(getErrorStatusCode(error)).toBe(409);
  });
});
