import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { ApiException } from '../common/api-exception.js';
import { APP_CONFIG, type AppConfig } from '../config.js';

// Marks the rules this app created, so it never touches the user's own rules.
const RULE_NAME = 'temp-inbox: blocked';
const PAGE_SIZE = 50;

const rulesSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string().nullish(),
    matchers: z.array(z.object({ value: z.string().nullish() })),
  }),
);

const responseSchema = z.object({
  success: z.boolean(),
  result: z.unknown(),
  errors: z.array(z.object({ message: z.string() })).nullish(),
});

@Injectable()
export class CloudflareService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async listBlocked(): Promise<string[]> {
    return [...(await this.findBlockRules()).keys()];
  }

  async block(address: string): Promise<void> {
    if ((await this.findBlockRules()).has(address)) return;
    await this.request('POST', '', {
      name: RULE_NAME,
      enabled: true,
      matchers: [{ type: 'literal', field: 'to', value: address }],
      actions: [{ type: 'drop' }],
    });
  }

  async unblock(address: string): Promise<void> {
    const ruleId = (await this.findBlockRules()).get(address);
    if (ruleId) await this.request('DELETE', `/${ruleId}`);
  }

  /** Maps each blocked address to the ID of its rule. */
  private async findBlockRules(): Promise<Map<string, string>> {
    const blocked = new Map<string, string>();
    for (let page = 1; ; page++) {
      const rules = rulesSchema.parse(await this.request('GET', `?page=${page}&per_page=${PAGE_SIZE}`));
      for (const rule of rules) {
        const address = rule.matchers[0]?.value;
        if (rule.name === RULE_NAME && address) blocked.set(address.toLowerCase(), rule.id);
      }
      if (rules.length < PAGE_SIZE) return blocked;
    }
  }

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    const url = `https://api.cloudflare.com/client/v4/zones/${this.config.CLOUDFLARE_ZONE_ID}/email/routing/rules${path}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${this.config.CLOUDFLARE_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ApiException(502, 'CLOUDFLARE_ERROR', 'Could not reach Cloudflare. Try again in a moment.');
    }

    const answer = responseSchema.safeParse(await response.json().catch(() => null));
    if (!response.ok || !answer.success || !answer.data.success) {
      const reason = answer.data?.errors?.[0]?.message ?? `HTTP ${response.status}`;
      throw new ApiException(502, 'CLOUDFLARE_ERROR', `Cloudflare refused the change: ${reason}`);
    }
    return answer.data.result;
  }
}
