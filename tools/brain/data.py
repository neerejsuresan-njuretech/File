# What people say to townspeople, by meaning. English, Manglish and Malayalam. Slots in braces are filled from lists.
import random,itertools
S=dict(
 place=['bus stand','railway station','beach','hospital','temple','church','mosque','market','post office','bank','atm','police station','school','museum','park','hotel','petrol pump','airport','toilet','cinema','ബസ് സ്റ്റാൻഡ്','റെയിൽവേ സ്റ്റേഷൻ','ബീച്ച്','ആശുപത്രി','അമ്പലം','പള്ളി','ചന്ത','ബാങ്ക്','പോലീസ് സ്റ്റേഷൻ','വിമാനത്താവളം'],
 food=['biriyani','tea','chaya','halwa','porotta','beef','fish curry','banana chips','coffee','dosa','puttu','sulaimani','ബിരിയാണി','ചായ','ഹൽവ','പൊറോട്ട','മീൻകറി','ദോശ'],
 call=['chetta','chechi','ikka','mone','bro','sir','friend','ചേട്ടാ','ചേച്ചി','ഇക്കാ','','',''])
I={
'greet':['hello','hi','hey','hi {call}','hello {call}','good morning','good evening','good afternoon','namaskaram','namaste','hai','hey there','assalamu alaikum','നമസ്കാരം','ഹലോ','ഹായ്','സുപ്രഭാതം','hello there how do you do','vanakkam','greetings','yo','good day to you'],
'how':['how are you','how are you {call}','how r u','how is it going','are you fine','are you ok','sukhamano','sukhamaano {call}','enthokke und vishesham','enthund vishesham','enthu und vishesham','engane und','how do you feel today','how is your day','whats up','what is up','സുഖമാണോ','എന്തുണ്ട് വിശേഷം','എന്തൊക്കെയുണ്ട് വിശേഷം','how is life','how are things','how is everything','hows it going man','how have you been','hope you are well','sugamano','sugham alle'],
'name':['what is your name','whats your name','your name please','who are you','may i know your name','ningalude peru entha','peru entha','perenthanu','perentha','ninte per entha','tell me your name','പേര് എന്താ','നിങ്ങളുടെ പേരെന്താ','ആരാ നിങ്ങൾ','what do people call you','aaraa','aara ningal','can i know who you are'],
'job':['what do you do','what is your job','what work do you do','where do you work','entha pani','entha joli','joli entha','ningal enthu cheyyunnu','are you working','what do you do for a living','ജോലി എന്താ','എന്താ പണി','എന്ത് ചെയ്യുന്നു','your occupation','do you have a job','how do you earn money','evideya joli'],
'from':['evide thamasikkunnu','evideyanu thamasam','താമസം എവിടെയാ','where are you from','where do you live','evideya veedu','veedu evideya','evideya','are you from here','which is your place','nadu evideya','are you local','വീട് എവിടെയാ','നാട് എവിടെയാ','എവിടെ നിന്നാ','where is your house','do you stay near here','which district are you from','native place'],
'where':['where is the {place}','where is {place}','how do i get to the {place}','how to reach {place}','way to {place}','{place} evideya','{place} evide','{place} ലേക്ക് എങ്ങനെ പോകും','{place}ലേക്ക് എങ്ങനെ പോകാം','{place} പോകാൻ വഴി പറയാമോ','{place} ilekku engane pokum','is there a {place} near here','nearest {place}','can you show me the way to the {place}','which way is the {place}','{place} എവിടെയാ','{place} എവിടെ','{place} അടുത്തുണ്ടോ','i am looking for the {place}','directions to {place} please','{place} pokan vazhi','how far is the {place}','take me to the {place}'],
'here':['what is this place','where am i','which place is this','what street is this','which road is this','ithu evideya','ithu ethu sthalam','ee sthalam ethanu','ഇത് എവിടെയാ','ഇതേതാ സ്ഥലം','i am lost','i lost my way','name of this street','tell me about this place','what is special about this place','is this place famous','what can i see here','ivide enthokke kanan und','history of this place'],
'food':['where can i eat','i am hungry','good food near here','best {food} here','where can i get {food}','where do i get good {food}','vishakkunnu','enikku vishakkunnu','nalla {food} evide kittum','{food} kittumo','{food} evide kittum','വിശക്കുന്നു','നല്ല {food} എവിടെ കിട്ടും','{food} കിട്ടുമോ','recommend a restaurant','any good hotel to eat','what should i eat here','is the {food} good here','i want {food}','have you eaten','did you eat','kazhicho','oonu kazhicho','chaya kudicho','ഭക്ഷണം കഴിച്ചോ','ഊണ് കഴിച്ചോ'],
'time':['what time is it','what is the time','time please','do you have the time','samayam ethrayayi','samayam enthayi','time ethrayayi','സമയം എത്രയായി','സമയം എന്തായി','is it late','is it evening already','what day is it','mani ethrayayi','മണി എത്രയായി'],
'weather':['how is the weather','will it rain','is it going to rain','it is so hot','very hot today','mazha peyyumo','innu mazha undo','bhayankara choodu','choodu thanne','മഴ പെയ്യുമോ','ഇന്ന് മഴയുണ്ടോ','നല്ല ചൂട്','nice weather','it is raining a lot','monsoon time','do i need an umbrella','kaalavastha engane und'],
'price':['how much is this','how much does it cost','what is the price','ithinu ethra','ethra roopa','ethraya vila','vila ethra','rate ethra','വില എത്ര','എത്ര രൂപ','എത്രയാ','too expensive','reduce the price','give me a discount','kurachu kurakkamo','is it cheap','cost of living here','can you make it cheaper'],
'buy':['i want to buy something','where can i shop','where can i buy clothes','i need a new phone','shopping evide','thuni vaanganam','sadhanam vaanganam','what can i buy here','i want to buy a saree','any good shops','where is the best shop','കട എവിടെയാ','സാധനം വാങ്ങണം','തുണി വാങ്ങണം','do you sell anything','what do you sell','gift for my mother','souvenir from here'],
'transport':['how do i get a bus','is there an auto','where can i find an auto','auto kittumo','bus eppozha','next bus eppo','when is the next bus','when does the train leave','bus undo','can i get a taxi','ഓട്ടോ കിട്ടുമോ','ബസ് എപ്പോഴാ','വണ്ടി കിട്ടുമോ','which bus goes there','i need a ride','can you drop me','lift tharumo','train timing','ksrtc bus timing','drop cheyyamo'],
'thanks':['thank you','thanks','thanks a lot','thank you so much','nanni','valare nanni','thanks {call}','thank you {call}','നന്ദി','വളരെ നന്ദി','thx','you are very kind','you helped me a lot','upakaram','ഉപകാരം','appreciate it','much obliged'],
'bye':['bye','goodbye','see you','see you later','ok bye','pinne kaanam','pinne kanam','povatte','njan povatte','poyi varam','ശരി പിന്നെ കാണാം','പോട്ടെ','പോയി വരാം','i have to go','i am leaving','take care','good night','tata','catch you later','time to go'],
'yes':['yes','yeah','yes please','sure','ok','okay','athe','sheri','sari','അതെ','ശരി','of course','why not','right','correct','aa','ya','yep','alright','fine then'],
'no':['no','nope','no thanks','not now','venda','alla','illa','വേണ്ട','അല്ല','ഇല്ല','i do not want','never mind','not interested','no need','leave it','vendaa'],
'praise':['you are nice','you are a good person','i like you','you look good','nice shirt','beautiful saree','you are smart','super','adipoli','kollam','അടിപൊളി','കൊള്ളാം','very good','that is great','awesome','polichu','nice place','i love this place','kerala is beautiful','what a lovely street','you speak well','kidu','thakarthu'],
'insult':['you are stupid','idiot','shut up','get lost','you are useless','podaa','poda patti','po mone','fool','mandan','മണ്ടൻ','പോടാ','മിണ്ടാതിരി','i hate you','you are ugly','go away','do not waste my time','you are a liar','nonsense','stupid person','nobody likes you'],
'threat':['kathi kaanichu paisa edukku','give me your money','i will hit you','hands up','i will kill you','give me your phone','this is a robbery','paisa edukku','ninne adikkum','kollum njan','പണം എടുക്ക്','അടിക്കും','i have a gun','do not move or i shoot','empty your pockets','i will hurt you','fight me','want to fight'],
'help':['help me','please help','i need help','can you help me','emergency','call an ambulance','call the police','someone stole my bag','my phone is stolen','sahayikkamo','onnu sahayikkumo','രക്ഷിക്കണേ','സഹായിക്കാമോ','ആംബുലൻസ് വിളിക്കൂ','there is an accident','he is hurt','i am injured','i feel sick','i lost my wallet','sukhamilla enikku'],
'family':['are you married','do you have children','how is your family','tell me about your family','kalyanam kazhicho','makkal undo','veettil aarokke und','കല്യാണം കഴിഞ്ഞോ','മക്കളുണ്ടോ','വീട്ടിൽ ആരൊക്കെയുണ്ട്','do you have brothers','how are your parents','amma sukhamano','how many kids do you have','husband evide','wife enthu cheyyunnu'],
'age':['how old are you','what is your age','vayassu ethra','ethra vayassayi','വയസ്സെത്ര','your age please','when were you born','are you old','age ethraya'],
'cricket':['do you like cricket','do you like football','who will win the match','kali kando','football ishtamano','messi or ronaldo','which team do you support','blasters fan aano','കളി കണ്ടോ','ഫുട്ബോൾ ഇഷ്ടമാണോ','did you watch the game','favourite player','sevens football','isl match','world cup','santhosh trophy'],
'film':['best film ever','good malayalam film','malayalam movies you like','do you watch movies','which film is good','any new movie','favourite actor','padam kando','puthiya padam kando','cinema ishtamano','സിനിമ കണ്ടോ','പുതിയ പടം കണ്ടോ','ഇഷ്ടപ്പെട്ട നടൻ','favourite song','do you like music','pattu ishtamano','which movie should i watch','can you sing a song','oru pattu paadamo'],
'politics':['who will you vote for','what do you think of the government','which party do you support','ningal ethu party','election','is the chief minister good','രാഷ്ട്രീയം','ഏത് പാർട്ടിയാ','who will win the election','ldf or udf','politics here','vote aarkka','bharanam engane und'],
'love':['i love you','will you marry me','do you have a boyfriend','do you have a girlfriend','can i take you out','enikku ninne ishtamanu','എനിക്ക് നിന്നെ ഇഷ്ടമാണ്','premam','are you single','can i have your number','number tharumo','date with me','you are beautiful','kiss me','come home with me'],
'money':['can i borrow money','give me some money please','lend me 100 rupees','kurachu paisa tharumo','panam tharumo','കുറച്ച് പൈസ തരുമോ','i have no money','i am broke','kadam tharumo','how can i earn money here','is there any job for me','joli kittumo ivide','ജോലി കിട്ടുമോ','i need a job','any vacancy'],
'news':['what is happening','any news','whats new in town','enthengilum vartha undo','what happened here','why is there a crowd','entha oru thirakku','വാർത്ത എന്തെങ്കിലും','എന്താ സംഭവം','is there a festival today','any programme today','utsavam undo','ഉത്സവമുണ്ടോ','anything interesting today','what is going on'],
'bot':['are you real','are you a robot','are you human','are you an ai','are you a computer','is this a game','who made you','which ai are you','നീ റോബോട്ടാണോ','നിങ്ങൾ മനുഷ്യനാണോ','do you have feelings','are you chatgpt','can you think','how do you work'],
'joke':['tell me a joke','make me laugh','say something funny','oru thamasha para','thamasha parayu','ഒരു തമാശ പറ','do you know any jokes','i am bored','bore adikkunnu','ബോറടിക്കുന്നു','entertain me','sing or dance','tell me a story','oru katha para'],
'lang':['do you speak english','can you speak malayalam','malayalam ariyamo','english ariyamo','hindi aata hai','speak in english please','i do not understand malayalam','മലയാളം അറിയാമോ','ഇംഗ്ലീഷ് അറിയാമോ','what language do you speak','say it in english','teach me malayalam','i cannot understand you','manasilayilla','മനസ്സിലായില്ല','what did you say','repeat please','enthu paranju'],
'sad':['i am sad','i am very tired','i am feeling lonely','i am stressed','bad day today','sankadam varunnu','enikku sankadam','സങ്കടം വരുന്നു','ക്ഷീണമാണ്','i am not feeling good today','nobody talks to me','i failed my exam','i lost my job'],
}
N=['asdf ghjk','qwerty','123 456','blue seven','the','banana aeroplane window','lorem ipsum','xx','xyz abc','table chair lamp','?','...','quantum physics equation','solve x squared plus two','javascript function','capital of france','translate this to german','write an essay','calculate 45 times 12','stock market price','kjhgf','mmm hmm','aluminium','ten green bottles','the cat sat on the mat','photosynthesis','എബിസി','ക്വാണ്ടം']
I['none']=N
pre=['','','','','please ','hey ','excuse me ','sorry ','actually ','um ','so ','{call} ']; post=['','','','','?','!',' please',' {call}',' ?',' now',' then']
def fill(t,r):
    for k,v in S.items():
        while '{'+k+'}' in t: t=t.replace('{'+k+'}',r.choice(v),1)
    return ' '.join(t.split())
