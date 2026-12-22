// The datum for each view stays in rooms.json, including the original on-disk camera.
 // Only the interactive intermediate positions which can contain a door leaf use a different optical centre.
const eyePaths=Object.freeze({
  2:['mainSwing','主卫门',8.745,5.21,.39,.75],
  5:['guestLeaf','次卧门',4.644,4.192,.40,.69],
  11:['entryLeaf','入户门',1.075,9.245,.45,.72],
  24:['entryLeaf','入户门',1.17,9.22,.58,.84],
  23:['bathLeaf','公卫门',4.63,6.58,.445,.72],
  40:['mainSwing','主卫门',8.97,4.99,.20,.52]
});
function stationPose(s,id=s.room){
 const datum=camPose(id),path=eyePaths[id];
 if(!path)return datum;
 const [key,label,x,z,rise,fall]=path;
 if(key==='mainSwing'&&s.slide)return datum;
 const f=s[key],smooth=a=>a*a*(3-2*a);
 const k=!f||f===1?0:f<rise?smooth(f/rise):f>fall?smooth((1-f)/(1-fall)):1;
 if(!k)return datum;
 return {...datum,x:datum.x+(x-datum.x)*k,z:datum.z+(z-datum.z)*k,away:label,
         offMM:Math.round(Math.hypot(x-datum.x,z-datum.z)*1000*k)}
}
