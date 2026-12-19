import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {standings,weekStart,WEEK} from '../server/standings.js';

test('rival-only rankings, separate courses, rolling weeks and one claim per milestone survive restart',()=>{
  const folder=mkdtempSync(join(tmpdir(),'sq-scores-')),path=join(folder,'board.db');
  let scores=standings(path);
  const sun=Date.parse('2026-12-20T23:59:59Z'),week=weekStart(sun);
  assert.equal(week,Date.parse('2026-12-14T00:00:00Z'));
  function add(key,id,time,place,index=0,zone=-1,rivals=['a','b']){
    scores.record(key,{id,index,zone},{name:'Racer'},{time,place},rivals,sun);
  }
  try{
    add('a','one',8400,1);add('a','one',8400,1);
    add('b','one',9500,2);add('a','two',5600,1);
    add('a','three',3900,1,1,3);
    add('unknown','other',2400,1,0,-1,[]);
    const board=scores.board('b',-1,0,false,sun);
    assert.deepEqual(board.rows.map(r=>[r.you,r.best,r.wins]),[[false,5600,2],[true,9500,0]]);
    assert.equal(scores.claim('b',week,1,sun),null);
    assert.deepEqual(scores.claim('a',week,2,sun),[18,10,6]);
    scores.close();scores=standings(path);
    assert.equal(scores.claim('a',week,2,sun),null);
    assert.equal(scores.board('a',-1,0,false,sun+1000).rows.length,0);
    assert.equal(scores.board('a',-1,0,true,sun+1000).rows.length,2);
    assert.deepEqual(scores.claim('a',week,0,sun+1000),[8,4,1]);
    assert.equal(scores.claim('a',week,1,sun+1000+WEEK),null);
  }finally{scores.close();rmSync(folder,{recursive:true});}
});
