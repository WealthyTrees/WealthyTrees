/* ================= Sprout companion: planner brain (local, offline) =================
   Samajh: Hindi / Hinglish / English dictation. Named section hamesha jeetega —
   "schedule list mein…" kabhi Notes me nahi jayega. Ambiguous ho to Sprout
   guess nahi karta, ek sawaal puchta hai. */
var SPROUT_LABELS={schedule:'Schedule list',priority:'Priority task',reminders:'Reminder for the day',grateful:"I'm grateful for",notes:'Notes'};
var SP_HINDI={'शेड्यूल':'schedule','स्केज्यूल':'schedule','प्रायोरिटी':'priority','प्रायोरिटि':'priority','रिमाइंडर':'reminder','नोट्स':'notes','नोट':'note','लिस्ट':'list','टास्क':'task','में':'mein','मे':'mein','लिख':'likh','लिखो':'likho','डाल':'daal','डालो':'daalo','जोड़':'jod','जोड़ो':'jodo','दो':'do','कर':'kar','करो':'karo','ये':'ye','यह':'ye','वो':'wo','मेरा':'mera','मेरी':'meri','मुझे':'mujhe','आज':'aaj','कल':'kal','याद':'yaad','दिलाना':'dilana','भूलना':'bhoolna','मत':'mat','शुक्रिया':'shukriya','धन्यवाद':'dhanyavaad','आभारी':'aabhari','ज़रूरी':'zaroori','जरूरी':'zaroori','तुरंत':'turant','जल्दी':'jaldi','है':'hai','हैं':'hain','और':'aur','पानी':'paani','गिलास':'glass','नींद':'neend','सोया':'soya','घंटे':'ghante','कदम':'kadam','चला':'chala','चले':'chale','पैसा':'paisa','रुपये':'rupaye','रुपए':'rupaye','खर्च':'kharcha','खर्चा':'kharcha','आया':'aaya','आये':'aaye','बचाया':'bachaya','बचत':'bachat','गोल':'goal','लक्ष्य':'goal','आदत':'habit','डायरी':'diary','मूड':'mood','अच्छा':'achha','बहुत':'bahut','खराब':'kharab','ठीक':'theek','बढ़िया':'badhiya','कमाल':'kamaal','हज़ार':'hazaar','हजार':'hazaar','लाख':'lakh','एक':'ek','दोनों':'dono','तीन':'teen','चार':'chaar','पाँच':'paanch','पांच':'paanch','छह':'chhe','सात':'saat','आठ':'aath','नौ':'nau','दस':'das','ग्यारह':'gyarah','बारह':'barah','पंद्रह':'pandrah','बीस':'bees','तीस':'tees','चालीस':'chalis','पचास':'pachaas','सौ':'sau','पूरा':'poora','हो':'ho','गया':'gaya','गयी':'gayi','गई':'gayi','किया':'kiya','करना':'karna','जाना':'jana','खोलो':'kholo','दिखाओ':'dikhao','बताओ':'batao','हटाओ':'hatao','मिटाओ':'mitao','बंद':'band','चालू':'chalu','अंधेरा':'dark','उजाला':'light','कागज़':'paper','कागज':'paper','कैलेंडर':'calendar','विज़न':'vision','विजन':'vision','बोर्ड':'board','स्वास्थ्य':'health','सेहत':'health','वित्त':'finances','आजकल':'aajkal','सुबह':'subah','शाम':'shaam','रात':'raat','बजे':'baje','मिनट':'minute','वर्कआउट':'workout','जिम':'gym','योगा':'yoga','दौड़':'run','टहलना':'walk','साइकिल':'cycle','तैरना':'swim','बजट':'budget','आय':'income','जैसा':'jaisa','लिए':'liye','पर':'par','पे':'pe','से':'se','को':'ko','का':'ka','की':'ki','के':'ke','भी':'bhi','ना':'na','नहीं':'nahi','कृपया':'please','प्लान':'plan','बनाओ':'banao','दिन':'din','कैसा':'kaisa','कितना':'kitna','क्या':'kya','स्प्राउट':'sprout','हैलो':'hello','नमस्ते':'namaste','धन्यवाद।':'dhanyavaad'};
function spNorm(s){
  s=String(s||'').replace(/[।]/g,' ').replace(/\s+/g,' ').trim();
  s=s.replace(/[\u0900-\u097F]+/g,function(w){return SP_HINDI[w]||w});
  return s;
}
function spLow(s){return ' '+spNorm(s).toLowerCase().replace(/[“”"]/g,'').replace(/\s+/g,' ').trim()+' '}
var SP_SECTIONS=[
 ['priority',/\b(priority|priorities|priorty|prioriti|praiority|pryority|pariority|prayority|important task|zaroori task|zaroori kaam wala|most important)\b/],
 ['schedule',/\b(schedule|scheduled|shedule|skedule|skedul|scedule|sechdule|schedule list|skedule list|shedule list|din ki list|aaj ki list|aaj ka schedule|task list|to ?do list|todo list)\b/],
 ['reminders',/\b(reminder|reminders|remaindar|remindar|riminder|reminder for the day|yaad wala|yaad wali list)\b/],
 ['grateful',/\b(grateful|gratitude|thankful|greatful|gratful|gratefull|shukriya wala|shukr wala|aabhari|dhanyavaad wala)\b/],
 ['notes',/\b(notes|note|nots|notepad|note pad|notes section|note section)\b/]
];
function spFindSections(low){
  var found=[];
  SP_SECTIONS.forEach(function(pair){
    var m=low.match(pair[1]);
    if(m)found.push({target:pair[0],index:m.index,word:m[0]});
  });
  return found.sort(function(a,b){return a.index-b.index});
}
function spClean(t){
  t=' '+spNorm(t).replace(/\s+/g,' ').trim()+' ';
  var kill=[
    /\b(sprout|hey sprout|hello sprout|namaste sprout)\b/gi,
    /\b(my|mera|meri|mere|aaj ka|aaj ki|aaj ke|aaj|today'?s|today)\s+(priority|priorities|priorty|schedule|scheduled|shedule|skedule|reminder|reminders|notes?|notepad)\b(\s+(task|tasks|list|section|for the day|of the day)\b)?/gi,
    /\b(i am|i'?m|main|mein|mai|hum)\s+(grateful|thankful|greatful|aabhari)\b(\s+(for|ke liye|liye)\b)?/gi,
    /\b(grateful|gratitude|thankful|greatful|gratful|gratefull)\b(\s+(for|ke liye|liye)\b)?/gi,
    /\b(priority|priorities|priorty|prioriti|praiority|pryority)\b(\s+(task|tasks|list|wala|wali|section)\b)?/gi,
    /\b(schedule|scheduled|shedule|skedule|skedul|scedule|sechdule)\b(\s+(list|task|tasks|section)\b)?/gi,
    /\b(reminder|reminders|remaindar|remindar|riminder)\b(\s+(for the day|of the day|list|section)\b)?/gi,
    /\b(notes?|nots|notepad)\b(\s+(section|list|pad)\b)?/gi,
    /\b(important task|zaroori task|most important)\b/gi,
    /\b(din ki list|aaj ki list|task list|to ?do list|todo list|yaad wala|yaad wali list|shukriya wala|shukr wala)\b/gi,
    /\b(daal do|dal do|daal dena|dal dena|daalo|dalo|daal|jod do|jodo|jod|add kar do|add karo|add kar|add|put|set kar do|save kar do|save karo|likh do|likh lo|likh dena|likho|likh|note kar lo|note karo|note kar|kar do|kar lo|kar dena|karo|write|write down|insert)\b/gi,
    /\b(remind me|yaad dila do|yaad dilana|yaad dila|yaad rakhna|yaad rakho|remember|don'?t forget|bhoolna mat|bhulna mat|bhool mat)\b(\s+(to|ki|ke|that))?/gi,
    /\b(shukriya|dhanyavaad|dhanyawad|aabhari|thank you|thanks)\b(\s+(for|ke liye|liye))?/gi,
    /\b(wala|wali|wale)\s+(box|section|list|task)\b/gi,
    /\b(wala|wali|wale)\b(?=\s+(mein|me)\b)/gi,
    /\b(note down|likhna hai|likhna|daalna hai|daalna|dalna)\b/gi,
    /\b(daal de|dal de|likh de|jod de|kar de)\b/gi,
    /\b(bhai|yaar|sprout bhai)\b/gi,
    /\b(please|pls|kripya|zara|ek kaam karo|sunno|suno)\b/gi
  ];
  for(var i=0;i<kill.length;i++)t=t.replace(kill[i],' ');
  t=t.replace(/\s+/g,' ').trim().replace(/^[\s,;:.\-]+/,'');
  var lead=/^(aur|and|toh|to|phir|is|us|ye|yeh|wo|woh|in|into|mein|me|par|pe|ke liye|liye|for|ki|ka|ke|ko|se)\b[\s,:;-]*/i,g=0;
  while(lead.test(t)&&g++<10)t=t.replace(lead,'').trim();
  t=t.replace(/[\s,;:.\-]+$/,'').replace(/\b(mein|me|in|into|par|pe|please|pls|to)$/i,'').replace(/[\s,;:.\-]+$/,'');
  return t.replace(/\s+/g,' ').trim();
}
var SP_NUMWORDS={zero:0,shunya:0,ek:1,one:1,do:2,two:2,teen:3,three:3,chaar:4,four:4,paanch:5,five:5,chhe:6,six:6,saat:7,seven:7,aath:8,eight:8,nau:9,nine:9,das:10,ten:10,gyarah:11,eleven:11,barah:12,twelve:12,terah:13,thirteen:13,chaudah:14,fourteen:14,pandrah:15,fifteen:15,solah:16,sixteen:16,satrah:17,seventeen:17,atharah:18,eighteen:18,unnis:19,nineteen:19,bees:20,twenty:20,tees:30,thirty:30,chalis:40,forty:40,pachaas:50,fifty:50,saath:60,sixty:60,sattar:70,seventy:70,assi:80,eighty:80,nabbe:90,ninety:90};
function spNumber(low){
  var m=low.match(/₹?\s*(\d[\d,]*\.?\d*)\s*(k|lakh|lac|hazaar|hazar|thousand|crore)?\b/);
  if(m){var n=parseFloat(m[1].replace(/,/g,''));var u=m[2]||'';
    if(u==='k'||u==='hazaar'||u==='hazar'||u==='thousand')n*=1000;
    if(u==='lakh'||u==='lac')n*=100000;
    if(u==='crore')n*=10000000;
    return n;}
  var words=low.trim().split(/\s+/),total=0,cur=0,seen=false;
  for(var i=0;i<words.length;i++){var w=words[i].replace(/[^a-z]/g,'');
    if(SP_NUMWORDS[w]!=null){cur+=SP_NUMWORDS[w];seen=true}
    else if(w==='sau'||w==='hundred'){cur=(cur||1)*100;seen=true}
    else if(w==='hazaar'||w==='hazar'||w==='thousand'){total+=(cur||1)*1000;cur=0;seen=true}
    else if(w==='lakh'||w==='lac'){total+=(cur||1)*100000;cur=0;seen=true}
    else if(seen&&cur>0&&(w==='rupaye'||w==='rupees'||w==='rs')){break}
  }
  return seen?total+cur:null;
}
function spCap(t){t=String(t||'').trim();return t?t.charAt(0).toUpperCase()+t.slice(1):t}
function spMatchTitle(low,list,key){
  var best=null,bestScore=0;
  (list||[]).forEach(function(item){
    var title=String(item[key]||'').toLowerCase().trim();if(!title)return;
    if(low.indexOf(title)>-1){best=item;bestScore=99;return}
    var words=title.split(/\s+/).filter(function(w){return w.length>2});
    var score=words.filter(function(w){return low.indexOf(w)>-1}).length;
    var strong=words.some(function(w){return w.length>3&&low.indexOf(w)>-1});if(score>bestScore&&(score>=Math.ceil(words.length/2)||strong)){best=item;bestScore=score}
  });
  return best;
}
/* Pure parser: returns an action object. No DOM, no state mutation. */
function sproutParse(raw,ctx){
  ctx=ctx||{};
  var text=spNorm(raw).replace(/\s+/g,' ').trim();
  var low=spLow(raw);
  if(!text)return{action:'empty'};
  /* multi-section dictation: "schedule mein gym, priority mein bank" */
  var secs=spFindSections(low);
  var distinct=[];secs.forEach(function(s){if(distinct.indexOf(s.target)===-1)distinct.push(s.target)});
  if(distinct.length>1){
    var parts=text.split(/\s*(?:,|;|\baur\b|\band\b|\bphir\b)\s*/i).filter(Boolean);
    var subs=[];
    parts.forEach(function(p){var r=sproutParse(p,ctx);if(r.action==='daily')subs.push(r)});
    if(subs.length>1)return{action:'multi',items:subs};
    if(subs.length===1)return subs[0];
  }
  var named=secs.length?secs[0].target:null;
  var num=spNumber(low);
  var has=function(re){return re.test(low)};
  /* NAMED BOX FIRST: "schedule list mein…" hamesha usi box me — kabhi Notes nahi,
     kabhi koi aur intent beech me nahi. Sirf delete/done isse pehle ja sakte hain. */
  if(named&&!/\b(sticky|vision board|diary|calendar|calender)\b/.test(low)&&!/\b(delete|hatao|hata do|mitao|mita do|remove|nikal do|uda do)\b/.test(low)&&!/\b(ho gaya|ho gayi|ho gaye|done|complete|khatm|kar liya|kar li|tick)\b/.test(low)){
    var clean0=spClean(text);
    if(named==='priority')clean0=clean0.replace(/^(urgent|important|zaroori|zaruri|turant|jaldi se|jaldi|asap|aaj hi|sabse pehle)\b(\s+(hai|h|kaam hai|task hai))?[\s,:;-]*/i,'').trim();
    if(!clean0)return{action:'clarify',reason:'empty-section',target:named,options:[named],question:'"'+SPROUT_LABELS[named]+'" samajh gaya 🌱 Ab bolo, usme kya likhu?'};
    return{action:'daily',target:named,text:spCap(clean0),named:true};
  }
  /* conversation */
  if(has(/^\s*(hello|hi|hey|namaste|namaskar|sprout|oye sprout)\b/)&&text.split(/\s+/).length<=4)return{action:'greet'};
  if(has(/\b(help|madad|kya kya kar sakte|kya kar sakte|commands|kaise use|kaise bolu)\b/))return{action:'help'};
  if(has(/\b(aaj ka din batao|aaj ka summary|summary|aaj kya hai|mera din kaisa|din batao|aaj ka haal|status batao|progress batao|kitna hua aaj)\b/))return{action:'summary'};
  if(has(/\b(plan my day|din plan karo|aaj ka plan banao|plan banao|din ki planning|planning karo|kya karna chahiye aaj|aaj kya karu|aaj kya karoon)\b/))return{action:'plan'};
  if(has(/\b(thank you|thanks|shukriya|dhanyavaad)\b/)&&text.split(/\s+/).length<=5&&!named)return{action:'thanks'};
  /* navigate + theme */
  var navMap=[['today',/\b(today|aaj wala page|home|daily planner)\b/],['health',/\b(health|sehat|swasthya)\b/],['money',/\b(finances?|paisa wala|money|budget page)\b/],['vision',/\b(vision board|vision)\b/],['goals',/\b(goals?|lakshya)\b/],['calendar',/\b(calendar|calender)\b/],['diary',/\b(diary)\b/],['dots',/\b(year in dots|dots|saal ke dots)\b/],['settings',/\b(settings?|setting)\b/]];
  if(has(/\b(kholo|dikhao|open|show|go to|jao|le chalo|page)\b/)){
    for(var ni=0;ni<navMap.length;ni++){if(navMap[ni][1].test(low))return{action:'navigate',page:navMap[ni][0]}}
  }
  if(has(/\b(dark mode|dark theme|andhera mode|dark karo)\b/))return{action:'theme',theme:'dark'};
  if(has(/\b(light mode|light theme|ujala mode|light karo)\b/))return{action:'theme',theme:'light'};
  if(has(/\b(paper mode|paper theme|kagaz mode|paper karo)\b/))return{action:'theme',theme:'paper'};
  /* destructive */
  if(has(/\b(delete|hatao|hata do|mitao|mita do|remove|nikal do|uda do)\b/)){
    var delText=spClean(text.replace(/\b(delete|hatao|hata do|mitao|mita do|remove|nikal do|uda do)\b/gi,' '));
    return{action:'delete',target:named,text:delText,raw:text};
  }
  /* mood */
  var moodMap=[['amazing',/\b(amazing|kamaal|zabardast|best day|shandaar)\b/],['great',/\b(great|badhiya|bahut achha|mast|khush hoon|khush hun)\b/],['good',/\b(good|achha|accha|theek hoon|theek hun|fine)\b/],['okay',/\b(okay|ok|theek thak|chal raha|normal)\b/],['low',/\b(low|sad|udaas|kharab|bura lag|thaka hua|thaki hui|down hoon|mood off)\b/]];
  if(has(/\b(mood|feel kar|lag raha|lag rahi)\b/)||has(/\b(mera mood|mood meter)\b/)){
    for(var mi=0;mi<moodMap.length;mi++){if(moodMap[mi][1].test(low))return{action:'mood',feel:moodMap[mi][0]}}
  }
  /* health */
  if(has(/\b(paani|pani|water)\b/)&&has(/\b(piya|piye|glass|gilas|add|jodo|daal|log|ho gaya|complete)\b/)){
    var glasses=num&&num<=20?Math.round(num):1;
    return{action:'water',glasses:glasses,set:has(/\b(total|ho gaya|ho gaye|complete|aaj ke)\b/)&&num!=null};
  }
  if(has(/\b(neend|sleep|soya|soyi|slept)\b/)&&num!=null&&num<=16)return{action:'sleep',hours:num};
  if(has(/\b(steps|kadam)\b/)&&num!=null)return{action:'steps',steps:Math.round(num),add:has(/\b(aur|add|plus|jodo|badhao)\b/)};
  if(has(/\b(step goal|steps goal|kadam ka goal)\b/)&&num!=null)return{action:'stepsGoal',goal:Math.round(num)};
    /* diary/journal named = hamesha diary (workout se pehle) */
  if(has(/\b(diary|journal|jurnal)\b/)&&has(/\b(likh|likho|add|entry|daal)\b/)&&!has(/\b(habit|aadat)\b/)){
    var diaryText=spClean(text.replace(/\b(diary|journal|jurnal|mein|me|likh do|likho|likh|add|entry|daal do|aaj ki|aaj ka)\b/gi,' '));
    if(diaryText)return{action:'diary',text:spCap(diaryText)};
  }
  var workoutTypes=[['Walk',/\b(walk|tahalna|tahal|ghumna|morning walk|evening walk)\b/],['Run',/\b(run|running|daud|jog|jogging)\b/],['Gym',/\b(gym|weights|weight training)\b/],['Yoga',/\b(yoga|pranayam)\b/],['Cycle',/\b(cycle|cycling|bicycle)\b/],['Swim',/\b(swim|swimming|tairna|tair)\b/],['Stretch',/\b(stretch|stretching)\b/]];
  if(!(ctx.habits||[]).some(function(h){return String(h.title||'').toLowerCase().split(/\s+/).filter(function(w){return w.length>2}).every(function(w){return low.indexOf(w)>-1})})&&(has(/\b(workout|exercise|vyayam)\b/)||workoutTypes.some(function(w){return w[1].test(low)&&(has(/\b(kiya|ki|kara|kar liya|kar li|done|ho gaya|log)\b/)||/\b\d+\s*(min|minute|minutes)\b/.test(low))}))){
    var wt='Walk';workoutTypes.forEach(function(w){if(w[1].test(low))wt=w[0]});
    var dur=30;var dm=low.match(/(\d+)\s*(min|minute|minutes)/);if(dm)dur=Number(dm[1]);
    else if(has(/\b(aadha ghanta|half hour)\b/))dur=30;
    else if(has(/\b(ek ghanta|one hour|1 ghanta)\b/))dur=60;
    return{action:'workout',type:wt,dur:dur};
  }
  /* money */
  if(has(/\b(savings box|box tick|aaj ka box|365 box|challenge box|box save|box ho gaya)\b/))return{action:'savingsBox'};
  if(has(/\b(no spend|no-spend|kharcha nahi kiya|bina kharche|zero spend)\b/))return{action:'nospend'};
  if(has(/\b(jar|gullak)\b/)&&num!=null)return{action:'jar',amount:num};
  if(has(/\b(income|aaya|aaye|salary|pocket money|mile|mila|kamaya|kamaye)\b/)&&num!=null&&!has(/\b(kharcha|spent|spend)\b/)){
    var incLabel=spClean(text.replace(/₹?\s*\d[\d,]*\.?\d*\s*(k|lakh|lac|hazaar|hazar|thousand)?/gi,' ').replace(/\b(income|aaya|aaye|mile|mila|kamaya|kamaye|rupaye|rupees|rs|add|daal do|likh do)\b/gi,' '))||'Income';
    return{action:'income',amount:num,label:spCap(incLabel)};
  }
  if(has(/\b(kharcha|kharch|spent|spend|kharch kiya|diye|diya)\b/)&&num!=null){
    var cats=ctx.budgetCats||[];var cat=null;
    cats.forEach(function(c){if(low.indexOf(String(c).toLowerCase())>-1)cat=c});
    if(!cat){var known=['khana','food','travel','study','padhai','shopping','ghar','bijli','recharge','chai','petrol','dawai','medicine','entertainment','ghumna'];
      for(var ki=0;ki<known.length;ki++){if(new RegExp('\\b'+known[ki]+'\\b').test(low)){cat=spCap(known[ki]);break}}}
    var expLabel=spClean(text.replace(/₹?\s*\d[\d,]*\.?\d*\s*(k|lakh|lac|hazaar|hazar|thousand)?/gi,' ').replace(/\b(kharcha|kharch|spent|spend|kiya|kiye|hue|hua|hui|diye|diya|rupaye|rupees|rs|add|daal do|likh do|mein|par|pe)\b/gi,' '));
    return{action:'expense',amount:num,category:cat||spCap(expLabel)||'Kharcha',label:spCap(expLabel)};
  }
  if(has(/\b(budget)\b/)&&num!=null){
    var bLabel=spClean(text.replace(/₹?\s*\d[\d,]*\.?\d*\s*(k|lakh|lac|hazaar|hazar|thousand)?/gi,' ').replace(/\b(budget|limit|set|karo|kar do|add|category|rupaye|rupees|rs|ka|ki|ke|mein)\b/gi,' '))||'Budget';
    return{action:'budget',amount:num,category:spCap(bLabel)};
  }
  /* goals */
  if(has(/\b(goal|lakshya)\b/)&&has(/\b(progress|percent|pratishat|%|badhao|badha|aage badha)\b/)&&num!=null){
    var g1=spMatchTitle(low,ctx.goals,'title');
    var pm=low.match(/(\d+)\s*(percent|pratishat|%)/);return{action:'goalProgress',goal:g1?g1.title:null,percent:Math.min(100,pm?Number(pm[1]):num),set:has(/\b(ho gaya|ho gayi|complete|tak pahunch|par hai)\b/)};
  }
  if(has(/\b(goal|lakshya)\b/)&&has(/\b(add|jodo|daal|banao|set|likh|naya|new)\b/)){
    var gText=spClean(text.replace(/\b(goal|lakshya|add|jodo|daal do|banao|set karo|likh do|naya|new|mera|meri)\b/gi,' '));
    if(gText)return{action:'goalAdd',text:spCap(gText)};
  }
  /* habit add / tick, todo complete */
  if(has(/\b(habit|aadat)\b/)&&has(/\b(add|jodo|daal|banao|nayi|new|shuru)\b/)){
    var hText=spClean(text.replace(/\b(habit|aadat|add|jodo|daal do|banao|nayi|new|shuru karo|meri|mera)\b/gi,' '));
    if(hText)return{action:'habitAdd',text:spCap(hText)};
  }
  var doneWords=/\b(ho gaya|ho gayi|ho gaye|done|complete|khatm|kar liya|kar li|kar diya|tick|tick karo|tick kar do|mark)\b/;
  if(doneWords.test(low)){
    var habit=spMatchTitle(low,ctx.habits,'title');
    if(habit)return{action:'habitTick',title:habit.title};
    var todo=spMatchTitle(low,ctx.todos,'text');
    if(todo)return{action:'todoDone',text:todo.text};
    var pri=spMatchTitle(low,ctx.priority,'text');
    if(pri)return{action:'dailyDone',target:'priority',text:pri.text};
    var rem=spMatchTitle(low,ctx.reminders,'text');
    if(rem)return{action:'dailyDone',target:'reminders',text:rem.text};
    if(named==='schedule'||named==='priority'||named==='reminders'){
      var dText=spClean(text.replace(doneWords,' '));
      return{action:'dailyDone',target:named,text:dText};
    }
  }
  /* diary / sticky / calendar / vision */
  if(has(/\b(sticky|chipka|pin kar|pin karo)\b/)){
    var stText=spClean(text.replace(/\b(sticky note|sticky|chipka do|chipka|lagao|laga do|pin kar do|pin karo|likh do|add)\b/gi,' '));
    if(stText)return{action:'sticky',text:spCap(stText)};
  }
  if(has(/\b(calendar|calender)\b/)||has(/\b(kal|parso|agle hafte|next week)\b.*\b(plan|likh|daal|note)\b/)){
    var calText=spClean(text.replace(/\b(calendar|calender|mein|likh do|likho|daal do|plan|note kar lo|kal|parso|agle hafte|next week|aaj)\b/gi,' '));
    var offset=has(/\bparso\b/)?2:has(/\bkal\b/)?1:0;
    if(calText)return{action:'calendar',text:spCap(calText),offset:offset};
  }
  if(has(/\b(vision board|vision)\b/)&&has(/\b(note|card|word|shabd|add|jodo|daal|likh)\b/)){
    var vText=spClean(text.replace(/\b(vision board|vision|mein|note|card|word|shabd|add|jodo|daal do|likh do|likho|naya|nayi|new)\b/gi,' '));
    if(vText)return{action:'visionNote',text:spCap(vText),kind:has(/\b(word|shabd)\b/)?'word':'note'};
  }
  /* daily planner: named section ALWAYS wins */
  if(named){
    var clean=spClean(text);
    if(named==='priority')clean=clean.replace(/^(urgent|important|zaroori|zaruri|turant|jaldi se|jaldi|asap|aaj hi|sabse pehle)\b(\s+(hai|h|kaam hai|task hai))?[\s,:;-]*/i,'').trim();
    if(!clean)return{action:'clarify',reason:'empty-section',target:named,options:[named],question:'"'+SPROUT_LABELS[named]+'" samajh gaya 🌱 Ab bolo, usme kya likhu?'};
    return{action:'daily',target:named,text:spCap(clean),named:true};
  }
  /* unnamed inference */
  var clean2=spClean(text);
  if(has(/\b(thank|thanks|shukr|dhanya|blessed|khushnaseeb|grateful)\b/))return{action:'daily',target:'grateful',text:spCap(clean2.replace(/^(god|bhagwan|allah)\b[\s,:;-]*/i,'')),named:false};
  if(has(/\b(remind|remember|yaad|bhoolna|bhulna|bhool|bhul|forget)\b/))return{action:'daily',target:'reminders',text:spCap(clean2),named:false};
  if(has(/\b(urgent|important|zaroori|zaruri|turant|jaldi|asap|deadline|aaj hi|must|sabse pehle)\b/))return{action:'daily',target:'priority',text:spCap(clean2.replace(/^(urgent|important|zaroori|zaruri|turant|jaldi se|jaldi|asap|aaj hi|sabse pehle)\b(\s+(hai|h|kaam hai|task hai))?[\s,:;-]*/i,'')),named:false};
  if(has(/\b(likh do|likh lo|likho|note kar lo|daal do|add kar do|jod do)\b/)&&!has(/\b(jana|jaana|karna|karni|kharid|milna|padhna|call|phone|gym|walk|yoga|baje|meeting|class)\b/)){
    return{action:'clarify',reason:'which-box',text:spCap(clean2),options:['schedule','priority','reminders','grateful','notes'],question:'Ye kahan likhu? 🌱 "'+spCap(clean2)+'"'};
  }
  if(has(/\b(go|going|jana|jaana|karna|karni|karne|call|phone|buy|kharid|kharidna|meet|milna|milne|padhna|padhai|study|gym|walk|exercise|yoga|submit|pay|payment|bhejna|bhejo|send|book|visit|attend|practice|banana|banani|make|finish|complete|lena|leni|dena|deni|aana|uthna|sona|class|meeting|appointment|baje|doctor|bank|market|school|college|office)\b/)||/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/.test(low)){
    return{action:'daily',target:'schedule',text:spCap(clean2),named:false};
  }
  if(has(/\b(mujhe lagta|i feel|soch raha|soch rahi|idea|khayal|mann kar|dil kar)\b/)){
    return{action:'daily',target:'notes',text:spCap(clean2),named:false};
  }
  if(clean2.split(/\s+/).filter(Boolean).length<=3){
    return{action:'clarify',reason:'which-box',text:spCap(clean2),options:['schedule','priority','reminders','grateful','notes'],question:'Samajh gaya, par ye kahan rakhu? 🌱 "'+spCap(clean2)+'"'};
  }
  return{action:'clarify',reason:'which-box',text:spCap(clean2),options:['schedule','priority','reminders','grateful','notes'],question:'Ye kis box me jayega? 🌱 "'+spCap(clean2)+'" — tap karke bata do, galat jagah nahi dalunga.'};
}
function sproutScore(raw){
  var low=spLow(raw),score=0;
  SP_SECTIONS.forEach(function(p){if(p[1].test(low))score+=10});
  if(/\b(likh|daal|jod|add|yaad|shukriya|kharcha|income|paani|steps|kadam|workout|goal|habit|diary|mood)\b/.test(low))score+=3;
  return score;
}
if(typeof module!=='undefined'&&module.exports){module.exports={sproutParse:sproutParse,sproutScore:sproutScore,spClean:spClean,spNumber:spNumber}}
