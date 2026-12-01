import { Env } from '../../_lib/env';
import { handleDevUnlock } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleDevUnlock(c.request, c.env);
