import crypto from "node:crypto";
import {env,sign,cookieValue,cookieOptions} from "./_shared.js";
export default async event => {
  const q=event.queryStringParameters||{};
  const stateCookie=cookieValue(event,"tc_oauth_state");
  if(q.error||!q.code||!q.state||!stateCookie||q.state!==stateCookie)return {statusCode:302,headers:{Location:"/?error=oauth","Set-Cookie":"tc_oauth_state=; Path=/; Max-Age=0"}};
  try{
    const tokenRes=await fetch("https://discord.com/api/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:env("DISCORD_CLIENT_ID"),client_secret:env("DISCORD_CLIENT_SECRET"),grant_type:"authorization_code",code:q.code,redirect_uri:env("DISCORD_REDIRECT_URI")})});
    const token=await tokenRes.json();if(!tokenRes.ok)throw new Error("OAuth token error");
    const userRes=await fetch("https://discord.com/api/users/@me",{headers:{Authorization:`Bearer ${token.access_token}`}});
    const user=await userRes.json();if(!userRes.ok)throw new Error("Discord user error");
    const session=sign({user:{id:user.id,username:user.global_name||user.username,avatar:user.avatar},exp:Date.now()+7*24*60*60*1000});
    return {statusCode:302,headers:{Location:"/","Set-Cookie":[`tc_session=${encodeURIComponent(session)}; ${cookieOptions}`,"tc_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"],"Cache-Control":"no-store"}};
  }catch(e){return {statusCode:302,headers:{Location:"/?error=oauth","Set-Cookie":"tc_oauth_state=; Path=/; Max-Age=0"}}}
};
