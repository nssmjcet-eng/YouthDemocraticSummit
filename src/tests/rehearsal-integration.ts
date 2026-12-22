import {appointJudge,judgingRoster} from '../services/judges';
import {uploadImageToGridFS} from '../services/gridfs';
import {readDeclaredRoll,readParliamentArchive,postParliamentaryActivity,saveHouseProfile,getHouseProfiles} from '../services/sansad-parliament';
import assert from 'node:assert/strict';

import { randomUUID } from 'node:crypto';

import { syncParticipantsFromAcceptedTeams } from '../services/sansad-db';

import { getMongoDb } from '../services/mongo-client';

import { getPublicAnnouncement, quickToggleRegistration, enforceRegistrationOpen } from '../services/announcement';

import { setTestTokenVerifier } from '../services/firebase-admin';

import { generateSingleParticipantCredential, recordParticipantLogin, requireParticipantByToken, getAdminContextByToken } from '../services/sansad-auth';

import { setParticipantPortalStatus, setHouseAccessConfiguration, setSansadPublicVisibility, getPublicSansadLiveState, setRecognisedSpeaker } from '../services/sansad-parliament';

import { createVotingMotion, transitionMotionToReadyOrApproved, openElectronicDivision, submitElectronicVote, closeElectronicDivision, verifyAndDeclareDivision, saveAwardShortlist, upsertEvaluationScore } from '../services/sansad-divisions';

import { getPresidingConsoleState, getAdminCommandCentreState, getParticipantDashboardState } from '../services/sansad-dashboards';
import { groupSponsors } from '../config/sponsors';
import { getSponsors, moveSponsor, upsertSponsor, deleteSponsor, getApplications, getStats, setResultsStatus } from '../services/admin';
import { fetchPublicData, fetchPublication } from '../services/public';

import { mock } from 'node:test';
import { ownerIdentity } from '../services/owner.server';

import { participantIdToInternalEmail } from '../types/sansad';



assert.equal(process.env['NODE_ENV'],'test');

assert.match(process.env['MONGODB_DB_NAME'] || '',/^yds_integration_\d+$/);

assert.equal(process.env['FIREBASE_AUTH_EMULATOR_HOST'],'127.0.0.1:9099');

assert.equal(process.env['YDS_REHEARSAL'],'true');

assert.match(process.env['MONGODB_URI'] || '', /^mongodb:\/\/127\.0\.0\.1:\d+\/yds_integration_\d+$/);
const db = await getMongoDb();

const owner = 'owner@example.invalid';
const ownerCheck = mock.method(ownerIdentity, 'matches', (email: unknown) => email === owner);

const staff = 'observer@example.invalid';

const old = 'nssmjcet@mjcollege.ac.in';

const setAdminVerifier = () => setTestTokenVerifier(async email => ({

  uid:'test-'+email, email, emailVerified:true, provider:'google.com'

}));

