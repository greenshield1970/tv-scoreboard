(function(root){
"use strict";
function makeVenueLoader(request, update) {
  var active=null, token=0, model=null, controller=null;
  var allowed=["mke","la","manual","monster","stepped","edgeless","ribbon","left-score","columns","endzone","ring","halo","oval","vertical","pentagon","skyline","sideboard","wide","crown-header","mountain","truss","trio","curved","four-face","underbelly","flame","kinetic","double-ribbon"];
  return {
    select:function(id) {
      id=typeof id==="string" && /^[a-z0-9-]+$/.test(id) ? id : null;
      if (active===id) return model;
      active=id; model=null; var seq=++token;
      if(controller) controller.abort();
      controller=null;
      if(!id)return null;
      controller=typeof AbortController==="function"?new AbortController():null;
      var signal=controller?controller.signal:undefined;
      Promise.resolve().then(function(){return request("venues/"+id+".json",signal)}).then(function(p){
        if(seq!==token || !p || p.id!==id || typeof p.name!=="string" || !allowed.includes(p.style) ||
          !Array.isArray(p.aliases) || !p.aliases.every(function(a){return typeof a==="string"}) ||
          !/^#[a-fA-F0-9]{6}$/.test(p.background)||!/^#[a-fA-F0-9]{6}$/.test(p.accent))return;
        model=p;update();
      }).catch(function(){});
      return null;
    }
  };
}
if(typeof module==="object"&&module.exports)module.exports=makeVenueLoader;
else root.makeVenueLoader=makeVenueLoader;
})(typeof window==="object"?window:this);