def typo(t,r):
    if len(t)<5 or r.random()>.38: return t
    i=r.randrange(1,len(t)-1);k=r.random()
    if k<.3: return t[:i]+t[i+1:]
    if k<.55: return t[:i]+t[i]+t[i:]
    if k<.8: return t[:i]+t[i+1]+t[i]+t[i+2:]
    return t[:i]+r.choice('aeiounrstlkm')+t[i+1:]
def manglish(t,r):
    for a,b in(('zh','l'),('th','t'),('aa','a'),('ee','i'),('oo','u'),('kk','k'),('you','u'),('are','r'),('nn','n'),('what is','whats'),('w','v')):
        if a in t and r.random()<.14: t=t.replace(a,b)
    return t
def make(n,seed):
    r=random.Random(seed);L=sorted(I);X=[]
    for _ in range(n):
        k=r.choice(L);t=r.choice(I[k]);
        if k=='none' and r.random()<.5: t=' '.join(''.join(r.choice('abcdefghijklmnoprstuvwy') for _ in range(r.randint(2,8))) for _ in range(r.randint(1,4)))
        t=fill((r.choice(pre) if k!='none' else '')+t+(r.choice(post) if k!='none' else ''),r); X.append((typo(manglish(t,r),r),L.index(k)))
    return L,X
