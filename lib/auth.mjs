import {randomBytes, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {readSession,sessionCookieName,signSession} from './session.mjs';

const derive = promisify(scrypt);
const lifetime = 60 * 60 * 24 * 7;
const hashOptions = {N:32768, r:8, p:1, maxmem:64 * 1024 * 1024};
const equal = (a,b) => a.length === b.length && timingSafeEqual(a,b);

export async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const key = await derive(password, salt, 64, hashOptions);
  return `${salt}:${key.toString('hex')}`;
}

// One private test account. No registration, database or OAuth provider is needed.
export function createAuthHandler(env = process.env, now = Date.now) {
  const attempts = new Map();
  let total = {count:0, until:0};
  const sign = value => signSession(value,env.DEMO_SESSION_SECRET);
  const configured = () => typeof env.DEMO_USERNAME === 'string'
    && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(env.DEMO_PASSWORD_HASH || '')
    && (env.DEMO_SESSION_SECRET || '').length >= 32;
  const json = (data,status=200,headers={}) => Response.json(data,{status,headers:{'Cache-Control':'no-store','Vary':'Cookie',...headers}});

  return async function auth(request) {
    const secure = new URL(request.url).protocol === 'https:';
    const cookieName = sessionCookieName(request);
    const cookie = (value,age) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`;
    if (!['GET','POST','DELETE'].includes(request.method)) return json({error:'method'},405,{'Allow':'GET, POST, DELETE'});
    if (!configured()) return json({error:'unavailable'},503);
    if (request.method === 'GET') {
      return json({user:readSession(request,env,now())});
    }
    // Same-origin mutations only, including login (prevents login CSRF).
    if (request.headers.get('origin') !== new URL(request.url).origin) return json({error:'origin'},403);
    if (request.method === 'DELETE') return json({user:null},200,{'Set-Cookie':cookie('',0)});
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'invalid'},415);
    if (Number(request.headers.get('content-length')) > 2048) return json({error:'invalid'},413);

    const time = now();
    for (const [key,value] of attempts) if (value.until <= time) attempts.delete(key);
    if (total.until <= time) total = {count:0,until:time+900000};
    const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'local';
    const attempt = attempts.get(ip) || {count:0,until:time+900000};
    if (attempt.count >= 8 || total.count >= 100 || attempts.size >= 1000) return json({error:'rate_limit'},429,{'Retry-After':'900'});
    attempt.count++; total.count++; attempts.set(ip,attempt);
    let input;
    try {
      // Bound streamed bodies as well as requests with a Content-Length header.
      const reader = request.body?.getReader();
      if (!reader) throw Error();
      const chunks=[];let size=0;
      while (true) {
        const {done,value}=await reader.read();if(done)break;
        size+=value.byteLength;if(size>2048){await reader.cancel();return json({error:'invalid'},413);}
        chunks.push(Buffer.from(value));
      }
      input=JSON.parse(Buffer.concat(chunks).toString());
      if (typeof input?.username !== 'string' || typeof input.password !== 'string' || input.username.length > 100 || input.password.length > 256) throw Error();
    } catch { return json({error:'invalid'},400); }
    const [salt,expected] = env.DEMO_PASSWORD_HASH.split(':');
    const actual = await derive(input.password,salt,64,hashOptions);
    const passwordOK = equal(actual,Buffer.from(expected,'hex'));
    const usernameOK = equal(Buffer.from(input.username),Buffer.from(env.DEMO_USERNAME));
    if (!passwordOK || !usernameOK) return json({error:'credentials'},401);
    const payload = Buffer.from(JSON.stringify({username:env.DEMO_USERNAME,expires:time+lifetime*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
    return json({user:{username:env.DEMO_USERNAME}},200,{'Set-Cookie':cookie(`${payload}.${sign(payload)}`,lifetime)});
  };
}
