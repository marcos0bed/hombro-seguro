var fails=0;
function ok(n,c,x){print((c?"  ok   ":"  FAIL ")+n+(c?"":"   <<< "+String(x||"").slice(0,130)));if(!c)fails++}
function chain(){var o={};["from","select","insert","upsert","update","delete","eq","gte","lte","order","limit","maybeSingle","single","in","neq"].forEach(function(m){o[m]=function(){return o}});o.then=function(r){try{r&&r({data:[],error:null})}catch(e){}return o};o.catch=function(){return o};return o}
sb={from:function(){return chain()},auth:{signOut:function(){}}}; sbUser={id:"u1"};
LOGS.data=[]; METRICS.data=[];
var LS={}; W=function(k,v){LS[k]=v}; S=function(k,d){return LS[k]===undefined?d:LS[k]};
function dias(n){var d=new Date();d.setDate(d.getDate()-n);return iso(d)+"T09:00:00"}
/* La carrera siempre a 30 días vista: con una fecha fija, en cuanto pasaba
   el test de "días que faltan" se ponía rojo solo. */
var RACE_DATE=(function(){var d=new Date();d.setDate(d.getDate()+30);return iso(d)})();
function run(n,km,min,hr,t){return {activity_id:n,start_time:dias(n),type:"running",distance_km:km,duration_min:min,hr_avg:hr,temp_c:t,apparent_c:t}}

print("\n== Sin carrera configurada la pestaña no existe ==");
W("race",null); GACT.data=[];
ok("no está en las pestañas",visibleTabs().indexOf("carrera")<0,visibleTabs().join(","));
W("race",{name:"Ponle Freno",date:RACE_DATE,km:10,goal_min:60,hr_max:195});
ok("con carrera sí aparece",visibleTabs().indexOf("carrera")>-1,visibleTabs().join(","));

print("\n== Conversión de ritmos ==");
ok("8:11 se escribe bien",fmtPace(8+11/60)==="8:11",fmtPace(8+11/60));
ok("una hora clavada",fmtMin(60)==="1:00:00",fmtMin(60));
ok("57:30",fmtMin(57.5)==="0:57:30",fmtMin(57.5));
ok("Riegel: 5 km en 28 -> 10 km",Math.abs(riegel(5,28,10)-58.3)<0.5,String(riegel(5,28,10)));

print("\n== Corrección por temperatura ==");
var frio=run(1,5,41,150,12), calor=run(2,5,41,150,30);
ok("a 12° no corrige (por debajo de la referencia)",Math.abs(paceCorr(frio)-8.2)<0.01,String(paceCorr(frio)));
ok("a 30° corrige a mejor",paceCorr(calor)<paceMin(calor),String(paceCorr(calor)));
ok("y son 22 s/km menos",Math.abs((paceMin(calor)-paceCorr(calor))*60-22.5)<0.6,String((paceMin(calor)-paceCorr(calor))*60));

print("\n== Cabecera de la carrera ==");
GACT.data=[run(5,5,28,180,15),run(12,6,36,175,18)];
var h=raceHeadCard();
ok("dice el nombre",/Ponle Freno/.test(h),"");
ok("cuenta los días que faltan",/días|days/.test(h),"");
ok("muestra el objetivo 1:00:00",/1:00:00/.test(h),"");
ok("y proyecta un tiempo",/Previsto|Projected/.test(h)&&/0:5\d:\d\d|1:0\d:\d\d/.test(h),h.slice(h.indexOf("Previsto"),h.indexOf("Previsto")+120));
GACT.data=[run(5,1.5,12,150,15)];
ok("sin carrera de 3 km no se inventa proyección",/esfuerzo fuerte|hard effort/.test(raceHeadCard()),"");
/* El caso de Sofi: 3,07 km a 8:02 con pulso 149 es un rodaje suave. Riegel lo
   trataba como si hubiera ido a tope y le escupía 1:27:46 en rojo. */
