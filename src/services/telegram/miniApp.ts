import { createHmac, timingSafeEqual } from 'node:crypto';
import type { DatabaseService } from '../database';

export interface MiniAppUser {
  id: string;
  first_name?: string;
  last_name?: string;
  username?: string;
}

function hmacSha256(key: string | Buffer, value: string): Buffer {
  return createHmac('sha256', key).update(value).digest();
}

export function verifyTelegramWebAppInitData(initData: string, botToken: string, maxAgeSeconds = 86400): MiniAppUser | null {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  const authDate = Number(params.get('auth_date'));
  if (!receivedHash || !Number.isInteger(authDate)) return null;
  if (Math.floor(Date.now() / 1000) - authDate > maxAgeSeconds) return null;

  const dataCheckString = [...params.entries()]
    .filter(([key]) => key !== 'hash')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secretKey = hmacSha256('WebAppData', botToken);
  const calculatedHash = hmacSha256(secretKey, dataCheckString);
  const expectedHash = Buffer.from(receivedHash, 'hex');
  if (expectedHash.length !== calculatedHash.length || !timingSafeEqual(expectedHash, calculatedHash)) return null;

  try {
    const user = JSON.parse(params.get('user') || '{}') as Partial<MiniAppUser>;
    if (!user.id || !/^\d+$/.test(String(user.id))) return null;
    return {
      id: String(user.id),
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
    };
  } catch {
    return null;
  }
}

export function authenticateMiniAppRequest(dbService: DatabaseService, initData: string | undefined): MiniAppUser | null {
  const config = dbService.getBaseConfig();
  const user = verifyTelegramWebAppInitData(initData || '', config?.bot_token || '');
  if (user) {
    dbService.upsertTelegramUser({
      chat_id: user.id,
      user_name: [user.first_name, user.last_name].filter(Boolean).join(' ') || undefined,
      username: user.username,
      enabled: 1,
    });
  }
  return user;
}
