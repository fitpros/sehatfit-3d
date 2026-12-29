/* Free-text food log: a small food table with typical servings (estimates) and a parser that reads
   lines such as "2 chapati, 1 cup rice, chicken karahi 1 plate, chai" in English, Roman Urdu or Urdu script.
   Values per serving: [kcal, protein g, carbs g, fat g]. Sources: USDA FoodData Central and common
   South Asian serving sizes; home cooking varies, so every number is an estimate. */
const FDB=[
 // breads and grains
 {k:'chapati',v:[120,3.5,22,2.5],u:'piece',g:40,a:['chapati','chapatti','roti','phulka','چپاتی','روٹی','پھلکا']},
 {k:'paratha',v:[300,5,36,15],u:'piece',g:80,a:['paratha','parontha','prata','parathay','پراٹھا','پراٹھے']},
 {k:'aloo_paratha',v:[330,6,42,15],u:'piece',g:110,a:['aloo paratha','alu paratha','آلو پراٹھا']},
 {k:'naan',v:[290,9,50,6],u:'piece',g:90,a:['naan','nan','نان']},
 {k:'puri',v:[140,2,15,8],u:'piece',g:30,a:['puri','poori','پوری']},
 {k:'bread',v:[80,3,14,1],u:'slice',g:30,a:['bread','slice bread','double roti','toast','ڈبل روٹی','بریڈ']},
 {k:'rice',v:[205,4.3,45,0.4],u:'cup',g:160,a:['rice','chawal','chawaal','boiled rice','plain rice','چاول']},
 {k:'biryani',v:[450,18,55,17],u:'plate',g:300,a:['biryani','biriyani','بریانی']},
 {k:'pulao',v:[360,12,50,12],u:'plate',g:250,a:['pulao','pilau','yakhni pulao','پلاؤ']},
 {k:'khichdi',v:[260,10,40,6],u:'cup',g:220,a:['khichdi','khichri','کھچڑی']},
 {k:'oats',v:[150,5,27,3],u:'cup',g:40,a:['oats','oatmeal','daliya','دلیہ','اوٹس']},
 {k:'cornflakes',v:[110,2,24,0.2],u:'cup',g:30,a:['cornflakes','cereal','کارن فلیکس']},
 // eggs and dairy
 {k:'egg',v:[78,6.3,0.6,5.3],u:'piece',g:50,a:['boiled egg','egg','anda','ande','anday','andey','aanda','aanday','ublay anday','ubla anda','انڈا','انڈے','ابلا انڈا']},
 {k:'omelette',v:[120,7,1,9],u:'piece',g:65,a:['omelette','omelet','amlet','آملیٹ']},
 {k:'fried_egg',v:[95,6.3,0.4,7],u:'piece',g:50,a:['fried egg','fry egg','فرائی انڈا']},
 {k:'milk',v:[150,8,12,8],u:'glass',g:250,a:['milk','doodh','دودھ']},
 {k:'tea',v:[60,2,8,2],u:'cup',g:150,a:['tea','chai','chae','chay','doodh patti','chaye','چائے','دودھ پتی']},
 {k:'green_tea',v:[2,0,0,0],u:'cup',g:200,a:['green tea','qehwa','kahwa','قہوہ','گرین ٹی']},
 {k:'coffee',v:[60,2,7,2.5],u:'cup',g:200,a:['coffee','کافی']},
 {k:'yogurt',v:[100,6,8,5],u:'cup',g:150,a:['yogurt','yoghurt','dahi','dahee','curd','دہی']},
 {k:'raita',v:[80,4,7,4],u:'cup',g:150,a:['raita','رائتہ']},
 {k:'lassi',v:[220,8,32,6],u:'glass',g:300,a:['sweet lassi','lassi','لسی']},
 {k:'salt_lassi',v:[110,7,10,5],u:'glass',g:300,a:['salted lassi','namkeen lassi','نمکین لسی']},
 {k:'paneer',v:[265,18,4,20],u:'100 g',g:100,a:['paneer','پنیر']},
 {k:'cheese',v:[80,5,0.5,6.5],u:'slice',g:20,a:['cheese','چیز']},
 {k:'butter',v:[100,0,0,11],u:'tbsp',g:14,a:['butter','makhan','مکھن']},
 {k:'ghee',v:[120,0,0,14],u:'tbsp',g:14,a:['ghee','desi ghee','oil','tel','گھی','تیل']},
 // meat, fish, curries
 {k:'chicken_breast',v:[165,31,0,3.6],u:'100 g',g:100,a:['grilled chicken','chicken breast','boiled chicken','گرل چکن']},
 {k:'chicken_curry',v:[300,25,8,18],u:'plate',g:250,a:['chicken curry','chicken salan','murgh salan','murgi','murghi','chicken shorba','chicken','چکن سالن','مرغی کا سالن']},
 {k:'karahi',v:[380,28,8,26],u:'plate',g:250,a:['chicken karahi','karahi','kadai','کڑاہی']},
 {k:'chicken_tikka',v:[220,30,4,9],u:'piece',g:150,a:['chicken tikka','tikka','تکہ']},
 {k:'bbq_boti',v:[60,7,1,3],u:'piece',g:30,a:['boti','bbq','barbecue','بوٹی','باربی کیو']},
 {k:'seekh_kebab',v:[150,10,3,11],u:'piece',g:60,a:['seekh kebab','seekh kabab','sikh kebab','سیخ کباب']},
 {k:'shami_kebab',v:[120,7,7,7],u:'piece',g:50,a:['shami kebab','shami kabab','شامی کباب']},
 {k:'qeema',v:[320,22,8,22],u:'cup',g:200,a:['keema','qeema','qima','mince','قیمہ']},
 {k:'aloo_gosht',v:[350,20,15,23],u:'plate',g:250,a:['aloo gosht','alu gosht','آلو گوشت']},
 {k:'nihari',v:[450,30,10,32],u:'plate',g:250,a:['nihari','نہاری']},
 {k:'haleem',v:[350,20,35,14],u:'plate',g:250,a:['haleem','حلیم']},
 {k:'beef_curry',v:[360,26,8,25],u:'plate',g:250,a:['beef curry','beef salan','gosht','mutton','qorma','korma','گوشت','قورمہ','مٹن']},
 {k:'fish_fried',v:[250,22,10,14],u:'piece',g:120,a:['fried fish','fish fry','تلی ہوئی مچھلی','فرائی مچھلی']},
 {k:'fish',v:[150,24,0,5],u:'piece',g:120,a:['fish','grilled fish','fish curry','machli','مچھلی']},
 {k:'shawarma',v:[450,25,40,20],u:'piece',g:250,a:['shawarma','شوارما']},
 {k:'burger',v:[500,25,40,26],u:'piece',g:220,a:['burger','zinger','برگر']},
 {k:'pizza',v:[280,12,33,10],u:'slice',g:110,a:['pizza','پیزا']},
 {k:'fries',v:[365,4,48,17],u:'plate',g:115,a:['fries','french fries','chips fries','فرائز']},
 // daal, beans, vegetables
 {k:'daal',v:[230,13,30,6],u:'cup',g:200,a:['daal','dal','dhal','lentils','masoor','moong','mash','دال']},
 {k:'chana',v:[270,13,40,7],u:'cup',g:200,a:['chana','cholay','chole','chickpeas','white chana','چنے','چھولے']},
 {k:'sabzi',v:[150,4,15,8],u:'cup',g:200,a:['sabzi','sabji','subzi','vegetable','vegetables','mix sabzi','tarkari','سبزی']},
 {k:'aloo',v:[200,4,30,8],u:'cup',g:200,a:['aloo','alu','potato','aloo bhujia','آلو']},
 {k:'palak',v:[140,6,10,9],u:'cup',g:200,a:['palak','saag','spinach','ساگ','پالک']},
 {k:'bhindi',v:[160,4,15,10],u:'cup',g:200,a:['bhindi','okra','بھنڈی']},
 {k:'salad',v:[40,2,8,0.3],u:'plate',g:150,a:['salad','kachumber','سلاد']},
 // snacks and sweets
 {k:'samosa',v:[260,4,28,15],u:'piece',g:90,a:['samosa','سموسہ','سموسے']},
 {k:'pakora',v:[75,2,7,4.5],u:'piece',g:25,a:['pakora','pakoray','pakoda','پکوڑا','پکوڑے']},
 {k:'biscuit',v:[45,0.6,6.5,2],u:'piece',g:10,a:['biscuit','biscuits','cookie','بسکٹ']},
 {k:'cake',v:[200,3,30,8],u:'slice',g:60,a:['cake','fruit cake','کیک']},
 {k:'chips',v:[160,2,15,10],u:'packet',g:30,a:['chips','crisps','lays','چپس']},
 {k:'chocolate',v:[230,3,25,13],u:'bar',g:45,a:['chocolate','چاکلیٹ']},
 {k:'gulab_jamun',v:[150,2,25,5],u:'piece',g:40,a:['gulab jamun','گلاب جامن']},
 {k:'jalebi',v:[150,1,25,6],u:'piece',g:35,a:['jalebi','جلیبی']},
 {k:'kheer',v:[250,6,40,7],u:'cup',g:180,a:['kheer','rice pudding','کھیر']},
 {k:'halwa',v:[300,4,40,15],u:'cup',g:100,a:['halwa','sooji halwa','حلوہ']},
 {k:'ice_cream',v:[210,4,24,11],u:'cup',g:100,a:['ice cream','آئس کریم']},
 {k:'sugar',v:[16,0,4,0],u:'tsp',g:4,a:['sugar','cheeni','چینی']},
 {k:'honey',v:[21,0,6,0],u:'tsp',g:7,a:['honey','shehad','شہد']},
 {k:'peanut_butter',v:[95,4,3,8],u:'tbsp',g:16,a:['peanut butter','پینٹ بٹر']},
 {k:'almonds',v:[70,2.5,2.5,6],u:'10 pieces',g:12,a:['almonds','badam','بادام']},
 {k:'nuts',v:[170,5,6,15],u:'handful',g:30,a:['nuts','dry fruit','mixed nuts','میوہ','ڈرائی فروٹ']},
 // fruit and drinks
 {k:'banana',v:[105,1.3,27,0.4],u:'piece',g:120,a:['banana','kela','کیلا']},
 {k:'apple',v:[95,0.5,25,0.3],u:'piece',g:180,a:['apple','saib','seb','سیب']},
 {k:'orange',v:[62,1.2,15,0.2],u:'piece',g:130,a:['orange','kinnow','malta','کینو','مالٹا']},
 {k:'mango',v:[200,2.8,50,1.3],u:'piece',g:330,a:['mango','aam','آم']},
 {k:'dates',v:[23,0.2,6,0],u:'piece',g:8,a:['dates','khajoor','khajur','کھجور']},
 {k:'grapes',v:[104,1,27,0.2],u:'cup',g:150,a:['grapes','angoor','انگور']},
 {k:'watermelon',v:[46,1,12,0.2],u:'cup',g:150,a:['watermelon','tarbooz','تربوز']},
 {k:'juice',v:[110,1,26,0.3],u:'glass',g:250,a:['juice','fresh juice','جوس']},
 {k:'cola',v:[140,0,39,0],u:'can',g:330,a:['cola','coke','pepsi','soft drink','soda','کولڈ ڈرنک']},
 {k:'water',v:[0,0,0,0],u:'glass',g:250,water:250,a:['water','pani','paani','پانی']},
];
/* words for numbers and units; the unit only changes the amount when it is a weight or a different size */
const FNUM={half:.5,aadha:.5,adha:.5,'آدھا':.5,'آدھی':.5,quarter:.25,one:1,a:1,an:1,ek:1,'ایک':1,two:2,do:2,'دو':2,three:3,teen:3,'تین':3,four:4,char:4,chaar:4,'چار':4,five:5,panch:5,paanch:5,'پانچ':5,six:6,chay:6,'چھ':6,seven:7,saat:7,'سات':7,eight:8,aath:8,'آٹھ':8,ten:10,das:10,'دس':10,dozen:12};
const FUNITS=[['kg',1000,'g'],['gram',1,'g'],['grams',1,'g'],['gm',1,'g'],['g',1,'g'],['گرام',1,'g'],['ml',1,'ml'],['litre',1000,'ml'],['liter',1000,'ml'],
 ['plate',1,'s'],['plates',1,'s'],['پلیٹ',1,'s'],['cup',1,'s'],['cups',1,'s'],['katori',1,'s'],['bowl',1,'s'],['کپ',1,'s'],['کٹوری',1,'s'],['piyali',1,'s'],['پیالی',1,'s'],
 ['glass',1,'s'],['glasses',1,'s'],['گلاس',1,'s'],['piece',1,'s'],['pieces',1,'s'],['pcs',1,'s'],['pc',1,'s'],['slice',1,'s'],['slices',1,'s'],['عدد',1,'s'],['ٹکڑا',1,'s'],['ٹکڑے',1,'s'],
 ['tbsp',1,'tbsp'],['tablespoon',1,'tbsp'],['chamach',1,'tbsp'],['چمچ',1,'tbsp'],['tsp',1,'tsp'],['teaspoon',1,'tsp']];