GACT.data=[{activity_id:77,start_time:TODAY+"T08:33:00",type:"running",distance_km:3.07,duration_min:25.1,hr_avg:149}];
var hSuave=raceHeadCard();
ok("un rodaje suave no da proyección",/esfuerzo fuerte|hard effort/.test(hSuave),"");
ok("y no enseña ningún tiempo previsto",!/1:2\d:\d\d/.test(hSuave),hSuave.slice(hSuave.indexOf("Previsto"),hSuave.indexOf("Previsto")+90));
ok("duro() rechaza pulso 149",!duro({hr_avg:149}),"");
ok("y acepta pulso 180",duro({hr_avg:180}),"");
ok("sin pulso no se puede saber, así que no",!duro({hr_avg:null}),"");

print("\n== Eficiencia aeróbica ==");
GACT.data=[run(2,5,41,150,15)];
ok("con 1 sola carrera avisa en vez de dibujar",/al menos 3|At least 3/.test(efficiencyCard()),"");
GACT.data=[run(60,5,43,150,15),run(59,5,43,150,15),run(58,5,43,150,15),
           run(4,5,40,150,15),run(3,5,40,150,15),run(2,5,40,150,15)];
var e=efficiencyCard();
ok("con historia dibuja un área",/Eficiencia|Aerobic/.test(e)&&/<svg/.test(e)&&/linearGradient/.test(e),"");
ok("con curva suave, no en sierra",/C[\d.]+ [\d.]+,/.test(e),"");
ok("y destaca el último valor",/font-weight="700"/.test(e),"");
ok("detecta la mejora",/ganado|gained/.test(e),e.slice(e.indexOf("macwarn"),e.indexOf("macwarn")+140));
ok("solo cuenta rodajes suaves",runsOf().filter(function(a){return a.hr_avg<=195*0.82}).length===6,"");
GACT.data=[run(60,5,40,185,15),run(59,5,40,185,15),run(58,5,40,185,15)];
ok("carreras duras no entran en la eficiencia",/al menos 3|At least 3/.test(efficiencyCard()),"");

