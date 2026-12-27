import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const base='http://localhost:3000';
const password=readFileSync('.local/admin-password.txt','utf8').trim();
const prefix='integration-'+Date.now();
let cookie='';let enquiryId;let counted=false;let beforeCount=0;const today=new Date().toISOString().slice(0,10);
async function request(route,method='GET',body,authenticated=true,origin=base) {
 const headers={Origin:origin};
 if(body!==undefined)headers['Content-Type']='application/json';
 if(cookie&&authenticated)headers.Cookie=cookie;
 const response=await fetch(base+'/api/'+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await response.json();return {response,data};
}
try{
 let r=await request('admin/overview','GET',undefined,false);assert.equal(r.response.status,401);
 r=await request('login','POST',{password},false,'https://attacker.example');assert.equal(r.response.status,403);
 r=await request('login','POST',{password:'definitely-wrong'},false);assert.equal(r.response.status,401);
 r=await request('login','POST',{password},false);assert.equal(r.response.status,200);
 const setCookie=r.response.headers.get('set-cookie');assert.match(setCookie,/HttpOnly/i);assert.match(setCookie,/SameSite=Strict/i);cookie=setCookie.split(';')[0];
 r=await request('admin/overview');assert.equal(r.response.status,200);beforeCount=r.data.visits.find(v=>v.sk===today+'#/privacy')?.count||0;
 console.log('PASS: protected API, origin checks and password sign-in');
 const enquiry={name:'Integration Test',email:'integration@example.com',phone:'+2348000000000',type:'Weddings',date:'2099-01-01',guests:120,budget:'Test only',location:'Test venue',message:'Automated local integration check. Delete after test.',consent:true,website:''};
 r=await request('enquiries','POST',{...enquiry,consent:false},false);assert.equal(r.response.status,400);
 r=await request('enquiries','POST',enquiry,false);assert.equal(r.response.status,201);enquiryId=r.data.id;
 r=await request('admin/overview');assert.ok(r.data.enquiries.find(e=>e.id===enquiryId&&e.status==='New'));
 r=await request('admin/enquiries','PATCH',{id:enquiryId,status:'Contacted'});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.enquiries.find(e=>e.id===enquiryId).status,'Contacted');
 console.log('PASS: enquiry validation, persistence and status update');
 const project={id:prefix,title:'Integration test story',category:'Corporate',image:'/media/event-1.jpg',description:'An automated test of portfolio persistence.',credit:'Test only',source:'',featured:false};
 r=await request('admin/projects','PUT',project);assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.ok(r.data.projects.find(p=>p.id===prefix));
 r=await request('admin/projects','PUT',{...project,title:'Updated integration story'});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.projects.find(p=>p.id===prefix).title,'Updated integration story');
 r=await request('admin/projects','DELETE',{id:prefix});assert.equal(r.response.status,200);
 r=await request('admin/overview');assert.equal(r.data.projects.find(p=>p.id===prefix),undefined);
 console.log('PASS: portfolio create, edit and delete');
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
 // Only the local development store is touched; never point this script at AWS.
 const file='.local/data.json';const rows=JSON.parse(readFileSync(file,'utf8')).filter(r=>!(r.pk==='PROJECT'&&r.sk===prefix));
 if(counted){const i=rows.findIndex(r=>r.pk==='VISITS'&&r.sk===today+'#/privacy');if(i>=0){rows[i].count=Math.max(0,rows[i].count-1);if(rows[i].count===0)rows.splice(i,1);}}
 writeFileSync(file,JSON.stringify(rows));
}
