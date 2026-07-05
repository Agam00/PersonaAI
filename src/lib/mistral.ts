import OpenAI from "openai";

export const MISTRAL_CHAT_MODEL = "mistral-small-latest";

export function createMistralClient(apiKey: string) {
  return new OpenAI({
    apiKey,
    baseURL: "https://api.mistral.ai/v1",
  });
}
