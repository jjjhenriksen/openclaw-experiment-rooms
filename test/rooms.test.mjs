import test from 'node:test';
import assert from 'node:assert/strict';
import {rooms, roomKind} from '../dist/rooms.js';
const id='00000000-0000-4000-8000-000000000001';
const root={key:'agent:main:base',sessionId:'base-1',agentId:'main'};
const branch={key:'agent:main:room',sessionId:'room-1',label:'experiment-room-'+id,forkSource:{sessionKey:root.key,sessionId:root.sessionId}};
const cp={key:'agent:main:cp',sessionId:'cp-1',label:'experiment-checkpoint-'+id,forkSource:branch.forkSource};
function fixture(...rows) {
  const calls=[];
  const api=rooms(async (method,p)=>{
    calls.push([method,p]);
    return method==='sessions.describe' ? {session:rows.find(r=>r.key===p.key)} : {key:branch.key};
  });
  return {api,calls};
}
test('uses an idle, draft-visibility native fork through the last completed reply',async()=>{
  const {api,calls}=fixture(root);
  await api.create(root,' Named fork ','checkpoint',id);
  const [method,params]=calls.at(-1);
  assert.equal(method,'sessions.create');
  assert.equal(params.label,'experiment-checkpoint-'+id);
  assert.equal(params.displayName,'Named fork');
  assert.equal(params.parentSessionKey,root.key);
  assert.equal(params.visibility,'draft');
  assert.equal(params.forkFrom,'last-completed');
  assert.equal(params.message,undefined);
});
test('checkpoint branch sends only reviewed text to the original parent',async()=>{
  const derived={...branch,forkSource:{sessionKey:cp.key,sessionId:cp.sessionId}};
  const {api,calls}=fixture(root,cp,derived);
  await api.promote(derived,root,'  tested finding  ',id);
  assert.deepEqual(calls.at(-1),['chat.send',{
    sessionKey:root.key,expectedSessionId:root.sessionId,idempotencyKey:id,queueMode:'followup',
    message:'Reviewed finding from experiment room '+branch.key+':\n\ntested finding'
  }]);
});
test('refuses reset and archived parents without sending',async()=>{
  for (const changed of [{...root,sessionId:'new'},{...root,archived:true}]) {
    const {api,calls}=fixture(changed,branch);
    await assert.rejects(api.promote(branch,root,'finding',id),/replaced or archived/);
    assert.ok(!calls.some(([m])=>m==='chat.send'));
  }
});
test('archive is reversible and never sends or deletes',async()=>{
  const {api,calls}=fixture(branch);
  assert.equal(roomKind(root),undefined);
  await assert.rejects(api.archive(root),/Not an Experiment/);
  await api.archive(branch);
  assert.deepEqual(calls,[['sessions.patch',{key:branch.key,archived:true,expectedSessionId:branch.sessionId}]]);
});
