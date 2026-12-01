import { Env } from '../../_lib/env';
import { handleClaim } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleClaim(c.request, c.env);