try {

  setAdminVerifier();

  await db.collection('adminUsers').insertMany([

    {email:old,role:'SUPER_ADMIN',status:'ACTIVE'},

    {email:staff,role:'ADMIN',status:'ACTIVE',permissions:['AWARD_SHORTLISTING']}

  ]);

  assert.equal((await getAdminContextByToken(owner)).isSuperAdmin,true);

  await assert.rejects(getAdminContextByToken(old),/UNAUTHORIZED/);

  console.log('A01 PASS — sole owner and obsolete role rejection (test Google identities)');

  await assert.rejects(quickToggleRegistration(staff,false),/FORBIDDEN/);

  await quickToggleRegistration(owner,false);

  assert.equal((await getPublicAnnouncement()).eventStatus,'REGISTRATION_CLOSED');

  await assert.rejects(enforceRegistrationOpen(),/REGISTRATION_CLOSED/);

  await quickToggleRegistration(owner,true);

  await enforceRegistrationOpen();

  console.log('R02 PASS — registration toggle, registration gate and public settings agree');

  // The same API drives the homepage, sponsor page, and dossier.
  await assert.rejects(getSponsors(staff), /FORBIDDEN/);
  const sample = {name:"Rehearsal partner", category:"Gold Sponsor", displayOrder:1};
  await assert.rejects(upsertSponsor(staff,sample),/FORBIDDEN/);
  await assert.rejects(upsertSponsor(owner,{...sample,websiteUrl:"javascript:invalid"}));
  await db.collection("adminUsers").updateOne({email:staff},{$addToSet:{permissions:"SPONSOR_MANAGEMENT"}});
  const original = await getSponsors(staff);
  const logo = await uploadImageToGridFS(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWt0AAAAASUVORK5CYII=","base64"),"sponsor.png","image/png","logo");
  const a = await upsertSponsor(staff,{...sample,logoId:logo.id,websiteUrl:"https://example.com"});
  const b = await upsertSponsor(staff,{...sample,name:"Second partner"});
  await assert.rejects(upsertSponsor(staff,{...sample,name:" REHEARSAL   PARTNER "}),/already exists/);
  const read = async () => groupSponsors((await fetchPublicData()).sponsors).flatMap(g=>g.members);
  assert.equal((await read()).length,2);
  await moveSponsor(staff,{id:b.id,direction:"up"});
  assert.deepEqual((await read()).map(s=>s.id),[b.id,a.id]);
  await upsertSponsor(staff,{...sample,id:a.id,name:"Edited partner",category:"Platinum Sponsor"});
  const revised = (await read())[0]!;
  assert.equal(revised.name,"Edited partner");
  assert.equal(revised.logoId,logo.id);
  assert.equal(revised.websiteUrl,"https://example.com/");
  await upsertSponsor(staff,{...sample,id:a.id,isActive:false});
  assert.deepEqual((await read()).map(s=>s.id),[b.id]);
  await deleteSponsor(staff,b.id);
  await deleteSponsor(staff,a.id);
  assert.deepEqual(await getSponsors(staff),original);
  await db.collection<{email:string;permissions:string[]}>("adminUsers").updateOne({email:staff},{$pull:{permissions:"SPONSOR_MANAGEMENT"}});
  await assert.rejects(deleteSponsor(staff,b.id),/FORBIDDEN/);
  console.log("SP01 PASS - sponsor permission, upload, duplicate prevention, tier, order, visibility and deletion");

  const id='YDS-LS-075';

  await db.collection('participants').insertOne({participantId:id,house:'LOK_SABHA',seatNumber:75,fullName:'Rehearsal member',accountStatus:'ACTIVE',bloc:'NDA'});

  await assert.rejects(generateSingleParticipantCredential(staff,id),/FORBIDDEN/);

  const credential=await generateSingleParticipantCredential(owner,id);

  await setParticipantPortalStatus(owner,true);

  await setHouseAccessConfiguration(owner,{houseAccessMode:'DAY_02_LOK_SABHA',jointSittingAuthorized:false});

  await assert.rejects(setSansadPublicVisibility(staff,'LIVE'),/FORBIDDEN/);

  const motion=await createVotingMotion(owner,{title:'Rehearsal motion',question:'Adopt the motion?',house:'LOK_SABHA',motionType:'ORDINARY_BILL', durationSec:180});

  await transitionMotionToReadyOrApproved(owner,motion.id,'READY_FOR_APPROVAL');

  await openElectronicDivision(owner,motion.id);

  setTestTokenVerifier(null);

  const signin=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-rehearsal-key',{

    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:participantIdToInternalEmail(id),password:credential.temporaryPassword,returnSecureToken:true})

  });

  assert.equal(signin.status,200);

  const token=(await signin.json()).idToken;

  assert.equal((await recordParticipantLogin(token)).participantId,id);
  await db.collection('participants').updateOne({participantId:id},{$unset:{lastActiveAt:''}});
  const dashboard = await getParticipantDashboardState(token);
  assert.equal(dashboard.participant.participantId, id);
  assert.ok(dashboard.openDivision);
  const present = await db.collection('participants').findOne({participantId:id});
  assert.ok(present?.['lastActiveAt']);

  await assert.rejects(requireParticipantByToken(token,{targetHouse:'RAJYA_SABHA'}),/FORBIDDEN/);

  console.log('MP01 PASS — emulator-issued MP credential, password sign-in, monitored login and House restriction');

  await submitElectronicVote(token,{motionId:motion.id,choice:'AYE',idempotencyKey:randomUUID()});

  assert.equal(await db.collection('acceptedVotes').countDocuments({motionId:motion.id}),1);

  setAdminVerifier();

  const closed=await closeElectronicDivision(owner,motion.id);

  assert.equal(closed.tally.aye,1);

  await assert.rejects(verifyAndDeclareDivision(staff,motion.id,'DECLARE'),/FORBIDDEN/);

  await verifyAndDeclareDivision(owner,motion.id,'DECLARE');

  console.log('V01 PASS — real MongoDB vote, tally and owner-only official declaration');

  const list={category:'Rehearsal award',nominees:[{participantId:id,fullName:'Rehearsal member',rank:1}]};

  await assert.rejects(saveAwardShortlist(staff,{...list,status:'SHORTLISTED'}));
  await saveAwardShortlist(owner,{...list,status:'SHORTLISTED'});

  assert.equal((await fetchPublicData(true)).awards.length,0);

  await assert.rejects(saveAwardShortlist(staff,{...list,status:'PUBLISHED'}),/FORBIDDEN/);

  await assert.rejects(saveAwardShortlist(owner,{...list,status:'PUBLISHED'}), /approve/i);

  const judge='judge@example.invalid';
  const ballot={participantId:id,oratory:20,research:20,diplomacy:18,parliamentaryConduct:22};
  await assert.rejects(appointJudge(staff,judge,true));
  await assert.rejects(upsertEvaluationScore(owner,ballot));
  await appointJudge(owner,judge,true);
  await assert.rejects(upsertEvaluationScore(judge,{...ballot,oratory:26}));
  assert.equal((await upsertEvaluationScore(judge,ballot)).totalScore,80);
  assert.equal((await judgingRoster(judge)).find(p=>p.id===id)?.scores?.['oratory'],20);
  await appointJudge(owner,judge,false);
  await assert.rejects(upsertEvaluationScore(judge,ballot));

  await saveAwardShortlist(owner,{...list,status:'APPROVED'});

  await saveAwardShortlist(owner,{...list,status:'PUBLISHED'});

  assert.equal((await fetchPublicData(true)).awards.length,1);

  assert.equal((await getPublicSansadLiveState()).published,false);

  const filter={kind:'Division',house:'',day:'',search:'',page:0};
  assert.equal((await readParliamentArchive(filter,owner)).rows.length,0);
  await setSansadPublicVisibility(owner,'LIVE');

  await setRecognisedSpeaker(owner,{house:'LOK_SABHA',participantId:id,topic:'Rehearsal reading',durationSec:90});

  const live=await getPublicSansadLiveState();

  assert.equal(live.published,true);

  assert.equal(live.session?.currentSpeaker?.participantId,id);

  await assert.rejects(readParliamentArchive(filter,'visitor@example.invalid'));
  assert.equal((await readDeclaredRoll({...filter,kind:'Legislation'} as typeof filter)).rows.every(r=>r.kind==='Division'),true);
  await assert.rejects(getPresidingConsoleState(staff), /presiding|forbidden/i);
  await assert.rejects(getPresidingConsoleState('visitor@example.invalid'),/unauthorized/i);
  const declared=await readParliamentArchive(filter,owner);
  assert.equal(declared.rows.length,1);
  assert.equal(declared.rows[0]?.tally.aye,1);
  assert.equal((await readParliamentArchive({...filter,house:'RAJYA_SABHA'},owner)).rows.length,0);
  assert.equal((await readParliamentArchive({...filter,day:'2001-01-01'},owner)).rows.length,0);
  await postParliamentaryActivity(owner,{house:'LOK_SABHA',type:'LEGISLATIVE_STAGE',title:'First Reading',summary:'The House introduced the rehearsal bill.'});
  assert.equal((await readParliamentArchive({...filter,kind:'Legislation',search:'introduced'},owner)).rows.length,1);
  assert.equal((await readParliamentArchive({...filter,kind:'Legislation',search:'unrelated'},owner)).rows.length,0);
  assert.ok(live.allSeats?.every(s=>!('email' in s) && !('password' in s)));
  console.log('DP01 PASS - protected archive, official division, House/date filters and legislative entry');
  console.log('L01 PASS — public live state follows recognised speaker after activation');

  console.log('AW01 PASS — shortlist private, staff publication denied, owner publication returned publicly');

  const finalist = (applicationId: string) => ({

    applicationId, status: 'ACCEPTED', teamLeader: {fullName: applicationId + ' leader'},

    members: Array.from({length:4}, (_, index) => ({fullName: applicationId + ' member ' + index})),

  });

  await db.collection('applications').insertOne(finalist('QA-02'));

  await syncParticipantsFromAcceptedTeams(db);

  const seatsForTeam = () => db.collection('participants').find({applicationId:'QA-02'})

    .sort({fullName:1}).project({_id:0,participantId:1,fullName:1}).toArray();

  const before = await seatsForTeam();

  assert.equal(before.length,5);

  await db.collection('applications').insertOne(finalist('QA-01'));

  await syncParticipantsFromAcceptedTeams(db);

  assert.deepEqual(await seatsForTeam(), before);

  const stats = await getStats(owner);
  assert.equal(stats.accepted, 2);
  const page = await getApplications(owner, { page:1, pageSize:20, statusFilter:'ACCEPTED' });
  assert.ok(!Array.isArray(page) && page.totalCount === 2 && page.applications.length === 2);
  await assert.rejects(getApplications(staff), /REGISTRATION_MONITORING/);
  console.log('A02 PASS - overview totals and filtered Applications read the same two finalists; unassigned staff denied');
  console.log('MP02 PASS - later finalist added without changing five issued seat identities');

  const command = await getAdminCommandCentreState(owner);
  const { serialize } = await import('seroval');
  assert.ok(serialize(command).length > 0);
  assert.equal(command.settings.publicVisibility, 'LIVE');
  assert.equal(command.actor.isSuperAdmin, true);
  const portrait = await uploadImageToGridFS(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWt0AAAAASUVORK5CYII=','base64'),'qa.png','image/png','portrait');
  await assert.rejects(saveHouseProfile(staff,{id:'LOK_SABHA',name:'QA chair'}),/FORBIDDEN/);
  await db.collection('adminUsers').updateOne({email:staff},{$addToSet:{permissions:'LIVE_SPEAKER_UPDATE'}});
  await saveHouseProfile(staff,{id:'LOK_SABHA',name:'Rehearsal chair',photoId:portrait.id});
  await saveHouseProfile(owner,{id,photoId:portrait.id});
  const publishedProfiles = await getPublicSansadLiveState();
  assert.equal(publishedProfiles.published,true);
  assert.equal(publishedProfiles.session?.presidingOfficerName,'Rehearsal chair');
  assert.equal(publishedProfiles.session?.presidingOfficerPhotoId,portrait.id);
  assert.equal(publishedProfiles.session?.currentSpeaker?.photoId,portrait.id);
  assert.ok((await getHouseProfiles(staff)).some(profile => profile.id === id && profile.photoId === portrait.id));
  console.log('PROFILE01 PASS - chair and current MP portraits, delegated permission and public readback');
  console.log('LIVE02 PASS - command centre settings, participants and motions serialize for the browser');
  await db.collection('applications').insertOne({...finalist('QA-WAIT'), status:'WAITLISTED'});
  await setResultsStatus(owner,true,'shortlist');
  const shortlist = await fetchPublication();
  assert.equal(shortlist.resultsReleased,true);
  assert.equal(shortlist.resultStage,'shortlist');
  assert.equal(shortlist.results.length,3);
  assert.equal(shortlist.results.filter(team => team.selection === 'waitlisted').length,1);
  await setResultsStatus(owner,true,'final');
  const final = await fetchPublication();
  assert.equal(final.resultStage,'final');
  assert.equal(final.results.length,2);
  await setResultsStatus(owner,false);
  assert.equal((await fetchPublication()).resultsReleased,false);
  console.log('PUB01 PASS - homepage and results feed follows shortlist, waitlist, finalists and withdrawal');
  if (process.env['YDS_TEST_LOAD'] === 'true') {

    const people = Array.from({length:125},(_,i)=>{

      const house = i<75 ? 'LOK_SABHA' : 'RAJYA_SABHA';

      const seat = i<75 ? i+1 : i-74;

      const pid='YDS-'+(i<75?'LS-':'RS-')+String(seat).padStart(3,'0');

      return {participantId:pid,internalEmail:participantIdToInternalEmail(pid),house,seatNumber:seat,fullName:'QA '+pid, firebaseUid:'load-'+pid,accountStatus:'ACTIVE',credentialStatus:'GENERATED'};

    });

    await db.collection('participants').bulkWrite(people.map(person=>({updateOne:{filter:{participantId:person.participantId},update:{$set:person},upsert:true}})));

    setTestTokenVerifier(async identity => identity===owner

      ? {uid:'test-'+owner,email:owner,emailVerified:true,provider:'google.com'}

      : {uid:'load-'+identity,email:participantIdToInternalEmail(identity),emailVerified:true,provider:'password'});

    for(const house of ['LOK_SABHA','RAJYA_SABHA','JOINT_SITTING'] as const){

      await setHouseAccessConfiguration(owner,{houseAccessMode:house==='LOK_SABHA'?'DAY_02_LOK_SABHA':house==='RAJYA_SABHA'?'DAY_03_RAJYA_SABHA':'JOINT_SITTING',jointSittingAuthorized:house==='JOINT_SITTING'});

      const division=await createVotingMotion(owner,{title:'Load test '+house,question:'Adopt?',house,motionType:'ORDINARY_BILL',durationSec:900});

      await transitionMotionToReadyOrApproved(owner,division.id,'READY_FOR_APPROVAL');

      await openElectronicDivision(owner,division.id);

      const voters=people.filter(p=>house==='JOINT_SITTING'||p.house===house);

      const start=performance.now();

      const outcomes=await Promise.allSettled(voters.map(async p=>{

        const sent=performance.now();

        await submitElectronicVote(p.participantId,{motionId:division.id,choice:'AYE',idempotencyKey:randomUUID()});

        return Math.round(performance.now()-sent);

      }));

      const latencies=outcomes.flatMap(r=>r.status==='fulfilled'?[r.value]:[]).sort((a,b)=>a-b);

      const accepted=await db.collection('acceptedVotes').countDocuments({motionId:division.id});

      console.log(JSON.stringify({house,requests:voters.length,accepted,failed:outcomes.length-latencies.length,elapsedMs:Math.round(performance.now()-start),p95Ms:latencies[Math.floor(latencies.length*.95)]}));

      assert.equal(accepted,voters.length);

      assert.equal(latencies.length,voters.length);

      await closeElectronicDivision(owner,division.id);

    }

  }

  setAdminVerifier();
  const { rehearseIntake } = await import('./intake-rehearsal');
  await rehearseIntake(db, owner, staff);

} finally {

  ownerCheck.mock.restore();
  setTestTokenVerifier(null);

  await db.client.close();

}
