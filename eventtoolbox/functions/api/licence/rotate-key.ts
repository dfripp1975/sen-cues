import { Env } from '../../_lib/env';
import { handleRotateKey } from '../../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleRotateKey(c.request, c.env);
