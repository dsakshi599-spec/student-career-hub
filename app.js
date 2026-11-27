(function(){
"use strict";
var KEY="hub_db_v1",SES="hub_session_v1",$=function(s){return document.querySelector(s)};
var DB=null,me=null;var CFG=window.HUB_CONFIG||{mode:"supabase"},LIVE=CFG.mode==="supabase"&&!!CFG.url&&!!CFG.key,TOK=null;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function today(){return new Date().toISOString().slice(0,10)}
function skillsOf(s){return String(s||"").split(",").map(function(x){return x.trim()}).filter(Boolean).filter(function(x,i,a){return a.map(function(y){return y.toLowerCase()}).indexOf(x.toLowerCase())===i}).slice(0,30)}
function store(){try{return window.localStorage}catch(e){return null}}
var mem=null;
function save(){if(LIVE)return;var s=store();try{s&&s.setItem(KEY,JSON.stringify(DB))}catch(e){}mem=DB}
function load(){var s=store(),raw=null;try{raw=s&&s.getItem(KEY)}catch(e){}if(raw){try{var d=JSON.parse(raw);if(d&&d.users&&d.opps)return d}catch(e){}}return mem}
async function hash(p,salt){var b=new TextEncoder().encode(salt+":"+p);var h=await crypto.subtle.digest("SHA-256",b);return Array.from(new Uint8Array(h)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")}
function toast(m){var t=$("#toast");t.textContent=m;t.className="on";clearTimeout(toast.t);toast.t=setTimeout(function(){t.className=""},3000)}
async function seed(){
 var a={id:"u_admin",name:"Admin",email:"admin@hub.demo",role:"admin",salt:"a1",verified:"verified"};a.hash=await hash("Admin@123",a.salt);
 var e={id:"u_emp",name:"Demo Recruiter",email:"employer@hub.demo",role:"employer",company:"Demo Tech Pvt Ltd",salt:"e1",verified:"verified"};e.hash=await hash("Employer@123",e.salt);
 var d=new Date();d.setDate(d.getDate()+45);var dl=d.toISOString().slice(0,10);
 function o(i,t,ty,sk,loc,m,st,du,q){return{id:"o"+i,empId:"u_emp",company:"Demo Tech Pvt Ltd (demo data)",title:t,type:ty,skills:sk,qual:q||"BCA / MCA / BSc / BE",loc:loc,mode:m,stipend:st,duration:du,deadline:dl,desc:"Demo listing for project presentation. Not a real vacancy.",status:"approved",created:today()}}
 DB={users:[a,e],apps:[],saved:[],reports:[],opps:[
 o(1,"Python Developer Intern","Internship",["Python","MySQL","HTML"],"Bengaluru","Hybrid","₹8,000/month","3 months"),
 o(2,"Frontend Developer Intern","Internship",["HTML","CSS","JavaScript","React"],"Mysuru","On-site","₹10,000/month","6 months"),
 o(3,"Junior Java Developer","Job",["Java","SQL","Spring Boot"],"Bengaluru","On-site","₹3.2 LPA","Full-time","BCA / MCA / BE"),
 o(4,"Data Analyst Intern","Internship",["Python","Excel","Power BI"],"Remote","Remote","₹6,000/month","3 months"),
 o(5,"Digital Marketing Trainee","Internship",["SEO","Content Writing","Canva"],"Mysuru","Hybrid","₹5,000/month","2 months","BBA / BCom / MBA"),
 o(6,"Web Developer (Fresher)","Job",["HTML","CSS","JavaScript","MySQL"],"Remote","Remote","₹2.8 LPA","Full-time")]};
 save()}
function sess(){if(LIVE){var lid=TOK&&TOK.uid;return DB.users.filter(function(u){return u.id===lid&&!u.suspended})[0]||null}var s=store(),id=null;try{id=s&&s.getItem(SES)}catch(e){}id=id||sess.m;return DB.users.filter(function(u){return u.id===id&&!u.suspended})[0]||null}
function setSess(id){sess.m=id;var s=store();try{s&&(id?s.setItem(SES,id):s.removeItem(SES))}catch(e){}}
function score(u,o){var mine=(u.skills||[]).map(function(x){return x.toLowerCase()});var req=o.skills||[];var miss=req.filter(function(r){return mine.indexOf(r.toLowerCase())<0});return{pct:req.length?Math.round((req.length-miss.length)/req.length*100):0,miss:miss}}
function open_(o){return o.status==="approved"&&o.deadline>=today()}
function owner(o){return DB.users.filter(function(u){return u.id===o.empId})[0]}
function ver(o){var u=owner(o);return u&&u.verified==="verified"?"verified":"pending"}
// ---------- views
function nav(){var l='<a class="logo" href="#/">Career Hub</a><a href="#/browse">Browse</a>';
 if(!me)l+='<a href="#/login">Log in</a><a href="#/register">Register</a>';
 else{l+='<a href="#/'+me.role+'">Dashboard</a>';if(me.role==="student")l+='<a href="#/saved">Saved</a><a href="#/profile">Profile</a>';l+='<button data-act="logout">Log out ('+esc(me.name.split(" ")[0])+')</button>'}
 $("#nav").innerHTML=l}
function card(o,showScore){var s=showScore&&me&&me.role==="student"?score(me,o):null;
 return '<article class="card"><span class="pill '+ver(o)+'">'+ver(o)+' employer</span> <span class="pill">'+esc(o.type)+'</span><h3><a href="#/job/'+esc(o.id)+'">'+esc(o.title)+'</a></h3><div class="meta">'+esc(o.company)+' · '+esc(o.loc)+' · '+esc(o.mode)+'</div><p>'+o.skills.map(function(k){return'<span class="tag">'+esc(k)+'</span>'}).join("")+'</p><div class="row"><span>'+esc(o.stipend)+'</span>'+(s?'<span class="score">'+s.pct+'% skill match</span>':"")+'</div><div class="meta">Apply by '+esc(o.deadline)+'</div></article>'}
function home(){var f=DB.opps.filter(open_).slice(0,3);
 return '<section class="hero"><h1>Find the internship that fits the skills you already have.</h1><p>Search real requirements, see exactly which skills you are missing, and track every application in one place.</p><form class="bar" data-form="search"><input name="q" placeholder="Job title, skill or company" aria-label="Search"><input name="loc" placeholder="Location or Remote" aria-label="Location"><button class="btn">Search</button></form></section><h2>Latest openings</h2><div class="grid">'+f.map(function(o){return card(o,true)}).join("")+'</div><p><a class="btn alt" href="#/browse">See all opportunities</a></p>'}
function browse(q){var p=new URLSearchParams(q||"");var t=(p.get("q")||"").toLowerCase(),l=(p.get("loc")||"").toLowerCase(),ty=p.get("type")||"",md=p.get("mode")||"",so=p.get("sort")||"new";
 var r=DB.opps.filter(open_).filter(function(o){var hay=(o.title+" "+o.company+" "+o.skills.join(" ")).toLowerCase();return(!t||hay.indexOf(t)>=0)&&(!l||(o.loc+" "+o.mode).toLowerCase().indexOf(l)>=0)&&(!ty||o.type===ty)&&(!md||o.mode===md)});
 if(so==="match"&&me&&me.role==="student")r.sort(function(a,b){return score(me,b).pct-score(me,a).pct});else r.sort(function(a,b){return b.created<a.created?-1:1});
 function op(v,x,n){return'<option value="'+v+'"'+(x===v?" selected":"")+'>'+n+'</option>'}
 return '<h1>Browse opportunities</h1><form class="bar" data-form="filter"><input name="q" value="'+esc(p.get("q")||"")+'" placeholder="Title, skill, company" aria-label="Search"><input name="loc" value="'+esc(p.get("loc")||"")+'" placeholder="Location" aria-label="Location"><select name="type" aria-label="Type">'+op("",ty,"All types")+op("Internship",ty,"Internship")+op("Job",ty,"Job")+'</select><select name="mode" aria-label="Work mode">'+op("",md,"Any mode")+op("Remote",md,"Remote")+op("Hybrid",md,"Hybrid")+op("On-site",md,"On-site")+'</select><select name="sort" aria-label="Sort">'+op("new",so,"Latest")+op("match",so,"Best skill match")+'</select><button class="btn">Apply filters</button></form><p class="meta">'+r.length+' result(s)</p>'+(r.length?'<div class="grid">'+r.map(function(o){return card(o,true)}).join("")+'</div>':'<div class="empty">No matches. Remove a filter or try a broader skill.</div>')}
function job(id){var o=DB.opps.filter(function(x){return x.id===id})[0];
 if(!o||(o.status!=="approved"&&!(me&&(me.role==="admin"||me.id===o.empId))))return '<div class="msg">This opportunity does not exist or was removed.</div><a class="btn alt" href="#/browse">Back to browse</a>';
 var s=me&&me.role==="student"?score(me,o):null,applied=me&&DB.apps.some(function(a){return a.sid===me.id&&a.oid===o.id}),sv=me&&DB.saved.some(function(a){return a.sid===me.id&&a.oid===o.id});
 var act="";if(!me)act='<a class="btn" href="#/login">Log in to apply</a>';
 else if(me.role==="student"){act=!open_(o)?'<span class="bad-t">Applications closed.</span>':applied?'<span class="ok">You have applied.</span>':'<button class="btn" data-act="apply" data-id="'+esc(o.id)+'">Apply now</button>';act+=' <button class="btn alt" data-act="save" data-id="'+esc(o.id)+'">'+(sv?"Unsave":"Save")+'</button> <button class="btn alt" data-act="report" data-id="'+esc(o.id)+'">Report listing</button>'}
 return '<article class="card"><span class="pill '+ver(o)+'">'+ver(o)+' employer</span> <span class="pill '+o.status+'">'+esc(o.status)+'</span><h1>'+esc(o.title)+'</h1><div class="meta">'+esc(o.company)+'</div>'+(owner(o)&&owner(o).about?'<p class="meta">'+esc(owner(o).about)+(owner(o).website&&/^https?:\/\//.test(owner(o).website)?' · <a href="'+esc(owner(o).website)+'" rel="noopener noreferrer" target="_blank">Website</a>':'')+'</p>':'')+(s?'<p class="score">'+s.pct+'% skill match'+(s.miss.length?' · Missing: '+esc(s.miss.join(", ")):' · You have every listed skill')+'</p>':"")+'<p>'+o.skills.map(function(k){return'<span class="tag">'+esc(k)+'</span>'}).join("")+'</p><p><b>Qualification:</b> '+esc(o.qual)+'<br><b>Location:</b> '+esc(o.loc)+' ('+esc(o.mode)+')<br><b>Pay:</b> '+esc(o.stipend)+'<br><b>Duration:</b> '+esc(o.duration)+'<br><b>Deadline:</b> '+esc(o.deadline)+'</p><p style="white-space:pre-wrap">'+esc(o.desc)+'</p><div class="row">'+act+'</div></article>'}
function authForm(reg){return '<h1>'+(reg?"Create your account":"Log in")+'</h1><div id="err"></div><form class="stack" data-form="'+(reg?"register":"login")+'">'+(reg?'<label>Full name<input name="name" required maxlength="80"></label><label>I am a<select name="role"><option value="student">Student / fresher</option><option value="employer">Employer / recruiter</option></select></label><label>Company (employers only)<input name="company" maxlength="100"></label>':"")+'<label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password'+(reg?' (8+ characters, with a letter and a number)':"")+'<input name="password" type="password" required minlength="'+(reg?8:1)+'" autocomplete="'+(reg?"new-password":"current-password")+'"></label><button class="btn">'+(reg?"Create account":"Log in")+'</button></form>'+(reg||LIVE?"":'<p class="meta">Demo logins: employer@hub.demo / Employer@123 · admin@hub.demo / Admin@123</p>')}
function need(role){if(!me)return'<div class="msg">Log in to continue.</div><a class="btn" href="#/login">Log in</a>';if(role&&me.role!==role)return'<div class="msg">Access denied for your account type.</div>';return""}
function student(){var g=need("student");if(g)return g;var my=DB.apps.filter(function(a){return a.sid===me.id});
 var rec=DB.opps.filter(open_).map(function(o){return{o:o,s:score(me,o).pct}}).sort(function(a,b){return b.s-a.s}).slice(0,3);
 var noSk=!(me.skills&&me.skills.length);
 return '<h1>Hi, '+esc(me.name.split(" ")[0])+'</h1>'+(noSk?'<div class="msg">Add your skills in <a href="#/profile">Profile</a> to get matches.</div>':"")+'<div class="stats"><div class="card"><b>'+my.length+'</b>Applications</div><div class="card"><b>'+DB.saved.filter(function(s){return s.sid===me.id}).length+'</b>Saved</div><div class="card"><b>'+my.filter(function(a){return a.status==="shortlisted"}).length+'</b>Shortlisted</div></div><h2>Recommended</h2><div class="grid">'+rec.map(function(x){return card(x.o,true)}).join("")+'</div><h2>My applications</h2>'+(my.length?'<div class="scroll"><table><tr><th>Role</th><th>Applied</th><th>Status</th></tr>'+my.map(function(a){var o=DB.opps.filter(function(x){return x.id===a.oid})[0];return'<tr><td>'+(o?'<a href="#/job/'+esc(o.id)+'">'+esc(o.title)+'</a>':"Removed listing")+'</td><td>'+esc(a.date)+'</td><td><span class="pill '+esc(a.status)+'">'+esc(a.status)+'</span></td></tr>'}).join("")+'</table></div>':'<div class="empty">No applications yet. <a href="#/browse">Find your first opportunity</a>.</div>')}
function saved(){var g=need("student");if(g)return g;var l=DB.saved.filter(function(s){return s.sid===me.id}).map(function(s){return DB.opps.filter(function(o){return o.id===s.oid})[0]}).filter(Boolean);
 return '<h1>Saved</h1>'+(l.length?'<div class="grid">'+l.map(function(o){return card(o,true)}).join("")+'</div>':'<div class="empty">Nothing saved. Use Save on any listing.</div>')}
function profile(){var g=need("student");if(g)return g;return '<h1>Your profile</h1><form class="stack" data-form="profile"><label>Full name<input name="name" required maxlength="80" value="'+esc(me.name)+'"></label><label>Degree and college<input name="degree" maxlength="120" value="'+esc(me.degree||"")+'"></label><label>Skills (comma-separated)<input name="skills" maxlength="400" value="'+esc((me.skills||[]).join(", "))+'"></label><label>Preferred location<input name="loc" maxlength="80" value="'+esc(me.loc||"")+'"></label><button class="btn">Save profile</button></form><h2>Resume</h2>'+(LIVE?'<p class="meta">PDF only, max 2 MB. Only you, employers you apply to, and admins can open it. Status: '+(me.resume?"uploaded":"none yet")+'</p><form class="stack" data-form="resume"><label>Resume file<input name="file" type="file" accept="application/pdf" required></label><button class="btn">Upload resume</button></form>':'<p class="meta">Resume upload needs the live Supabase mode.</p>')}
function employer(){var g=need("employer");if(g)return g;var mine=DB.opps.filter(function(o){return o.empId===me.id});
 var h='<h1>'+esc(me.company||"Employer")+'</h1><p>Company verification: <span class="pill '+esc(me.verified)+'">'+esc(me.verified)+'</span></p><p class="row"><a class="btn" href="#/post">Post an opportunity</a><a class="btn alt" href="#/eprofile">Company profile</a></p><h2>My listings</h2>';
 if(!mine.length)return h+'<div class="empty">No listings yet.</div>';
 return h+mine.map(function(o){var as=DB.apps.filter(function(a){return a.oid===o.id});return'<div class="card" style="margin-bottom:12px"><div class="row"><b>'+esc(o.title)+'</b><span class="pill '+o.status+'">'+esc(o.status)+'</span><span class="meta">'+as.length+' applicant(s)</span><button class="btn sm alt" data-act="closeopp" data-id="'+esc(o.id)+'">Close listing</button>'+(LIVE?' <a class="btn sm alt" href="#/edit/'+esc(o.id)+'">Edit</a> <button class="btn sm bad" data-act="delopp" data-id="'+esc(o.id)+'">Delete</button>':"")+'</div>'+(as.length?'<div class="scroll"><table><tr><th>Student</th><th>Skills</th><th>Status</th><th>Update</th></tr>'+as.map(function(a){var u=DB.users.filter(function(x){return x.id===a.sid})[0]||{};return'<tr><td>'+esc(u.name)+'<br><span class="meta">'+esc(u.email)+'</span>'+(u.resume?'<br><button class="btn sm alt" data-act="resume" data-id="'+esc(u.resume)+'">View resume</button>':"")+'</td><td>'+esc((u.skills||[]).join(", "))+'</td><td><span class="pill '+esc(a.status)+'">'+esc(a.status)+'</span></td><td>'+["shortlisted","rejected","selected"].map(function(s){return'<button class="btn sm alt" data-act="setapp" data-id="'+esc(a.id)+'" data-s="'+s+'">'+s+'</button>'}).join(" ")+'</td></tr>'}).join("")+'</table></div>':"")+'</div>'}).join("")}
function post(o){var g=need("employer");if(g)return g;o=o||{};var ed=!!o.id;function v(k){return esc(o[k]==null?"":o[k])}
 function sel(k,list){return list.map(function(x){return'<option'+(o[k]===x?" selected":"")+'>'+x+'</option>'}).join("")}
 return '<h1>'+(ed?"Edit opportunity":"Post an opportunity")+'</h1><p class="meta">'+(ed?"Saving sends the listing back for admin review.":"New listings are reviewed by an admin before students can see them.")+'</p><div id="err"></div><form class="stack" data-form="post"><input type="hidden" name="id" value="'+v("id")+'"><label>Title<input name="title" required maxlength="100" value="'+v("title")+'"></label><label>Type<select name="type">'+sel("type",["Internship","Job"])+'</select></label><label>Required skills (comma-separated)<input name="skills" required maxlength="300" value="'+esc((o.skills||[]).join(", "))+'"></label><label>Qualification<input name="qual" required maxlength="100" value="'+v("qual")+'"></label><label>Location<input name="loc" required maxlength="80" value="'+v("loc")+'"></label><label>Work mode<select name="mode">'+sel("mode",["On-site","Hybrid","Remote"])+'</select></label><label>Stipend / salary<input name="stipend" required maxlength="60" value="'+v("stipend")+'"></label><label>Duration<input name="duration" required maxlength="40" value="'+v("duration")+'"></label><label>Application deadline<input name="deadline" type="date" required min="'+today()+'" value="'+v("deadline")+'"></label><label>Description<textarea name="desc" required maxlength="3000">'+v("desc")+'</textarea></label><button class="btn">'+(ed?"Save and resubmit":"Submit for review")+'</button></form>'}
function edit(id){var g=need("employer");if(g)return g;var o=DB.opps.filter(function(x){return x.id===id&&x.empId===me.id})[0];return LIVE&&o?post(o):'<div class="msg">That listing was not found.</div><a class="btn alt" href="#/employer">Back</a>'}
function eprofile(){var g=need("employer");if(g)return g;return '<h1>Company profile</h1><p class="meta">Company name: <b>'+esc(me.company||"")+'</b> (fixed after signup so verification stays meaningful). Verification: <span class="pill '+esc(me.verified)+'">'+esc(me.verified)+'</span></p><div id="err"></div><form class="stack" data-form="eprofile"><label>Website (https://…)<input name="website" type="url" maxlength="200" value="'+esc(me.website||"")+'"></label><label>About the company<textarea name="about" maxlength="600">'+esc(me.about||"")+'</textarea></label><button class="btn">Save company profile</button></form>'}
function studentsTable(){var st=DB.users.filter(function(u){return u.role==="student"});return st.length?'<div class="scroll"><table><tr><th>Name</th><th>Email</th><th>Skills</th><th>Action</th></tr>'+st.map(function(u){return'<tr><td>'+esc(u.name)+(u.suspended?' <span class="pill rejected">suspended</span>':"")+'</td><td>'+esc(u.email)+'</td><td>'+esc((u.skills||[]).join(", "))+'</td><td><button class="btn sm alt" data-act="suspend" data-id="'+esc(u.id)+'">'+(u.suspended?"Reactivate":"Suspend")+'</button></td></tr>'}).join("")+'</table></div>':'<div class="empty">No students yet.</div>'}
function admin(){var g=need("admin");if(g)return g;var pend=DB.opps.filter(function(o){return o.status==="pending"}),emps=DB.users.filter(function(u){return u.role==="employer"});
 function n(r){return DB.users.filter(function(u){return u.role===r}).length}
 return '<h1>Admin</h1><div class="stats"><div class="card"><b>'+n("student")+'</b>Students</div><div class="card"><b>'+n("employer")+'</b>Employers</div><div class="card"><b>'+DB.opps.filter(open_).length+'</b>Live listings</div><div class="card"><b>'+pend.length+'</b>Pending review</div><div class="card"><b>'+DB.reports.filter(function(r){return!r.done}).length+'</b>Open reports</div></div>'
 +'<h2>Listings awaiting review</h2>'+(pend.length?pend.map(function(o){return'<div class="card row" style="margin-bottom:8px"><a href="#/job/'+esc(o.id)+'"><b>'+esc(o.title)+'</b></a><span class="meta">'+esc(o.company)+'</span><button class="btn sm" data-act="modopp" data-id="'+esc(o.id)+'" data-s="approved">Approve</button><button class="btn sm bad" data-act="modopp" data-id="'+esc(o.id)+'" data-s="rejected">Reject</button></div>'}).join(""):'<div class="empty">Queue is clear.</div>')
 +'<h2>Employers</h2><div class="scroll"><table><tr><th>Company</th><th>Email</th><th>Status</th><th>Action</th></tr>'+emps.map(function(u){return'<tr><td>'+esc(u.company)+'</td><td>'+esc(u.email)+'</td><td><span class="pill '+esc(u.verified)+'">'+esc(u.verified)+'</span>'+(u.suspended?' <span class="pill rejected">suspended</span>':"")+'</td><td><button class="btn sm" data-act="verify" data-id="'+esc(u.id)+'" data-s="verified">Verify</button> <button class="btn sm bad" data-act="verify" data-id="'+esc(u.id)+'" data-s="rejected">Reject</button> <button class="btn sm alt" data-act="suspend" data-id="'+esc(u.id)+'">'+(u.suspended?"Reactivate":"Suspend")+'</button></td></tr>'}).join("")+'</table></div>'
 +'<h2>Students</h2>'+studentsTable()+'<h2>Reports</h2>'+(DB.reports.filter(function(r){return!r.done}).length?DB.reports.filter(function(r){return!r.done}).map(function(r){var o=DB.opps.filter(function(x){return x.id===r.oid})[0];return'<div class="card row" style="margin-bottom:8px"><span>'+esc(o?o.title:"Removed listing")+'</span><span class="meta">'+esc(r.reason)+'</span><button class="btn sm bad" data-act="rmopp" data-id="'+esc(r.oid)+'">Remove listing</button><button class="btn sm alt" data-act="dismiss" data-id="'+esc(r.id)+'">Dismiss</button></div>'}).join(""):'<div class="empty">No open reports.</div>')}
// ---------- router
function route(){me=sess();nav();var h=location.hash.replace(/^#/,"")||"/",qi=h.indexOf("?"),q=qi>=0?h.slice(qi+1):"",path=qi>=0?h.slice(0,qi):h,html;
 try{var m;
  if(path==="/")html=home();else if(path==="/browse")html=browse(q);else if((m=path.match(/^\/job\/([\w-]+)$/)))html=job(m[1]);
  else if(path==="/login")html=authForm(false);else if(path==="/register")html=authForm(true);
  else if(path==="/student")html=student();else if(path==="/saved")html=saved();else if(path==="/profile")html=profile();
  else if(path==="/employer")html=employer();else if(path==="/post")html=post();else if(path==="/eprofile")html=eprofile();else if((m=path.match(/^\/edit\/([\w-]+)$/)))html=edit(m[1]);else if(path==="/admin")html=admin();
  else html='<div class="msg">Page not found.</div><a class="btn alt" href="#/">Go home</a>'}
 catch(e){console.error(e);html='<div class="msg">Something went wrong loading this page. Reload and try again.</div>'}
 $("#app").innerHTML=html;document.title="Student Career Hub";window.scrollTo(0,0)}
function err(m){var e=$("#err");if(e)e.innerHTML='<div class="msg" role="alert">'+esc(m)+'</div>';else toast(m)}
function go(h){if(location.hash===h)nav_();else location.hash=h}
// ---------- actions
document.addEventListener("submit",async function(ev){var f=ev.target.getAttribute&&ev.target.getAttribute("data-form");if(!f)return;ev.preventDefault();var d=Object.fromEntries(new FormData(ev.target).entries());if(LIVE&&(f==="login"||f==="profile"||f==="post"||f==="resume"||f==="eprofile"))return liveSubmit(f,d);
 if(f==="search"||f==="filter"){var p=new URLSearchParams();["q","loc","type","mode","sort"].forEach(function(k){if(d[k])p.set(k,d[k])});go("#/browse"+(p.toString()?"?"+p:""))}
 else if(f==="register"){var email=String(d.email||"").trim().toLowerCase(),pw=String(d.password||""),name=String(d.name||"").trim(),role=d.role==="employer"?"employer":"student";
  if(!name)return err("Enter your full name.");if(!/^\S+@\S+\.\S+$/.test(email))return err("Enter a valid email address.");
  if(pw.length<8||!/[A-Za-z]/.test(pw)||!/\d/.test(pw))return err("Password needs 8+ characters with at least one letter and one number.");
  if(role==="employer"&&!String(d.company||"").trim())return err("Employers must enter a company name.");if(LIVE)return liveReg(name,email,pw,role,d);
  if(DB.users.some(function(u){return u.email===email}))return err("That email is already registered. Log in instead.");
  var salt=uid(),u={id:"u"+uid(),name:name,email:email,role:role,salt:salt,hash:await hash(pw,salt),skills:[],verified:role==="employer"?"pending":"verified"};
  if(role==="employer")u.company=String(d.company).trim().slice(0,100);DB.users.push(u);save();setSess(u.id);toast("Account created.");go(role==="employer"?"#/employer":"#/profile")}
 else if(f==="login"){var em=String(d.email||"").trim().toLowerCase(),us=DB.users.filter(function(x){return x.email===em})[0];
  if(!us||us.hash!==await hash(String(d.password||""),us.salt))return err("Incorrect email or password.");
  if(us.suspended)return err("This account is suspended. Contact support.");setSess(us.id);go("#/"+us.role)}
 else if(f==="profile"&&me&&me.role==="student"){me.name=String(d.name||"").trim().slice(0,80)||me.name;me.degree=String(d.degree||"").slice(0,120);me.skills=skillsOf(d.skills);me.loc=String(d.loc||"").slice(0,80);save();toast("Profile saved.");go("#/student")}
 else if(f==="post"&&me&&me.role==="employer"){var sk=skillsOf(d.skills);if(!sk.length)return err("Add at least one required skill.");if(!d.deadline||d.deadline<today())return err("Deadline must be today or later.");
  DB.opps.push({id:"o"+uid(),empId:me.id,company:me.company,title:String(d.title).trim().slice(0,100),type:d.type==="Job"?"Job":"Internship",skills:sk,qual:String(d.qual).slice(0,100),loc:String(d.loc).slice(0,80),mode:["Remote","Hybrid","On-site"].indexOf(d.mode)>=0?d.mode:"On-site",stipend:String(d.stipend).slice(0,60),duration:String(d.duration).slice(0,40),deadline:d.deadline,desc:String(d.desc).slice(0,3000),status:"pending",created:today()});save();toast("Submitted for admin review.");go("#/employer")}
});
document.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-act]");if(!b)return;var a=b.getAttribute("data-act"),id=b.getAttribute("data-id"),s=b.getAttribute("data-s");if(LIVE){liveAct(a,id,s);return}
 function opp(){return DB.opps.filter(function(o){return o.id===id})[0]}
 if(a==="logout"){setSess(null);go("#/")}
 else if(a==="apply"){var o=opp();if(!me||me.role!=="student")return;if(!o||!open_(o))return toast("This listing is closed.");if(DB.apps.some(function(x){return x.sid===me.id&&x.oid===id}))return toast("You already applied.");
  DB.apps.push({id:"a"+uid(),sid:me.id,oid:id,status:"applied",date:today()});save();toast("Application submitted.");route()}
 else if(a==="save"){if(!me||me.role!=="student")return;var i=DB.saved.findIndex(function(x){return x.sid===me.id&&x.oid===id});if(i>=0){DB.saved.splice(i,1);toast("Removed from saved.")}else{DB.saved.push({sid:me.id,oid:id});toast("Saved.")}save();route()}
 else if(a==="report"){var r=prompt("Why are you reporting this listing?");if(r&&r.trim()){DB.reports.push({id:"r"+uid(),sid:me.id,oid:id,reason:r.trim().slice(0,300),done:false});save();toast("Report sent to admin.")}}
 else if(a==="setapp"){var ap=DB.apps.filter(function(x){return x.id===id})[0],oo=ap&&DB.opps.filter(function(x){return x.id===ap.oid})[0];if(me&&me.role==="employer"&&oo&&oo.empId===me.id&&["shortlisted","rejected","selected"].indexOf(s)>=0){ap.status=s;save();toast("Status updated.");route()}}
 else if(a==="closeopp"){var o2=opp();if(me&&me.role==="employer"&&o2&&o2.empId===me.id){o2.status="closed";save();toast("Listing closed.");route()}}
 else if(me&&me.role==="admin"){
  if(a==="modopp"&&["approved","rejected"].indexOf(s)>=0){var o3=opp();if(o3){o3.status=s;save();toast("Listing "+s+".");route()}}
  else if(a==="verify"&&["verified","rejected"].indexOf(s)>=0){var u=DB.users.filter(function(x){return x.id===id&&x.role==="employer"})[0];if(u){u.verified=s;save();toast("Employer "+s+".");route()}}
  else if(a==="suspend"){var u2=DB.users.filter(function(x){return x.id===id&&x.role==="employer"})[0];if(u2){u2.suspended=!u2.suspended;save();route()}}
  else if(a==="rmopp"){DB.opps=DB.opps.filter(function(x){return x.id!==id});DB.apps=DB.apps.filter(function(x){return x.oid!==id});DB.saved=DB.saved.filter(function(x){return x.oid!==id});DB.reports.forEach(function(r){if(r.oid===id)r.done=true});save();toast("Listing removed.");route()}
  else if(a==="dismiss"){DB.reports.forEach(function(r){if(r.id===id)r.done=true});save();route()}}
});
// ---------- Supabase (REST + Auth over fetch, no library needed)
function tokSet(t){TOK=t;try{t?localStorage.setItem("hub_tok",JSON.stringify(t)):localStorage.removeItem("hub_tok")}catch(e){}}
function tokLoad(){try{var t=JSON.parse(localStorage.getItem("hub_tok"));return t&&t.access&&t.uid?t:null}catch(e){return null}}
function mk(r){return{access:r.access_token,refresh:r.refresh_token,uid:r.user&&r.user.id,exp:Date.now()+(r.expires_in||3600)*1000}}
async function raw(path,o){o=o||{};var h={apikey:CFG.key,"Content-Type":"application/json"};if(o.auth!==false&&TOK)h.Authorization="Bearer "+TOK.access;if(o.ctype)h["Content-Type"]=o.ctype;if(o.upsert)h["x-upsert"]="true";
 var r=await fetch(CFG.url+path,{method:o.method||"GET",headers:h,body:o.blob||(o.body?JSON.stringify(o.body):undefined)});var t=await r.text(),j=null;try{j=t?JSON.parse(t):null}catch(e){}
 if(!r.ok){var e=new Error((j&&(j.msg||j.message||j.error_description||j.error))||"Request failed ("+r.status+")");e.status=r.status;throw e}return j}
async function api(path,o){if(TOK&&TOK.exp-Date.now()<60000){try{tokSet(mk(await raw("/auth/v1/token?grant_type=refresh_token",{method:"POST",auth:false,body:{refresh_token:TOK.refresh}})))}catch(e){tokSet(null)}}return raw(path,o)}
function friendly(e){if(e&&e.status===409)return"That already exists (for example, you already applied).";if(e&&(e.status===401||e.status===403))return"Not allowed, or your session expired. Log in again.";if(e instanceof TypeError)return"Network error. Check your connection and retry.";return e&&e.message?e.message:"Something went wrong."}
async function refresh(){var q="/rest/v1/",ps=[api(q+"hub_opportunities?select=*&order=created_at.desc"),api(q+"hub_employers?select=*")];
 if(TOK)ps.push(api(q+"hub_profiles?select=*"),api(q+"hub_applications?select=*"),api(q+"hub_saved?select=*"),api(q+"hub_reports?select=*"));
 var r=await Promise.all(ps);
 DB.opps=r[0].map(function(o){return{id:o.id,empId:o.employer_id,company:o.company||"",title:o.title,type:o.type,skills:o.skills||[],qual:o.qual||"",loc:o.loc||"",mode:o.mode||"On-site",stipend:o.stipend||"",duration:o.duration||"",deadline:o.deadline,desc:o.description||"",status:o.status,created:String(o.created_at||"").slice(0,10)}});
 var us={};r[1].forEach(function(e){us[e.id]={id:e.id,name:e.company||"",company:e.company,role:"employer",verified:e.verified,website:e.website,about:e.about,skills:[]}});
 (r[2]||[]).forEach(function(p){us[p.id]={id:p.id,name:p.name,email:p.email,role:p.role,degree:p.degree,loc:p.loc,skills:p.skills||[],company:p.company,verified:p.verified,suspended:p.suspended,resume:p.resume_path,website:p.website,about:p.about}});
 DB.users=Object.keys(us).map(function(k){return us[k]});
 DB.apps=(r[3]||[]).map(function(a){return{id:a.id,sid:a.student_id,oid:a.opportunity_id,status:a.status,date:String(a.created_at||"").slice(0,10)}});
 DB.saved=(r[4]||[]).map(function(a){return{sid:a.student_id,oid:a.opportunity_id}});
 DB.reports=(r[5]||[]).map(function(a){return{id:a.id,sid:a.student_id,oid:a.opportunity_id,reason:a.reason,done:a.done}})}
async function nav_(){if(!LIVE)return route();$("#app").innerHTML='<div class="empty">Loading…</div>';
 try{try{await refresh()}catch(e){if(e.status===401&&TOK){tokSet(null);await refresh()}else throw e}}
 catch(e){me=null;nav();var hint=/schema cache|Could not find the table|does not exist/i.test(e.message||"")?'<p><b>The database is not set up yet.</b> In Supabase open SQL Editor, run supabase-setup.sql, then reload this page.</p>':"";$("#app").innerHTML='<div class="msg">Could not reach the server: '+esc(friendly(e))+'</div>'+hint+'<button class="btn" data-act="retry">Retry</button>';return}
 route()}
async function liveReg(name,email,pw,role,d){try{var r=await raw("/auth/v1/signup",{method:"POST",auth:false,body:{email:email,password:pw,data:{name:name,role:role,company:role==="employer"?String(d.company).trim().slice(0,100):""}}});
 var usr=r&&(r.user||r);if(usr&&Array.isArray(usr.identities)&&usr.identities.length===0)return err("That email is already registered. Log in instead.");
 if(r&&r.access_token){tokSet(mk(r));toast("Account created.");return go(role==="employer"?"#/employer":"#/profile")}
 go("#/login");toast("Account created. Confirm the email we sent, then log in.")}catch(e){err(friendly(e))}}
async function liveSubmit(f,d){try{
 if(f==="login"){var r;try{r=await raw("/auth/v1/token?grant_type=password",{method:"POST",auth:false,body:{email:String(d.email||"").trim().toLowerCase(),password:String(d.password||"")}})}catch(e){return err(/confirm/i.test(e.message)?"Confirm your email first, then log in.":e.status&&e.status<500?"Incorrect email or password.":friendly(e))}
  tokSet(mk(r));await refresh();var u=sess();if(!u){tokSet(null);return err("This account is suspended or has no profile. Contact support.")}return go("#/"+u.role)}
 if(!me)return err("Log in first.");
 if(f==="profile"){await api("/rest/v1/hub_profiles?id=eq."+encodeURIComponent(me.id),{method:"PATCH",body:{name:String(d.name||"").trim().slice(0,80)||me.name,degree:String(d.degree||"").slice(0,120),skills:skillsOf(d.skills),loc:String(d.loc||"").slice(0,80)}});toast("Profile saved.");return go("#/student")}
 if(f==="resume"){var fl=d.file;if(!fl||!fl.size)return err("Choose a PDF file.");if(fl.size>2097152)return err("Resume is larger than 2 MB.");
  if(fl.type!=="application/pdf"||(await fl.slice(0,4).text())!=="%PDF")return err("Only real PDF files are accepted.");
  var rp=me.id+"/resume.pdf";await api("/storage/v1/object/hub-resumes/"+rp,{method:"POST",blob:fl,ctype:"application/pdf",upsert:true});
  await api("/rest/v1/hub_profiles?id=eq."+encodeURIComponent(me.id),{method:"PATCH",body:{resume_path:rp}});toast("Resume uploaded.");return nav_()}
 if(f==="eprofile"){var wb=String(d.website||"").trim();if(wb&&!/^https?:\/\/\S+$/.test(wb))return err("Website must start with http:// or https://");
  await api("/rest/v1/hub_profiles?id=eq."+encodeURIComponent(me.id),{method:"PATCH",body:{website:wb||null,about:String(d.about||"").trim().slice(0,600)||null}});toast("Company profile saved.");return nav_()}
 if(f==="post"){var sk=skillsOf(d.skills);if(!sk.length)return err("Add at least one required skill.");if(!d.deadline||d.deadline<today())return err("Deadline must be today or later.");
  await api("/rest/v1/hub_opportunities"+(d.id?"?id=eq."+encodeURIComponent(d.id):""),{method:d.id?"PATCH":"POST",body:{employer_id:me.id,title:String(d.title).trim().slice(0,100),type:d.type==="Job"?"Job":"Internship",skills:sk,qual:String(d.qual).slice(0,100),loc:String(d.loc).slice(0,80),mode:["Remote","Hybrid","On-site"].indexOf(d.mode)>=0?d.mode:"On-site",stipend:String(d.stipend).slice(0,60),duration:String(d.duration).slice(0,40),deadline:d.deadline,description:String(d.desc).slice(0,3000),status:"pending"}});toast("Submitted for admin review.");go("#/employer")}
}catch(e){err(friendly(e))}}
async function liveAct(a,id,s){try{
 if(a==="retry")return nav_();
 if(a==="logout"){try{await raw("/auth/v1/logout",{method:"POST"})}catch(e){}tokSet(null);return go("#/")}
 if(!me)return;var R="/rest/v1/",e=encodeURIComponent(id||"");
 if(a==="apply")await api(R+"hub_applications",{method:"POST",body:{student_id:me.id,opportunity_id:id}}),toast("Application submitted.");
 else if(a==="save"){if(DB.saved.some(function(x){return x.sid===me.id&&x.oid===id}))await api(R+"hub_saved?student_id=eq."+me.id+"&opportunity_id=eq."+e,{method:"DELETE"}),toast("Removed from saved.");else await api(R+"hub_saved",{method:"POST",body:{student_id:me.id,opportunity_id:id}}),toast("Saved.")}
 else if(a==="report"){var r=prompt("Why are you reporting this listing?");if(!r||!r.trim())return;await api(R+"hub_reports",{method:"POST",body:{student_id:me.id,opportunity_id:id,reason:r.trim().slice(0,300)}});toast("Report sent to admin.")}
 else if(a==="setapp"&&["shortlisted","rejected","selected"].indexOf(s)>=0)await api(R+"hub_applications?id=eq."+e,{method:"PATCH",body:{status:s}}),toast("Status updated.");
 else if(a==="closeopp")await api(R+"hub_opportunities?id=eq."+e,{method:"PATCH",body:{status:"closed"}}),toast("Listing closed.");
 else if(a==="modopp"&&["approved","rejected"].indexOf(s)>=0)await api(R+"hub_opportunities?id=eq."+e,{method:"PATCH",body:{status:s}}),toast("Listing "+s+".");
 else if(a==="verify"&&["verified","rejected"].indexOf(s)>=0)await api(R+"hub_profiles?id=eq."+e,{method:"PATCH",body:{verified:s}}),toast("Employer "+s+".");
 else if(a==="suspend"){var u=DB.users.filter(function(x){return x.id===id})[0];if(!u)return;await api(R+"hub_profiles?id=eq."+e,{method:"PATCH",body:{suspended:!u.suspended}})}
 else if(a==="rmopp")await api(R+"hub_opportunities?id=eq."+e,{method:"DELETE"}),toast("Listing removed.");
 else if(a==="dismiss")await api(R+"hub_reports?id=eq."+e,{method:"PATCH",body:{done:true}});
 else if(a==="delopp"){if(!confirm("Delete this listing and its applications? This cannot be undone."))return;await api(R+"hub_opportunities?id=eq."+e,{method:"DELETE"}),toast("Listing deleted.")}
 else if(a==="resume"){var w=window.open("","_blank");try{var sg=await api("/storage/v1/object/sign/hub-resumes/"+String(id).split("/").map(encodeURIComponent).join("/"),{method:"POST",body:{expiresIn:300}});if(w)w.location.href=CFG.url+"/storage/v1"+sg.signedURL;else toast("Allow pop-ups to view the resume.")}catch(x2){if(w)w.close();throw x2}return}
 else return;
 nav_()}catch(x){toast(friendly(x))}}
window.addEventListener("hashchange",nav_);
window.addEventListener("error",function(ev){var a=$("#app");if(a&&!a.innerHTML.trim())a.innerHTML='<div class="msg">Something went wrong: '+esc(ev.message)+'. Reload the page.</div>'});
window.addEventListener("unhandledrejection",function(ev){toast(friendly(ev.reason))});
(async function init(){if(CFG.mode==="supabase"&&!LIVE){nav();$("#app").innerHTML='<div class="msg">Supabase settings are missing. Fill in url and key in config.js, or set mode to "demo".</div>';return}if(LIVE){DB={users:[],opps:[],apps:[],saved:[],reports:[]};TOK=tokLoad();return nav_()}DB=load();if(!DB)await seed();route()})();
window.__hub={score:score,esc:esc,get db(){return DB}};
})();
