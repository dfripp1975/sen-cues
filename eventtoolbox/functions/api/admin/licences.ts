import { Env } from '../../_lib/env';
import { handleAdmin } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleAdmin(c.request, c.env);
