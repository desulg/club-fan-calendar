import {createHmac,timingSafeEqual} from 'node:crypto';

export const sessionCookieName=request=>new URL(request.url).protocol==='https:'?'__Host-demo_session':'demo_session';
export const signSession=(value,secret)=>createHmac('sha256',secret).update(value).digest('base64url');

export function readSession(request,env=process.env,now=Date.now()) {
  if(!env.DEMO_USERNAME||(env.DEMO_SESSION_SECRET||'').length<32)return null;
  const name=sessionCookieName(request);
  const token=(request.headers.get('cookie')||'').split(';').map(c=>c.trim()).find(c=>c.startsWith(`${name}=`))?.slice(name.length+1);
  try{
    if(!token||token.length>2048)return null;
    const [payload,signature,...extra]=token.split('.');
    if(extra.length||!payload||!signature)return null;
    const expected=Buffer.from(signSession(payload,env.DEMO_SESSION_SECRET)),actual=Buffer.from(signature);
    if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
    const session=JSON.parse(Buffer.from(payload,'base64url').toString());
    if(session.username!==env.DEMO_USERNAME||!Number.isFinite(session.expires)||session.expires<=now)return null;
    return {username:session.username};
  }catch{return null;}
}
