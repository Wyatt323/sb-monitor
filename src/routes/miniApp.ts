import { Hono } from 'hono';
import { z } from 'zod';
import type { ContextVariables } from '../types';
import { createSuccessResponse, createErrorResponse } from '../utils/helpers';
import { authenticateMiniAppRequest } from '../services/telegram/miniApp';
import { formatStoredRule } from '../services/telegram/commands';

const keywordSchema = z.object({
  keyword: z.string().trim().min(1).max(100),
});

const initDataSchema = z.string().min(1).max(10000);

type Variables = ContextVariables;
export const miniAppRoutes = new Hono<{ Variables: Variables }>();

function authenticate(c: any) {
  const initData = c.req.header('x-telegram-init-data') || c.req.query('initData');
  return authenticateMiniAppRequest(c.get('dbService'), initData);
}

miniAppRoutes.get('/me', (c) => {
  const user = authenticate(c);
  if (!user) return c.json(createErrorResponse('Telegram Mini App 身份验证失败，请从 Telegram 内打开'), 401);
  const subscriptions = c.get('dbService').getKeywordSubsByOwner(user.id);
  return c.json(createSuccessResponse({
    user,
    subscriptions: subscriptions.map((sub: any) => ({
      ...sub,
      rule: formatStoredRule([sub.keyword1, sub.keyword2, sub.keyword3].filter(Boolean)),
    })),
  }));
});

miniAppRoutes.post('/keywords', async (c) => {
  const user = authenticate(c);
  if (!user) return c.json(createErrorResponse('Telegram Mini App 身份验证失败，请从 Telegram 内打开'), 401);
  try {
    const body = keywordSchema.parse(await c.req.json());
    const db = c.get('dbService');
    const duplicate = db.getKeywordSubsByOwner(user.id).some((sub: any) => sub.keyword1?.toLowerCase() === body.keyword.toLowerCase());
    if (duplicate) return c.json(createErrorResponse('这个关键词已经添加过了'), 409);
    const subscription = db.createKeywordSub({ owner_chat_id: user.id, keyword1: body.keyword });
    return c.json(createSuccessResponse(subscription, '关键词已添加'), 201);
  } catch (error) {
    return c.json(createErrorResponse(error instanceof z.ZodError ? error.issues[0]?.message || '关键词格式错误' : '添加关键词失败'), 400);
  }
});

miniAppRoutes.delete('/keywords/:id', (c) => {
  const user = authenticate(c);
  if (!user) return c.json(createErrorResponse('Telegram Mini App 身份验证失败，请从 Telegram 内打开'), 401);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json(createErrorResponse('关键词 ID 无效'), 400);
  const removed = c.get('dbService').deleteKeywordSub(id, user.id);
  return removed ? c.json(createSuccessResponse(undefined, '关键词已删除')) : c.json(createErrorResponse('关键词不存在或不属于当前用户'), 404);
});
