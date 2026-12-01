import { Env } from '../_lib/env';
import { handleConfig } from '../_lib/handlers';
export const onRequestGet: PagesFunction<Env> = (c) => handleConfig(c.request, c.env);
