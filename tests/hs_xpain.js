/* Per-exercise pain score: opt-in, banded by the exercise's own limits, and
   still reachable once the exercise card has collapsed. */
var fails=0;
function ok(n,c,x){print((c?"  ok   ":"  FAIL ")+n+(c?"":"   <<< "+String(x||"").slice(0,160)));if(!c)fails++}
sbUser={id:"u1"};LANG="es";
var it={n:{es:"Prueba",en:"Pain test"},sets:2,reps:"10",how:"x",m:"cuff",pain:[1,2]},
    leg={n:{es:"Pierna",en:"Leg test"},sets:1,reps:"10",how:"x",m:"legs",pain:[3,4]},
    plain={n:{es:"Normal",en:"Plain"},sets:1,reps:"10",how:"x",m:"chest"};
var ses={title:"T",sub:"",type:"gym",items:[it,leg,plain]};
var orig=getSession;getSession=function(s){return s==="tst"?ses:orig(s)};
function tap(i,v){var b={dataset:{act:"xpain",sid:"tst",i:String(i),v:String(v)},getAttribute:function(k){return k==="data-act"?"xpain":null}};
  document._h.click({target:{closest:function(){return b}}})}
ok("shown when the exercise opts in",/data-act="xpain"/.test(exCard("tst",0,it,0,3)));
ok("not shown otherwise",!/xpain/.test(exCard("tst",2,plain,2,3)));
ok("no built-in session opts in",Object.keys(EX).every(function(k){return (EX[k].items||[]).every(function(x){return !x.pain})}));
ok("shoulder bands",painBand(it,1)===0&&painBand(it,2)===1&&painBand(it,3)===2);
ok("glute bands",painBand(leg,3)===0&&painBand(leg,4)===1&&painBand(leg,5)===2);
tap(0,0);ok("zero is stored as a score",S(painKey("tst",it),null)===0);
tap(0,3);ok("changing it works and shows the stop message",S(painKey("tst",it),null)===3&&/xpm b2/.test(painRow("tst",0,it)));
ok("still visible once collapsed",/xpain/.test(rxDoneRow("tst",0,it)));
W(setsKey("tst"),{0:[1,1],1:[1],2:[1]});
var row=buildLog("tst");
ok("saved with the session",row.entries[0].pain===3,JSON.stringify(row.entries));
ok("missing score is omitted, not zero",!("pain" in row.entries[1])&&!("pain" in row.entries[2]));
tap(0,3);ok("tapping again clears it",S(painKey("tst",it),null)===null);
print(fails?"==> "+fails+" FALLOS":"==> TODO OK");
