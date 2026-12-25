import {readSession} from './session.mjs';
import {loginPage} from './login.mjs';
export const privateHeaders={'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY'};
export function checkAccess(request,env=process.env){
 const url=new URL(request.url);
 if(url.pathname==='/api/demo-auth')return null;
 if(url.pathname==='/login')return new Response(loginPage(),{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'}});
 if(readSession(request,env))return null;
 if(url.pathname.startsWith('/api/')||/\.[^/]+$/.test(url.pathname))return Response.json({error:'unauthorized'},{status:401,headers:privateHeaders});
 return new Response(null,{status:303,headers:{...privateHeaders,Location:new URL('/login',request.url).href}});
}
