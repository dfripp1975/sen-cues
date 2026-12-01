import { Env } from '../../_lib/env';
import { handleStatus } from '../../_lib/handlers';
export const onRequestGet: PagesFunction<Env> = (c) => handleStatus(c.request, c.env);
