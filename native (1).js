(function(){
const C=window.Capacitor;
if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
const pl=n=>(C.Plugins&&C.Plugins[n])||C.registerPlugin(n);
const MON='janfebmaraprmayjunjulaugsepoctnovdec';
const parse=s=>{
  s=s||'';
  if(/\botp\b|one time password|verification code/i.test(s))return null;
  if(/will be debited|is due|pre-approved|offer|apply now|loan/i.test(s))return null;
  const m=s.match(/(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d+)?)/i);if(!m)return null;
  const a=parseFloat(m[1].replace(/,/g,''));if(!(a>0))return null;
  const inc=/credited|received|deposited|refund/i.test(s)&&!/debited/i.test(s);
  if(!inc&&!/debited|spent|paid|sent|withdrawn|purchase|transferred/i.test(s))return null;
  const mm=s.match(/(?:\bto\b|\bat\b|VPA|Info:?|from)\s+([A-Za-z0-9@._& -]{3,28}?)(?:\s+(?:on|Ref|UPI|Avl|Bal|has|via)\b|[.,\n]|$)/i);
  const who=mm?mm[1].trim():'';
  return{t:inc?'inc':'exp',a,c:inc?'Other':guess(who+' '+s),n:who||'SMS'};
};
async function scanSms(silent){
  try{
    const since=D.smsLast||Date.now()-30*864e5;
    const r=await pl('Sms').read({since});
    let c=0,mx=D.smsLast||0;
    (r.list||[]).sort((a,b)=>a.date-b.date).forEach(m=>{
      mx=Math.max(mx,m.date);
      const t=parse(m.body);if(!t)return;
      const d=new Date(m.date);
      t.d=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
      t.id=Date.now()+c++;t.k='Bank';D.tx.push(t);
    });
    D.smsLast=mx||Date.now();save();
    if(!silent){shut();toast(c?c+' transactions imported from SMS':'No new bank SMS')}
    else if(c)toast(c+' new transactions from SMS');
    if(c)render();
  }catch(e){if(!silent)toast('Please allow SMS permission for this app')}
}
window.smsOpen=()=>scanSms(false);
window.shotNative=async function(){
  try{
    const ph=await pl('Camera').getPhoto({source:'PHOTOS',resultType:'uri',quality:90});
    toast('Reading screenshot…');
    const r=await pl('TextRecognition').processImage({path:ph.path||ph.webPath});
    const x=r.text||'';
    const am=x.match(/(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d{1,2})?)/i);
    const amt=am?parseFloat(am[1].replace(/,/g,'')):'';
    const inc=/received from|money received|credited/i.test(x)&&!/paid to|sent to/i.test(x);
    let who='';
    for(const re of[/(?:paid to|sent to|payment to|received from)\s*[:\-]?\s*\n?\s*([A-Za-z][A-Za-z0-9 .&'-]{2,30})/i,/\b(?:to|from)\s*[:\-]\s*([A-Za-z][A-Za-z0-9 .&'-]{2,30})/i]){
      const m=x.match(re);if(m){who=m[1].trim();break}
    }
    let dt='';
    const dm=x.match(/(\d{1,2})\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\s*(\d{4})/i);
    if(dm)dt=dm[3]+'-'+p2(MON.indexOf(dm[2].toLowerCase())/3+1)+'-'+p2(+dm[1]);
    ty=inc?'inc':'exp';cat=inc?'Other':guess(who);acc='UPI';
    add();
    setTimeout(()=>{
      if(amt)$('#am').value=amt;
      $('#no').value=who;
      if(dt)$('#dt').value=dt;
    },60);
    toast(amt?'Check the details, then Save':'Could not find the amount, please enter it');
  }catch(e){toast('Could not read the screenshot')}
};
const _add=window.add;
window.add=function(){
  _add();
  const l=document.querySelector('#sh label.chip');
  if(l)l.outerHTML='<button class="chip" onclick="shotNative()">📷 Payment screenshot</button>';
};
async function sched(){
  try{
    const L=pl('LocalNotifications');
    let p=await L.checkPermissions();
    if(p.display!=='granted')p=await L.requestPermissions();
    if(p.display!=='granted')return;
    const pend=await L.getPending();
    if(pend.notifications.length)await L.cancel({notifications:pend.notifications});
    const n=[{id:1,title:'Money Tracker',body:"Don't forget to log today's expenses 💸",schedule:{on:{hour:20,minute:30},allowWhileIdle:true}}];
    D.rec.filter(r=>r.t=='exp').forEach((r,i)=>n.push({id:100+i,title:'Bill due: '+r.c,body:(r.n||r.c)+' '+fmt(r.a)+' is due today',schedule:{on:{day:Math.min(r.day,28),hour:9,minute:0},allowWhileIdle:true}}));
    await L.schedule({notifications:n});
  }catch(e){}
}
const _r=window.render;
window.render=function(){_r();clearTimeout(window.__st);window.__st=setTimeout(sched,2000)};
setTimeout(()=>{if(D.smsLast)scanSms(true);sched()},1500);
})();
