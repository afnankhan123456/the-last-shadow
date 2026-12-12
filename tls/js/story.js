const STORY={
intro:[
"Ek waqt tha jab duniya bilkul normal thi. Har insaan ki apni parchai hoti thi. Lekin ek raat duniya ke kuch shehron mein ek ajeeb ghatna hui.",
"Raat ke 12 baje achanak saari lights band ho gayin. Kuch seconds baad lights wapas aayi, lekin ek cheez badal chuki thi.",
"Logon ki parchaiyan unke saath chalna band kar chuki thi. Kisi ki shadow deewar par khadi thi, kisi ki chhat par chal rahi thi aur kuch parchaiyan apne malik se alag hokar gayab ho gayin.",
"Us raat ko logon ne naam diya — THE BLACK HOUR.",
"Uske baad paida hui ek jagah: THE HOLLOW. Iske raaste badalte hain, kamre gayab ho jaate hain, naye darwaze khul jaate hain aur yahan rehne wali parchaiyan insaanon ko hunt karti hain.",
"Tum isi jagah aankh kholte ho. Tumhe apna naam yaad nahi. Tumhe ye bhi nahi pata ki tum yahan kaise aaye. Tumhare paas sirf ek cheez hai — tumhari shadow.",
"Lekin woh shadow bhi normal nahi hai."
],
locations:[
{id:'refinery',name:'The Rust Citadel',intro:'Zang lage minar, chain-link cages aur dhuaan ugalte towers. Yahan har kone par laal beacon jal rahi hai.',floor:0x2b2823,wall:0x3c3f43,fog:0x6e7882,amb:0.45,light:22,coinMul:1.5,extra:1,sym:true,
 flavor:['Minar ki chhat se kaali dhundh neeche utar rahi hai.','Laal beacon ki roshni mein geeli sadak par parchai dikhti hai.']},
{id:'station',name:'The Forgotten Station',intro:'Purana railway station. Train aati hai, lekin usme passengers nahi hote.',floor:0x2a2d33,wall:0x3f4452,fog:0x07080b,amb:0.3,light:20,coinMul:1,extra:0,sym:true,
 flavor:['Ek train guzri... uski khidki mein tumhari hi shadow khadi thi.','Platform par ek akeli parchai intezaar kar rahi hai.']},
{id:'carnival',name:'The Silent Carnival',intro:'Rides apne aap chalti hain. Lights jalti-bujhti hain. Clown ke chehre par shadow nahi hai.',floor:0x3a1a2e,wall:0x7a2a55,fog:0x120510,amb:0.35,light:20,coinMul:1.7,extra:1,flicker:true,
 flavor:['Coins zyada hain yahan... lekin danger bhi.','Ek clown ki hansi aayi. Uske peeche koi parchai nahi thi.']},
{id:'hospital',name:'The Empty Hospital',intro:'Patient records mil rahe hain. Har record par tumhara naam likha hai. Lekin tumhe apna naam yaad nahi.',floor:0x3b4a4a,wall:0x6a7f7c,fog:0x061010,amb:0.32,light:20,coinMul:1,extra:0,records:true,sym:true,
 flavor:['Ek stretcher khud-ba-khud chal pada.','Records ke panne hawa mein udte hain.']},
{id:'drowned',name:'The Drowned District',intro:'Paani se bhari galiyan. Kuch shadows paani ke andar chal rahi hain.',floor:0x0f2a3a,wall:0x1d4a63,fog:0x03090f,amb:0.3,light:20,coinMul:1,extra:0,reflect:true,
 flavor:['Tumhara reflection tumhari movement se alag move kar raha hai.','Paani ke neeche kuch tumhare saath chal raha hai.']},
{id:'forest',name:'The Blind Forest',intro:'Yahan lights kaam nahi karti. Apni shadow se bhi zyada khatarnak cheezon se bacho.',floor:0x0b1a0b,wall:0x153015,fog:0x010401,amb:0.07,light:8.5,coinMul:1,extra:1,
 flavor:['Andhera itna gehra hai ki apni shadow bhi dikhai nahi deti.','Patton mein koi saans le raha hai.']},
{id:'lab',name:'The Memory Lab',intro:'Machines tumhari movement record karti hain. Ek purana version tumhare jaise move karta hai.',floor:0x222233,wall:0x4a4a7a,fog:0x05050c,amb:0.3,light:20,coinMul:1,extra:0,forceCopy:true,records:true,sym:true,
 flavor:['Screen par tumhari poori movement ki recording chal rahi hai.','"Subject: repeat. Attempt: unknown."']}
],
monsters:{
 follower:{name:'The Follower',desc:'Tumhare footprints follow karta hai. Ek hi route baar-baar use karoge to ye us route par pahunch jayega.'},
 watcher:{name:'The Watcher',desc:'Jab tak tum ise dekh rahe ho, ye move nahi karta. Nazar hatate hi kareeb aa jaata hai.'},
 crawler:{name:'The Crawler',desc:'Chhoti jagahon se nikal sakta hai. Normal hiding spots mein bhi ghus jaata hai.'},
 copy:{name:'The Copy',desc:'Tumhara duplicate. Tumhari purani movements copy karta hai aur kabhi raasta block kar deta hai.'},
 collector:{name:'The Collector',desc:'Coins ki taraf attract hota hai. Jitne zyada coins loge, utna iska attention badhega.'},
 sleeper:{name:'The Sleeper',desc:'Shuru mein inactive. Galat action (daudna, coin lena) ise jaga sakta hai.'},
 titan:{name:'The Hollow Titan',desc:'Bada bhayanak monster — lambe haath aur baal. Ise marne par Diamond milta hai.'}
},
events:[
{id:'wrongdoor',name:'The Wrong Door',desc:'Darwaza kholne par location badal jaati hai'},
{id:'fakecoins',name:'The Fake Coins',desc:'Kuch coins trap hain'},
{id:'silent',name:'The Silent Room',desc:'Footsteps ki awaaz band'},
{id:'double',name:'The Double',desc:'Tumhari ek duplicate copy appear hoti hai'},
{id:'redlight',name:'The Red Light',desc:'Shadow ki movement bahut tez ho jaati hai'},
{id:'missingmap',name:'The Missing Map',desc:'Mini-map galat raasta dikhata hai'},
{id:'movingwalls',name:'The Moving Walls',desc:'Corridor ka layout badal jaata hai'},
{id:'unknownmsg',name:'The Unknown Message',desc:'Kisi unknown ka message'},
{id:'emptychase',name:'The Empty Chase',desc:'Monster dikhta nahi, bas presence mehsoos hoti hai'},
{id:'reverse',name:'The Reverse Shadow',desc:'Shadow tumhare opposite direction mein move karti hai'}
],
unknown:[
"Your shadow is not following you. It is remembering you.",
"Don't let it remember you.",
"Tum pehle bhi yahan aaye ho.",
"Coins sab asli nahi hote.",
"Jo tumhe dekh raha hai, woh tumse pehle yahan tha.",
"Agar shadow ruk jaaye, to uske peeche mat dekhna.",
"Darwaza kholna ya na kholna — raasta badal hi jayega.",
"Tumhari shadow kuch chhupa rahi hai."
],
fragments:[
{k:'personal',t:'Tumhara naam jab bhi koi bolta, shadow muh pher leti thi.'},
{k:'personal',t:'Ek purani awaaz: "Agar tum wapas aaye, to khud ko mat dhoondhna."'},
{k:'personal',t:'Ek photo ka tukda: do log, ek hi parchai.'},
{k:'personal',t:'Memory: ek corridor, ek darwaza, aur kisi ne kaha — "Dobara mat jaana."'},
{k:'personal',t:'Tumhari shadow ne ek baar tumhe bachaya tha. Tumhe yaad nahi kab.'},
{k:'personal',t:'Tumhare haath par purana nishaan hai, jaise kisi ne tumhe roka ho.'},
{k:'world',t:'The Black Hour shayad ek baar nahi, kai baar ho chuki hai.'},
{k:'world',t:'Monsters ke kapdon par insaano ke naam ki tags hain... Shayad woh pehle insaan the.'},
{k:'world',t:'The Hollow ke raaste tab badalte hain jab koi unhe yaad karne lagta hai.'},
{k:'world',t:'Kuch locations kisi ki memories se bani lagti hain.'},
{k:'world',t:'The Hollow shayad ek normal jagah nahi hai.'},
{k:'world',t:'Shadow shayad tumhara past record karti hai.'},
{k:'world',t:'Har location par ek hi symbol — jaise ek hi system ke alag kamre.'}
],
genA:['Ek band darwaza','Ek purani awaaz','Ek adhoora naam','Ek ruki hui ghadi','Ek khali kursi','Ek bujhti hui light'],
genB:['tumhe pehchanti hai.','kisi aur ki yaad hai.','pehle bhi yahan thi.','wapas aane ka intezaar kar rahi hai.','tumse kuch chhupa rahi hai.'],
symNames:['Triangle-Eye','Cross-Circle','Twin-Rings','Turned-Square','Inverted-Gate','Spiral-Arc'],
records:[
 s=>"Patient: Unknown\nStatus: Missing\nShadow: Separated\nPrevious attempts: Multiple\nSymbol: "+s,
 s=>"Patient: ______\nAdmitted: The Black Hour\nNote: Patient apna naam puchta rehta hai.\nSymbol: "+s,
 s=>"Subject: Repeat\nShadow: Following route (recorded)\nResult: Subject returns every time.\nSymbol: "+s,
 s=>"Patient: Unknown\nShadow: Separated, not lost\nNote: Shadow ne patient ko chhodne se mana kar diya.\nSymbol: "+s
],
stranger:"Tum abhi bhi samajh rahe ho ki tum zinda ho?"
};
