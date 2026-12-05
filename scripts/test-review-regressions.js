const assert=require('node:assert/strict');
const {startSandbox}=require('./test-sandbox');
(async()=>{const s=await startSandbox();let failures=0;try{
const Review=require('../models/Review');const Doctor=require('../models/Doctor');await Review.init();
const req=async(path,method='GET',body)=>{const r=await fetch(s.base+path,{method,headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};};
const check=async(name,fn)=>{try{await fn();console.log('PASS '+name)}catch(e){failures++;console.log('FAIL '+name+': '+e.message)}};
const path='/reviews/doctor/'+s.doctor.id;
await check('Legacy index reproduces guest collision; migration resolves it without deleting data',async()=>{
  await Review.collection.dropIndex('unique_registered_patient_review');
  await Review.collection.createIndex({user:1,targetType:1,target:1},{unique:true,sparse:true});
  const seed={targetType:'Doctor',target:s.doctor._id,user:null,patientName:'Migration guest',rating:4,comment:'Migration keeps existing patient reviews.'};
  await Review.create(seed);
  await assert.rejects(Review.create({...seed,patientName:'Second migration guest'}),e=>e.code===11000);
  const {migrateReviewIndex}=require('./migrate-review-index');await migrateReviewIndex();await migrateReviewIndex();
  await Review.create({...seed,patientName:'Second migration guest'});assert.equal(await Review.countDocuments({target:s.doctor._id}),2);
  const user=new (require('mongoose').Types.ObjectId)();await Review.create({...seed,user});await assert.rejects(Review.create({...seed,user}),e=>e.code===11000);
  await Review.deleteMany({target:s.doctor._id});
});
await check('Multiple guests can submit independent pending reviews',async()=>{for(const patientName of ['First guest','Second guest']){const r=await req(path,'POST',{patientName,rating:4,comment:'A detailed and helpful consultation.'});assert.equal(r.status,201)}});
await Review.deleteMany({target:s.doctor._id});
await Review.create([{targetType:'Doctor',target:s.doctor._id,user:new (require('mongoose').Types.ObjectId)(),patientName:'Approved A',rating:5,comment:'Good consultation with explanations.',status:'approved'},{targetType:'Doctor',target:s.doctor._id,user:new (require('mongoose').Types.ObjectId)(),patientName:'Approved B',rating:3,comment:'Helpful consultation and follow up.',status:'approved'}]);
await check('Rating filter preserves overall review count and average',async()=>{const r=await req(path+'?rating=5');assert.equal(r.body.pagination.totalItems,1);assert.equal(r.body.summary.reviewCount,2);assert.equal(r.body.summary.averageRating,4)});
await check('Non-text review comment returns validation error',async()=>{assert.equal((await req(path,'POST',{patientName:'Guest',rating:5,comment:{text:'not a string'}})).status,400)});
await check('Whitespace-only reviewer name returns validation error',async()=>{assert.equal((await req(path,'POST',{patientName:'  ',rating:5,comment:'A detailed and helpful consultation.'})).status,400)});
await Doctor.updateOne({_id:s.doctor.id},{$set:{'professional.status':'Inactive'}});
await check('Hidden doctor reviews are not publicly exposed',async()=>{assert.equal((await req(path)).status,404)});
await check('Hidden doctor cannot receive public reviews',async()=>{assert.equal((await req(path,'POST',{patientName:'Guest',rating:5,comment:'A detailed and helpful consultation.'})).status,404)});
}finally{await s.close()}if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
