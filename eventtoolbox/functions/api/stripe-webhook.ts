import { Env } from '../_lib/env';
import { handleWebhook } from '../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleWebhook(c.request, c.env);
