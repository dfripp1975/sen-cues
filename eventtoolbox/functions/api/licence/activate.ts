import { Env } from '../../_lib/env';
import { handleActivate } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleActivate(c.request, c.env);
