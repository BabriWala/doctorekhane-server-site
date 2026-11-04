const assert = require('node:assert/strict');
const { startSandbox } = require('./test-sandbox');
(async () => {
 const sandbox = await startSandbox();
 try {
  const request = async (path, method='GET', body, token) => { const r=await fetch(sandbox.base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}); return {status:r.status,...await r.json()}; };
  const login=await request('/auth/login','POST',{email:'admin@example.test',password:'TestOnly!12345'}); const token=login.token || login.accessToken; assert.ok(token,'Admin login token');
  const registered=await request('/blood-donor/register','POST',{name:'Pending Donor',gender:'Male',dob:'1995-02-15',bloodGroup:'O+',city:'Khulna Sadar',district:'Khulna',street:'Test Village',address:'House 1',postalCode:'9000',contactNumber:'01700000099',healthConfirm:true});
  assert.equal(registered.status,201);const id=registered.data.id;
  for(const path of ['/blood-donor','/blood-donor?isActive=false','/blood-donor/active','/blood-donor/city/Khulna%20Sadar']) assert.equal((await request(path)).donors.length,0,path);
  assert.equal((await request('/blood-donor/'+id)).status,404);
  assert.equal((await request('/blood-donor/admin')).status,401);
  const pending=await request('/blood-donor/admin','GET',undefined,token);assert.equal(pending.donors.length,1);assert.equal(pending.donors[0].address.district,'Khulna');
  assert.equal((await request('/blood-donor/'+id+'/donation-info','PUT',{isActive:true})).status,401);
  assert.equal((await request('/blood-donor/'+id+'/donation-info','PUT',{isActive:true},token)).status,200);
  assert.equal((await request('/blood-donor')).donors.length,1);
  assert.equal((await request('/blood-donor/'+id)).status,200);
  const blood={patientName:'Test Patient',bloodGroup:'O+',hospital:'Test Hospital',requiredDate:new Date(Date.now()+86400000*2).toISOString().slice(0,10),contactNumber:'01700000099',urgency:'normal'};
  assert.equal((await request('/blood-requests','POST',blood)).status,400);
  const br=await request('/blood-requests','POST',{...blood,district:'Khulna'});assert.equal(br.status,201);assert.equal(br.data.district,'Khulna');
  const base={summary:'Summary for test article',content:'Content for test article with [Doctors](/doctors)',category:'Health',authorName:'Doctor Ekhane Medical Team',status:'published'};
  const a=await request('/blogs','POST',{...base,title:'First',order:2},token);assert.equal(a.status,201);
  const b=await request('/blogs','POST',{...base,title:'Second',order:1},token);assert.equal(b.status,201);
  const c=await request('/blogs','POST',{...base,title:'Automatic'},token);assert.equal(c.data.order,3);
  assert.deepEqual((await request('/blogs')).data.map(x=>x.title),['Second','First','Automatic']);
  assert.deepEqual((await request('/blogs/admin','GET',undefined,token)).data.map(x=>x.title),['Second','First','Automatic']);
  assert.equal((await request('/blogs/'+a.data._id,'PUT',{order:0},token)).status,400);
  assert.equal((await request('/blogs/'+a.data._id,'PUT',{order:4},token)).status,200);
  assert.deepEqual((await request('/blogs')).data.map(x=>x.title),['Second','Automatic','First']);
  const Blog=require('../models/Blog');await Blog.collection.insertOne({...base,title:'Legacy',slug:'legacy'});
  const {migrateBlogOrder}=require('./migrate-blog-order');await migrateBlogOrder();const old=await Blog.findOne({slug:'legacy'});assert.equal(old.order,5);await migrateBlogOrder();assert.equal((await Blog.findById(old._id)).order,5);
  console.log('PASS: donor approval/access control, structured address, request district, blog order/validation, idempotent migration');
 } finally {await sandbox.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
