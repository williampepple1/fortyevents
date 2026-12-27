import assert from 'node:assert/strict';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
const base='http://localhost:3000';
const password=readFileSync('.local/admin-password.txt','utf8').trim();
const prefix='integration-'+Date.now();
let cookie='';let enquiryId;let invoiceId;let counted=false;let beforeCount=0;let originalContent;let uploadedPath;const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
async function request(route,method='GET',body,authenticated=true,origin=base) {
 const headers={Origin:origin};
 if(body!==undefined)headers['Content-Type']='application/json';
 if(cookie&&authenticated)headers.Cookie=cookie;
 const response=await fetch(base+'/api/'+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await response.json();return {response,data};
}
try{
 let r=await request('admin/overview','GET',undefined,false);assert.equal(r.response.status,401);
 r=await request('login','POST',{username:'admin',password},false,'https://attacker.example');assert.equal(r.response.status,403);
 r=await request('login','POST',{username:'admin',password:'definitely-wrong'},false);assert.equal(r.response.status,401);
 r=await request('login','POST',{username:'owner',password},false);assert.equal(r.response.status,401);
 r=await request('login','POST',{username:'admin',password},false);assert.equal(r.response.status,200);
 const setCookie=r.response.headers.get('set-cookie');assert.match(setCookie,/HttpOnly/i);assert.match(setCookie,/SameSite=Strict/i);cookie=setCookie.split(';')[0];
 r=await request('admin/overview');assert.equal(r.response.status,200);beforeCount=r.data.visits.find(v=>v.sk===today+'#/privacy')?.count||0;
 assert.ok(r.data.content?.heroTitle);assert.ok(Array.isArray(r.data.projects));assert.ok(Array.isArray(r.data.invoices));assert.equal(typeof r.data.expiresAt,'number');
 r=await request('admin/session');assert.equal(r.response.status,200);assert.equal(typeof r.data.expiresAt,'number');
 console.log('PASS: protected API, origin checks and password sign-in');
 const enquiry={name:'Integration Test',email:'integration@example.com',phone:'+2348000000000',type:'Weddings',date:'2099-01-01',guests:120,budget:'Test only',location:'Test venue',message:'Automated local integration check. Delete after test.',consent:true,website:''};
 r=await request('enquiries','POST',{...enquiry,consent:false},false);assert.equal(r.response.status,400);
 r=await request('enquiries','POST',enquiry,false);assert.equal(r.response.status,201);enquiryId=r.data.id;
 r=await request('admin/overview');assert.ok(r.data.enquiries.find(e=>e.id===enquiryId&&e.status==='New'));
 r=await request('admin/enquiries','PATCH',{id:enquiryId,status:'Contacted'});assert.equal(r.response.status,200);
 r=await request('admin/enquiries','PATCH',{id:enquiryId,notes:'Call after 4pm',followUp:'2099-01-02',needsReply:false,quote:'Draft proposal',deposit:'Requested',payment:'Partial',tasks:[{id:'task-1',text:'Confirm venue',done:false}]});assert.equal(r.response.status,200);
 r=await request('admin/overview');const saved=r.data.enquiries.find(e=>e.id===enquiryId);assert.equal(saved.status,'Contacted');assert.equal(saved.notes,'Call after 4pm');assert.equal(saved.followUp,'2099-01-02');assert.equal(saved.deposit,'Requested');assert.equal(saved.tasks[0].text,'Confirm venue');assert.ok(saved.activity.length>=2);
 console.log('PASS: enquiry validation, persistence, notes and status update');
 const project={id:prefix,title:'Integration test story',category:'Corporate',image:'/media/event-1.jpg',description:'An automated test of portfolio persistence.',credit:'Test only',source:'',featured:false};
 r=await request('admin/projects','PUT',project);assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.ok(r.data.projects.find(p=>p.id===prefix));
 r=await request('admin/projects','PUT',{...project,title:'Updated integration story'});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.projects.find(p=>p.id===prefix).title,'Updated integration story');
 r=await request('admin/projects','PATCH',{id:prefix,hidden:true,sortOrder:1});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.projects.find(p=>p.id===prefix).hidden,true);
 r=await request('admin/projects','DELETE',{id:prefix});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.projects.find(p=>p.id===prefix),undefined);
 originalContent=r.data.content;
 r=await request('admin/content','PUT',{...originalContent,heroTitle:'Integration hero title'});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.content.heroTitle,'Integration hero title');
 r=await request('admin/content','PUT',originalContent);assert.equal(r.response.status,200);
 const invoice={clientName:'Integration Client',clientEmail:'invoice@example.com',clientPhone:'+2348000000000',eventType:'Weddings',eventDate:'2099-01-01',location:'Test venue',issueDate:today,dueDate:today,items:[{id:'item-1',description:'Planning fee',quantity:1,unitPrice:1000}],discount:0,notes:'Integration invoice',status:'Draft'};
 r=await request('admin/invoices','PUT',invoice);assert.equal(r.response.status,200);invoiceId=r.data.invoice.id;assert.match(r.data.invoice.number,/^FE-\d{4}-\d{4}$/);
 const pdf=await fetch(base+'/api/admin/invoices/'+invoiceId+'/pdf',{headers:{Cookie:cookie}});assert.equal(pdf.status,200);assert.equal(pdf.headers.get('content-type'),'application/pdf');assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,4).toString(),'%PDF');
 r=await request('admin/invoices','DELETE',{id:invoiceId});assert.equal(r.response.status,200);invoiceId=undefined;
 r=await request('admin/password','POST',{current:'definitely-wrong',next:'twelve-chars!'});assert.equal(r.response.status,401);
 r=await request('admin/retention','POST',{action:'archive-closed',days:90});assert.equal(r.response.status,200);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
 const upload=new FormData();upload.append('file',new Blob([png],{type:'image/png'}),'pixel.png');
 const uploaded=await fetch(base+'/api/admin/upload',{method:'POST',headers:{Origin:base,Cookie:cookie},body:upload});
 const uploadedData=await uploaded.json();assert.equal(uploaded.status,200);assert.match(uploadedData.path,/^\/media\/upload-/);uploadedPath=uploadedData.path;
 console.log('PASS: portfolio create, edit, hide, delete, content, password check, retention and photo upload');
 r=await request('visits','POST',{path:'/privacy',consent:false},false);assert.equal(r.response.status,400);
 r=await request('visits','POST',{path:'/privacy',consent:true},false);assert.equal(r.response.status,200);counted=true;
 r=await request('admin/overview');assert.equal(r.data.visits.find(v=>v.sk===today+'#/privacy').count,beforeCount+1);
 console.log('PASS: analytics consent and atomic page count');
 r=await request('admin/enquiries','DELETE',{id:enquiryId});assert.equal(r.response.status,200);enquiryId=undefined;
 r=await request('logout','POST',{});assert.equal(r.response.status,200);assert.match(r.response.headers.get('set-cookie'),/Max-Age=0/i);cookie='';
 r=await request('admin/overview');assert.equal(r.response.status,401);
 console.log('PASS: enquiry deletion and sign-out');
 console.log('All local integration checks passed.');
} finally {
 if(enquiryId&&cookie)await request('admin/enquiries','DELETE',{id:enquiryId});
 if(invoiceId&&cookie)await request('admin/invoices','DELETE',{id:invoiceId});
 if(originalContent&&cookie)await request('admin/content','PUT',originalContent);
 if(uploadedPath)try{unlinkSync('public'+uploadedPath);}catch{}
 // Only the local development store is touched; never point this script at AWS.
 const file='.local/data.json';const rows=JSON.parse(readFileSync(file,'utf8')).filter(r=>!(r.pk==='PROJECT'&&r.sk===prefix)&&!(r.pk==='CONTENT'&&r.sk==='site'&&r.heroTitle==='Integration hero title'));
 if(counted){const date=new Date(today+'T12:00:00Z');const day=date.getUTCDay()||7;date.setUTCDate(date.getUTCDate()+4-day);const yearStart=new Date(Date.UTC(date.getUTCFullYear(),0,1));const week=date.getUTCFullYear()+'-W'+String(Math.ceil((((date.getTime()-yearStart.getTime())/86400000)+1)/7)).padStart(2,'0');for(const sk of [today+'#/privacy','W#'+week+'#/privacy','M#'+today.slice(0,7)+'#/privacy','Y#'+today.slice(0,4)+'#/privacy']){const i=rows.findIndex(r=>r.pk==='VISITS'&&r.sk===sk);if(i>=0){rows[i].count=Math.max(0,rows[i].count-1);if(rows[i].count===0)rows.splice(i,1);}}}
 writeFileSync(file,JSON.stringify(rows));
}