print("\n== Volumen semanal ==");
GACT.data=[run(20,10,80,150,15),run(13,5,40,150,15),run(6,8,64,150,15),run(2,9,72,150,15)];
var v=volumeCard();
ok("se pinta",/Kilómetros|Weekly volume/.test(v),"");
ok("con barras redondeadas",/<rect[^>]*rx="/.test(v),"");
ok("suma el total",/32 km/.test(v),v.slice(v.indexOf("snum"),v.indexOf("snum")+60));
GACT.data=[run(13,4,32,150,15),run(6,4.9,39,150,15)];
ok("no avisa por un +23 % sobre 4 km (sería ruido)",!/riesgo de lesión|injury risk/.test(volumeCard()),"");
GACT.data=[run(13,20,160,150,15),run(6,26,208,150,15)];
ok("pero sí por un +30 % sobre 20 km",/riesgo de lesión|injury risk/.test(volumeCard()),"");

print("\n== Distribución de intensidad ==");
GACT.data=[run(20,5,40,150,15),run(19,5,40,152,15),run(18,5,30,180,15),
           run(13,5,40,150,15),run(12,5,25,185,15),run(11,5,40,151,15)];
var i2=intensityCard();
ok("se pinta",/repartes el esfuerzo|split effort/.test(i2),"");
ok("es un anillo, no barras",/<circle/.test(i2)&&/stroke-dasharray/.test(i2),"");
ok("con los tres colores",/#46C08A/.test(i2)&&/#E8963E/.test(i2)&&/#E5484D/.test(i2),"");
ok("y el porcentaje suave en el centro",/text-anchor="middle"[^>]*font-weight="700"[^>]*>\d+%<\/text>/.test(i2),"");
ok("que se encoge si son tres cifras",(function(){var m=/font-size="([\d.]+)"[^>]*font-weight="700"/.exec(i2);return m&&+m[1]<=23})(),"");
ok("con la marca del objetivo al 80 %",/objetivo 80|80 % target/.test(i2),"");
GACT.data=[run(20,5,30,178,15),run(19,5,30,180,15),run(18,5,30,179,15)];
ok("todo en zona gris -> lo avisa",/zona gris|grey zone/.test(intensityCard()),"");
GACT.data=[run(20,5,40,150,15),run(19,5,40,148,15),run(18,5,40,152,15)];
ok("todo suave -> avisa de que falta velocidad",/sin un día rápido|without one fast day/.test(intensityCard()),"");

print("\n== Adherencia ==");
/* fijamos un miércoles para que la semana tenga más de un día cerrado */
var HOY0=TODAY; TODAY="2026-08-05";
var lun=lunesDe(TODAY),plan={};plan[lun]="Series 6x1 min";plan[TODAY]="Rodaje suave 25 min";
W("race",{name:"Ponle Freno",date:RACE_DATE,km:10,goal_min:60,hr_max:195,plan:plan});
GACT.data=[{activity_id:9,start_time:TODAY+"T09:00:00",type:"running",distance_km:3.1,duration_min:25,hr_avg:149}];
var ad=adherenceCard();
ok("se pinta",/Esta semana|This week/.test(ad),"");
ok("marca la hecha",/✓ 3.1 km/.test(ad),"");
ok("y la pendiente",/—/.test(ad),ad.slice(ad.indexOf("wkrow"),ad.indexOf("wkrow")+260));
TODAY=HOY0;

print("\n== La vista entera ==");
GACT.data=[run(20,10,80,150,15),run(13,5,40,150,15),run(6,8,64,150,15),run(2,9,72,150,15)];
var threw=null,vw="";
try{vw=carreraView()}catch(e){threw=e}
ok("carreraView sin excepción",threw===null,threw?String(threw):"");
ok("trae las tarjetas",vw.length>1500,String(vw.length));
threw=null;
try{state.tab="carrera";render()}catch(e){threw=e}
ok("render sin excepción",threw===null,threw?String(threw):"");
GACT.data=[];
try{state.tab="carrera";render();carreraView()}catch(e){threw=e}
ok("sin ninguna carrera tampoco revienta",threw===null,threw?String(threw):"");


print("\n== Cinta y calle ==");
function cinta(n,km,min,hr){var d=dias(n);return {activity_id:800+n,start_time:d,type:"treadmill_running",distance_km:km,duration_min:min,hr_avg:hr}}
ok("se distingue la cinta",esCinta({type:"treadmill_running"})&&!esCinta({type:"running"}),"");
var c1=cinta(5,5,40,150), f1=run(5,5,40,150,21);
ok("una carrera de cinta sin temperatura se corrige como si fuese a 21°",
   Math.abs(paceCorr(c1)-paceCorr(f1))<0.01,paceCorr(c1)+" vs "+paceCorr(f1));
ok("y no se queda sin corregir",paceCorr(c1)<paceMin(c1),String(paceCorr(c1))+" vs "+String(paceMin(c1)));
ok("si la cinta trajera temperatura, mandaría esa",
   (function(){var x=cinta(5,5,40,150);x.temp_c=30;return paceCorr(x)<paceCorr(c1)})(),"");
GACT.data=[run(20,10,80,150,15),cinta(13,6,48,150),run(6,8,64,150,15)];
var v2=volumeCard();
ok("el volumen dice cuánto fue en cinta",/en cinta|on treadmill/.test(v2),v2.slice(v2.indexOf("snum"),v2.indexOf("snum")+80));
ok("con los km correctos",/6 en cinta|6 on treadmill/.test(v2),"");
GACT.data=[run(20,10,80,150,15),run(6,8,64,150,15)];
ok("sin cinta no lo menciona",!/en cinta|on treadmill/.test(volumeCard()),"");


print("\n== La marca personal da escala al objetivo ==");
GACT.data=[run(2400,10.01,50.6,168,12),run(30,5,38,150,20),run(12,6,44,150,18)];
var hp=raceHeadCard();
ok("saca la mejor marca del histórico",/Tu mejor 10K|Your best 10K/.test(hp),hp.slice(hp.indexOf("macwarn"),hp.indexOf("macwarn")+220));
ok("con el tiempo correcto",/0:50:36/.test(hp),"");
ok("y el año",/\(20\d\d\)/.test(hp),"");
GACT.data=[run(30,5,38,150,20)];
ok("sin una carrera de esa distancia no inventa marca",!/Tu mejor|Your best/.test(raceHeadCard()),"");
print("\n"+(fails?"==> "+fails+" FALLOS":"==> TODO OK"));

print("\n== El racional es de cada cuenta ==");
W("race",{name:"x",date:RACE_DATE,km:10,goal_min:55,hr_max:195,plan:{},racional:{es:"**Mi porqué propio** sin pesos",en:"my own why"}});
W("fold:racional",true);
var rc=racionalCard();
ok("con racional propio, se enseña ese",/Mi porqué propio/.test(rc),rc.slice(0,120));
ok("y no el integrado",!/déficit|mantenimiento/.test(rc),"");
W("race",{name:"x",date:RACE_DATE,km:10,goal_min:55,hr_max:195,plan:{}});
ok("sin él, el integrado de siempre",/tres días hacen cosas distintas|three days do different/.test(racionalCard()),"");

print("\n== Progresión: hoy no se come la etiqueta de adherencia ==");
/* "hoy" cae casi siempre pegado al último punto de adherencia -es por
   definición la semana más reciente ya cerrada-, así que si las dos
   etiquetas comparten posición salen ilegibles ("100hoy"). Aquí se fuerza
   justo ese caso: la última semana cerrada al 100 % (arriba del todo) y hoy
   un día después de su domingo. */
function diaLarga(min){return {t:{es:"Tirada progresiva "+min+" min",en:"x"},p:[]}}
var planP={};
planP["2026-08-09"]=diaLarga(45);
planP["2026-08-16"]=diaLarga(50);
planP["2026-08-23"]=diaLarga(55);
planP["2026-08-30"]=diaLarga(60);
var HOY1=TODAY;TODAY="2026-08-24";
W("race",{name:"x",date:RACE_DATE,km:10,goal_min:55,hr_max:195,plan:planP});
GACT.data=[{activity_id:501,start_time:"2026-08-23T09:00:00",type:"running",distance_km:5,duration_min:40,hr_avg:140}];
var hp=progresionCard();
ok("dibuja hoy y la adherencia a la vez",/>hoy</.test(hp)&&/100%/.test(hp),"");
var yHoy=/y="([\d.]+)"[^>]*>hoy</.exec(hp),y100=/y="([\d.]+)"[^>]*>100%</.exec(hp);
ok("y sus etiquetas no se pisan",
   !!yHoy&&!!y100&&Math.abs(+yHoy[1]-+y100[1])>=15,
   "hoy y="+(yHoy&&yHoy[1])+" 100% y="+(y100&&y100[1]));
TODAY=HOY1;

print("\n== Progresión: tres curvas a la vez (hoy + adherencia + velocidad) ==");
/* Con las tres cosas encima de "hoy" —el punto de adherencia arriba y el de
   velocidad abajo, digamos— no hay hueco vertical libre: "hoy" tiene que
   irse al lado en vez de solaparse con cualquiera de los dos. */
var HOY2=TODAY;TODAY="2026-08-24";
W("race",{name:"x",date:RACE_DATE,km:10,goal_min:55,hr_max:195,plan:planP});
GACT.data=[
  {activity_id:502,start_time:"2026-08-09T09:00:00",type:"running",distance_km:5,duration_min:42,hr_avg:145},
  {activity_id:503,start_time:"2026-08-23T09:00:00",type:"running",distance_km:5,duration_min:38,hr_avg:138}
];
var h3=progresionCard();
ok("con las tres curvas presentes",/>hoy</.test(h3)&&/100%/.test(h3)&&/velocidad real|real speed/.test(h3),"");
var yHoy3=/y="([\d.]+)"[^>]*>hoy</.exec(h3);
var yPts3=[].concat(
  [].slice.call(h3.match(/y="([\d.]+)"[^>]*font-weight="700"[^>]*>[\d:]+%?</g)||[]).map(function(s){return +(/y="([\d.]+)"/.exec(s)[1])})
);
ok("hoy no se pisa con ninguno de los dos puntos finales",
   !!yHoy3&&yPts3.every(function(y){return Math.abs(y-+yHoy3[1])>=13}),
   "hoy y="+(yHoy3&&yHoy3[1])+" puntos="+yPts3.join(","));
TODAY=HOY2;

print(fails?("\n"+fails+" FALLOS"):"\nTODO OK");
