import { describe, expect, it } from 'bun:test';
import { createHmac } from 'node:crypto';
import { verifyTelegramWebAppInitData } from './miniApp';

function makeInitData(token: string, user: object, authDate = Math.floor(Date.now() / 1000)): string {
  const params = new URLSearchParams({ auth_date: String(authDate), user: JSON.stringify(user), query_id: 'AA_test' });
  const data = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', secret).update(data).digest('hex'));
  return params.toString();
}

describe('Telegram Mini App authentication', () => {
  it('accepts valid initData and returns the Telegram user', () => {
    const data = makeInitData('123:token', { id: 7788, first_name: 'Wyatt', username: 'wyatt' });
    expect(verifyTelegramWebAppInitData(data, '123:token')).toMatchObject({ id: '7788', username: 'wyatt' });
  });

  it('rejects tampered and expired initData', () => {
    const data = makeInitData('123:token', { id: 7788 });
    expect(verifyTelegramWebAppInitData(`${data.slice(0, -1)}0`, '123:token')).toBeNull();
    expect(verifyTelegramWebAppInitData(makeInitData('123:token', { id: 7788 }, 1), '123:token')).toBeNull();
  });
});
