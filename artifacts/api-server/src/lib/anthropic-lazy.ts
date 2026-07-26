/**
 * Lazy Anthropic client — initializes only if env vars are present.
 * Returns null if AI integration is not configured.
 */
import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;
let _initialized = false;

export function getAnthropicClient(): Anthropic | null {
  if (_initialized) return _client;
  _initialized = true;

  const baseURL = process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL;
  const apiKey = process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;

  if (!baseURL || !apiKey) {
    _client = null;
    return null;
  }

  _client = new Anthropic({ apiKey, baseURL });
  return _client;
}

export function isAnthropicAvailable(): boolean {
  return !!(
    process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL &&
    process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY
  );
}
