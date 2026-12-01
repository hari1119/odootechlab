import {json,body,text,verify,leadEnabled} from '../lib/common.js';
export default async function handler(req,res){
  if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Method not allowed'});}
  if(!leadEnabled())return json(res,503,{error:'Storage unavailable'});
  const d=body(req);
  const lead={name:text(d.name,100),company:text(d.company,120),email:text(d.email,160),phone:text(d.phone,30),message:text(d.message,1000),consent:d.consent===true};
  if(!lead.name||!lead.message||!/^\S+@\S+\.\S+$/.test(lead.email)||!lead.consent||!await verify(d.token,'lead'))return json(res,400,{error:'Invalid inquiry or security check'});
  try{
    const url=new URL(process.env.GOOGLE_SCRIPT_URL);
    if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)||url.search||url.hash)throw Error('Invalid endpoint');
    // Apps Script returns a redirect to Google's one-time response URL.
    const initial=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...lead,secret:process.env.GOOGLE_SCRIPT_SECRET}),redirect:'manual',signal:AbortSignal.timeout(20000)});
    let response=initial;
    if([301,302,303].includes(initial.status)){
      const redirect=new URL(initial.headers.get('location')||'',url);
      if(redirect.protocol!=='https:'||redirect.hostname!=='script.googleusercontent.com')throw Error('Unexpected redirect');
      response=await fetch(redirect,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12000)});
    }
    if(!response.ok)throw Error('Storage request failed');
    const result=await response.json();
    if(result.success!==true)throw Error('Storage rejected inquiry');
    return json(res,201,{ok:true});
  }catch{return json(res,502,{error:'Unable to save inquiry'});}
}