const fnorm=s=>String(s).toLowerCase().replace(/[٠-٩۰-۹]/g,d=>'0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)>=0?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]).replace(/½/g,' 0.5 ').replace(/¼/g,' 0.25 ').replace(/(\d)\s*\/\s*(\d)/g,(m,a,b)=>' '+(a/b)+' ').replace(/[.,;:!?()\-]+(?!\d)/g,' ').replace(/\s+/g,' ').trim();
const FALIAS=(()=>{const out=[];for(const f of FDB)for(const a of f.a)out.push([fnorm(a),f]);return out.sort((x,y)=>y[0].length-x[0].length)})();
/* one piece of text -> {food, qty (servings), label, v:[kcal,p,c,f]} or {unknown:text} */
function foodParseChunk(raw){
 let s=' '+fnorm(raw)+' ';if(!s.trim())return null;
 let food=null;for(const [a,f] of FALIAS){let hit=-1,len=0;for(const suf of ['','s','es']){const i=s.indexOf(' '+a+suf+' ');if(i>=0){hit=i;len=a.length+suf.length;break}}if(hit>=0){food=f;s=s.slice(0,hit)+' '+s.slice(hit+len+1);break}}
 if(!food){const t=s.trim();if(!t||/^[\d\s.]+$/.test(t))return null;return {unknown:raw.trim()}}
 let n=null;const m=s.match(/(\d+(?:\.\d+)?)/);if(m)n=+m[1];else for(const w of s.trim().split(' '))if(FNUM[w]!=null){n=(n||1)*FNUM[w]}
 let unit=null;for(const [w,mul,kind] of FUNITS){if(s.includes(' '+w+' ')||(kind==='g'&&new RegExp('\\d'+w+' ').test(s))){unit=[w,mul,kind];break}}
 let q=n==null?1:n;
 if(unit&&unit[2]==='g')q=(n||100)*unit[1]/food.g;
 else if(unit&&unit[2]==='ml')q=(n||250)*unit[1]/food.g;
 else if(unit&&unit[2]==='tbsp'&&food.u!=='tbsp')q=(n||1)*15/food.g;
 else if(unit&&unit[2]==='tsp'&&food.u!=='tsp')q=(n||1)*5/food.g;
 q=Math.max(.1,Math.min(20,Math.round(q*100)/100));
 return {food,qty:q,v:food.v.map(x=>Math.round(x*q*10)/10),water:food.water?food.water*q:0};
}
function foodParse(text){
 const parts=String(text||'').split(/\n|,|،|;|\+|\band\b|\baur\b|\bor\b|\bwith\b|\bsath\b| اور | کے ساتھ /i);
 const items=[],unknown=[];for(const p of parts){const r=foodParseChunk(p);if(!r)continue;if(r.unknown)unknown.push(r.unknown);else items.push(r)}
 const tot=[0,0,0,0];let water=0;for(const it of items){for(let i=0;i<4;i++)tot[i]+=it.v[i];water+=it.water}
 return {items,unknown,tot:tot.map(x=>Math.round(x)),water};
}
