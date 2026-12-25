import {next} from '@vercel/functions';
import {checkAccess,privateHeaders} from './lib/access.mjs';
export default function proxy(request){return checkAccess(request)||next({headers:privateHeaders});}
