(function(root){
"use strict";
var fields=[
  ["Fouls",["fouls","totalfouls","personalfouls","pf"]],
  ["Rebounds",["totalrebounds","rebounds","reb"]],
  ["Assists",["assists","ast"]],
  ["Turnovers",["totalturnovers","turnovers","to"]]
];
function key(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function parse(payload){
  var result={};
  ((payload && payload.boxscore && payload.boxscore.teams)||[]).forEach(function(team){
    if(!team.team || !team.team.id || !Array.isArray(team.statistics))return;
    var values={};
    fields.forEach(function(field){
      var stat=team.statistics.find(function(s){return [s.name,s.abbreviation,s.label,s.displayName].some(function(n){return field[1].includes(key(n))})});
      var value=stat&&(stat.displayValue ?? stat.value);
      if(value!==undefined&&value!==null && /^[0-9]{1,3}$/.test(String(value)))values[field[0]]=String(value);
    });
    result[String(team.team.id)]=values;
  });
  return result;
}
function integer(value){
  return /^[0-9]{1,3}$/.test(String(value ?? "")) ? Number(value) : null;
}
function players(payload){
  var out={};
  ((payload && payload.boxscore && payload.boxscore.players)||[]).forEach(function(entry){
    if(!entry.team||!entry.team.id)return;
    var list=out[String(entry.team.id)]=[], seen=new Set();
    (entry.statistics||[]).forEach(function(group){
      var keys=group.keys||[], names=group.names||[], labels=group.labels||[];
      function position(aliases){
        for(var i=0;i<Math.max(keys.length,names.length,labels.length);i++){
          if([keys[i],names[i],labels[i]].some(function(value){return aliases.includes(key(value))}))return i;
        }
        return -1;
      }
      var pi=position(["points","pts"]), fi=position(["fouls","personalfouls","pf"]);
      (group.athletes||[]).forEach(function(p){
        var a=p.athlete||{}, id=a.id||a.displayName, stats=p.stats||[];
        if(!id || seen.has(id) || p.didNotPlay || !stats.length)return;
        var points=integer(stats[pi]), fouls=integer(stats[fi]);
        if(points===null && fouls===null)return;
        seen.add(id);
        list.push({name:a.shortName||a.displayName||"Player",number:a.jersey||"",points:points,fouls:fouls});
      });
    });
    list.sort(function(a,b){return (b.points??-1)-(a.points??-1) || (b.fouls??-1)-(a.fouls??-1)});
  });
  return out;
}
function create(request, changed){
  var game=null, data=null, pending=false, last=0, controller=null, generation=0;
  return function(id){
    if(id!==game){
      generation++;if(controller)controller.abort();
      game=id;data=null;pending=false;last=0;
    }
    if(!id || !/^\d+$/.test(id))return {data:null,pending:false};
    if(!pending&&(!last||Date.now()-last>=28000)){
      pending=true;last=Date.now();controller=new AbortController();
      var mark=generation, signal=controller.signal;
      Promise.resolve().then(function(){return request(id,signal)}).then(function(payload){
        if(mark!==generation)return;
        data={totals:parse(payload),players:players(payload)};pending=false;changed();
      }).catch(function(){
        if(mark!==generation)return;
        data=null;pending=false;changed();
      });
    }
    return {data:data,pending:pending};
  }
}
var api={fields:fields.map(function(f){return f[0]}),parse:parse,players:players,create:create};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NbaBoxscore=api;
})(typeof window==="object"?window:this);
