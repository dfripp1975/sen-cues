import { Env } from '../_lib/env';
import { handleCheckout } from '../_lib/handlers';
export const onRequestPost: PagesFunction<Env> = (c) => handleCheckout(c.request, c.env);
