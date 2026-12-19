import { DatabaseSync } from 'node:sqlite';
import { createHash,randomBytes } from 'node:crypto';

const DAY=86400000;
export const WEEK=7*DAY;
export const weekStart=now=>Math.floor((now+3*DAY)/WEEK)*WEEK-3*DAY;
export function racer(req,res){
  let key=req.headers.cookie?.match(/(?:^|; *)sqRacer=([a-f0-9]{64})(?:;|$)/)?.[1];
  if(!key&&res){
    key=randomBytes(32).toString('hex');
    res.setHeader('Set-Cookie','sqRacer='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'+(req.headers['x-forwarded-proto']==='https'?'; Secure':''));
  }
  return key?createHash('sha256').update(key).digest('hex'):null;
}
const tiers=[
  {label:'Finish a race',wins:0,loot:[8,4,1]},
  {label:'Win a race',wins:1,loot:[12,8,3]},
  {label:'Win 3 races',wins:3,loot:[18,10,6]}
];
export function standings(path=':memory:'){
  const db=new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS result (
      race TEXT, racer TEXT, name TEXT, week INTEGER, zone INTEGER, course INTEGER,
      time INTEGER, won INTEGER, PRIMARY KEY(race,racer)
    );
    CREATE INDEX IF NOT EXISTS byRacer ON result(racer,week);
    CREATE TABLE IF NOT EXISTS friends (owner TEXT, rival TEXT, PRIMARY KEY(owner,rival));
    CREATE TABLE IF NOT EXISTS claimed (racer TEXT,week INTEGER,tier INTEGER,PRIMARY KEY(racer,week,tier));
  `);
  const insert=db.prepare('INSERT OR IGNORE INTO result VALUES(?,?,?,?,?,?,?,?)');
  const pair=db.prepare('INSERT OR IGNORE INTO friends VALUES(?,?)');
  const counts=db.prepare('SELECT count(*) AS finishes,coalesce(sum(won),0) AS wins FROM result WHERE racer=? AND week=?');
  const claimed=db.prepare('SELECT tier FROM claimed WHERE racer=? AND week=?');
  const grant=db.prepare('INSERT OR IGNORE INTO claimed VALUES(?,?,?)');
  const compare=db.prepare(`
    SELECT racer, min(time) AS best, sum(won) AS wins, count(*) AS finishes,
      (SELECT name FROM result other WHERE other.racer=r.racer ORDER BY rowid DESC LIMIT 1) AS name
    FROM result r WHERE (racer=? OR racer IN (SELECT rival FROM friends WHERE owner=?))
      AND zone=? AND course=? AND week>=?
    GROUP BY racer ORDER BY wins DESC,best ASC,name ASC`);
  function rewards(key,week){
    const totals=counts.get(key,week);
    const taken=new Set(claimed.all(key,week).map(r=>r.tier));
    return {week,...totals,tiers:tiers.map((t,i)=>({...t,claimed:taken.has(i),earned:totals.finishes>0&&totals.wins>=t.wins}))};
  }
  return {
    close:()=>db.close(),
    record(key,race,player,prize,rivals,now){
      if(!key)return;
      insert.run(race.id,key,player.name,weekStart(now),race.zone,race.index,prize.time,Number(prize.place===1));
      for(const other of rivals)if(other&&other!==key){pair.run(key,other);pair.run(other,key)}
    },
    board(key,zone,course,all,now){
      const week=weekStart(now);
      const rows=compare.all(key,key,zone,course,all?0:week)
        .map(({racer,...stats})=>({...stats,you:racer===key}));
      return {rows,current:rewards(key,week),previous:rewards(key,week-WEEK),reset:week+WEEK};
    },
    claim(key,week,tier,now){
      if(![weekStart(now),weekStart(now)-WEEK].includes(week)||!Number.isInteger(tier))return null;
      const t=rewards(key,week).tiers[tier];
      if(!t?.earned||t.claimed||!grant.run(key,week,tier).changes)return null;
      return t.loot;
    }
  };
}
