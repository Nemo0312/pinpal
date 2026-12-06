// Optional AI shopping helper. Turns the app's exact grocery totals into a store-ready list
// with Claude, using the user's own API key, straight from this browser.
//
// Privacy: the request contains only food names, categories, gram amounts and buy form.
// Nothing else from the vault (no compounds, doses, body data, photos or notes) is sent.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import type { GroceryLine, PurchaseBasis } from '@/domain';

export const DEFAULT_AI_MODEL = 'claude-opus-5-5';

export const aiShoppingListSchema = z.object({
  sections: z.array(
    z.object({
      title: z.string(),
      items: z.array(
        z.object({
          name: z.string(),
          quantity: z.string(),
          /** Empty when there's nothing to add. */
          note: z.string(),
        }),
      ),
    }),
  ),
  notes: z.array(z.string()),
});
export type AiShoppingList = z.infer<typeof aiShoppingListSchema>;

export interface ShoppingItemInput {
  food: string;
  category: string;
  grams: number;
  form: PurchaseBasis;
  checkStockOnly: boolean;
}

export interface ShoppingRequest {
  preferredUnits: 'pounds and grams' | 'grams';
  items: ShoppingItemInput[];
}

/** Exactly what is sent: built only from the grocery list. */
export function buildShoppingRequest(
  lines: readonly GroceryLine[],
  preferPounds: boolean,
): ShoppingRequest {
  return {
    preferredUnits: preferPounds ? 'pounds and grams' : 'grams',
    items: lines.map((line) => ({
      food: line.food.name,
      category: line.food.category ?? 'Other',
      grams: Math.round(line.buyGrams),
      form: line.buyBasis,
      checkStockOnly: line.food.pantry === true,
    })),
  };
}

const SYSTEM_PROMPT = `You turn a week's exact grocery requirements into a practical shopping list for one trip to a grocery store.

The user message is JSON. Each item has the food, the grams needed, and the form to buy it in: "raw", "dry" (uncooked rice, pasta, oats, powders), "whole" (fruit with peel or core, already allowing for waste) or "as listed". Items with checkStockOnly true are pantry staples to check at home, not to buy.

Group the items into store sections. For each item, give a buying quantity rounded up to sensible package or count sizes for a typical store, such as "5 lb (2.3 kg) pack", "3 large oranges" or "one 16 oz box", and put the exact amount needed in the note. Put the checkStockOnly items in a final section titled "Check at home", with the weekly amount used as the quantity. Show amounts in the user's preferred units.

Use only the foods given. Do not add, remove or substitute foods, and do not comment on nutrition, diet or health. Keep notes short. In "notes", add at most three brief practical shopping tips about the list itself, or none.`;

export class AiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiRequestError';
  }
}

export interface AiConfig {
  apiKey: string;
  model: string;
}

export async function requestShoppingList(
  config: AiConfig,
  request: ShoppingRequest,
  signal?: AbortSignal,
): Promise<AiShoppingList & { model: string }> {
  // The key is the user's own and never leaves their device except to the provider.
  const client = new Anthropic({
    apiKey: config.apiKey,
    dangerouslyAllowBrowser: true,
    maxRetries: 1,
  });
  let message;
  try {
    message = await client.beta.messages.parse(
      {
        model: config.model,
        max_tokens: 16000,
        // If a safety classifier declines, the API retries on its recommended fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: betaZodOutputFormat(aiShoppingListSchema) },
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: JSON.stringify(request) }],
      },
      signal ? { signal } : undefined,
    );
  } catch (error) {
    throw new AiRequestError(aiErrorMessage(error));
  }
  if (message.stop_reason === 'refusal') {
    throw new AiRequestError('The AI declined this request.');
  }
  if (message.stop_reason === 'max_tokens') {
    throw new AiRequestError('The AI’s answer was cut off. Try again.');
  }
  const parsed = message.parsed_output;
  if (!parsed) {
    throw new AiRequestError('The AI’s answer couldn’t be read. Try again.');
  }
  return { ...parsed, model: message.model };
}

export function aiErrorMessage(error: unknown): string {
  if (error instanceof Anthropic.APIUserAbortError) {
    return 'Cancelled.';
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return 'The API key was rejected. Check it in Settings.';
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return 'This API key isn’t allowed to use that model.';
  }
  if (error instanceof Anthropic.NotFoundError) {
    return 'That model wasn’t found. Check the model name in Settings.';
  }
  if (error instanceof Anthropic.RateLimitError) {
    return 'Too many requests right now. Try again in a minute.';
  }
  if (error instanceof Anthropic.BadRequestError) {
    return `The request was rejected: ${error.message}`;
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return 'Couldn’t reach the AI service. Check your connection.';
  }
  if (error instanceof Anthropic.InternalServerError) {
    return 'The AI service had a problem. Try again shortly.';
  }
  if (error instanceof Anthropic.APIError) {
    return `The AI service returned an error (${error.status ?? 'unknown'}).`;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}
