export const models = { deepseek: "deepseek-flash", openai: "gpt-4.1-mini" };
export type Provider = keyof typeof models;
export type SessionConfig = {
  provider: Provider;
  model: string;
  apiKey: string;
};
