import { Env } from '../../_lib/env';
import { handleSignOut } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleSignOut(c.request, c.env);
