// The question bank. Facts that do not change with the news: Kerala, India and its constitution, science, health, trades, road rules, language.
// Arithmetic and reasoning are made up fresh for every paper. The first of the four answers is the right one; they are shuffled when asked.
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1)); export const mix = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[b[i], b[j]] = [b[j], b[i]]; } return b; };
const P = s => s.trim().split('\n').map(l => l.split('|').map(t => t.trim()));
export const BANK = {
  kerala: P(`Kerala was formed on|1 November 1956|15 August 1947|26 January 1950|1 May 1960
How many districts does Kerala have?|14|12|13|15
The longest river in Kerala|Periyar|Bharathapuzha|Pamba|Chaliyar
The highest peak in Kerala|Anamudi|Agasthyamala|Chembra|Banasura
The largest lake in Kerala|Vembanad|Ashtamudi|Sasthamkotta|Pookode
The largest natural freshwater lake in Kerala|Sasthamkotta|Vembanad|Ashtamudi|Veli
State bird of Kerala|Great hornbill|Peacock|Kingfisher|Parakeet
State animal of Kerala|Elephant|Tiger|Nilgiri tahr|Gaur
State flower of Kerala|Kanikonna|Lotus|Jasmine|Hibiscus
State tree of Kerala|Coconut palm|Teak|Banyan|Jackfruit
State fish of Kerala|Karimeen|Sardine|Mackerel|Rohu
Which gap in the Western Ghats leads to Coimbatore?|Palakkad Gap|Shencottah Gap|Goa Gap|Bhor Ghat
Silent Valley National Park is in|Palakkad|Wayanad|Idukki|Kollam
Eravikulam National Park protects the|Nilgiri tahr|Lion-tailed macaque|Rhinoceros|Barasingha
The arch dam of Kerala is at|Idukki|Malampuzha|Peechi|Neyyar
The first Chief Minister of Kerala|E. M. S. Namboodiripad|Pattom Thanu Pillai|R. Sankar|C. Achutha Menon
The Vaikom Satyagraha began in|1924|1917|1931|1942
The Temple Entry Proclamation of Travancore was made in|1936|1924|1947|1919
Who founded the SNDP Yogam in 1903?|Sree Narayana Guru|Ayyankali|Chattampi Swamikal|Mannathu Padmanabhan
Who led the Villuvandi (bullock cart) journey of 1893?|Ayyankali|K. Kelappan|Sahodaran Ayyappan|T. K. Madhavan
Who founded the Nair Service Society in 1914?|Mannathu Padmanabhan|C. Krishnan|Vakkom Moulavi|K. Kelappan
Who is called the father of modern Malayalam language?|Thunchaththu Ezhuthachan|Kunchan Nambiar|Cherusseri|Kumaran Asan
Ottamthullal was created by|Kunchan Nambiar|Ezhuthachan|Irayimman Thampi|Unnayi Warrier
Krishnagatha was written by|Cherusseri|Kunchan Nambiar|Vallathol|Ulloor
Kerala Kalamandalam was founded by|Vallathol Narayana Menon|Kumaran Asan|Ulloor|G. Sankara Kurup
The first Jnanpith Award went to|G. Sankara Kurup|Thakazhi|S. K. Pottekkatt|M. T. Vasudevan Nair
Chemmeen was written by|Thakazhi Sivasankara Pillai|Vaikom Muhammad Basheer|O. V. Vijayan|P. Kesavadev
Balyakalasakhi was written by|Vaikom Muhammad Basheer|Thakazhi|Uroob|M. T. Vasudevan Nair
Vasco da Gama landed near Kozhikode in|1498|1453|1510|1524
Marthanda Varma defeated the Dutch at Kulachal in|1741|1721|1757|1789
Who was called the Lion of Kerala?|Pazhassi Raja|Velu Thampi Dalawa|Marthanda Varma|Saktan Thampuran
The Kundara Proclamation of 1809 was made by|Velu Thampi Dalawa|Pazhassi Raja|Paliath Achan|Raja Kesavadas
Kerala's longest national highway|NH 66|NH 44|NH 85|NH 766
Kudumbashree began in|1998|1987|2005|1975
Kerala was declared fully literate in|1991|1981|2001|1978
The Nehru Trophy boat race is held on|Punnamada Lake|Ashtamudi Lake|Veli Lake|Pookode Lake
Aranmula is known for its|Metal mirrors|Handloom|Bell metal lamps|Coir
Theyyam belongs mainly to|North Malabar|The south coast|Kuttanad|The High Ranges
The first hydroelectric project in Kerala|Pallivasal|Idukki|Sholayar|Sabarigiri
The district with the longest coastline|Kannur|Alappuzha|Kasaragod|Kollam
Districts of Kerala without a coastline|Five|Three|Four|Six
Cochin International Airport is known for running on|Solar power|Wind power|Tidal power|Biogas`),
  india: P(`The Constitution of India came into force on|26 January 1950|26 November 1949|15 August 1947|30 January 1948
Who chaired the Drafting Committee?|B. R. Ambedkar|Rajendra Prasad|Jawaharlal Nehru|B. N. Rau
Which article abolishes untouchability?|Article 17|Article 14|Article 21|Article 32
The right to life and personal liberty is in|Article 21|Article 19|Article 14|Article 25
Ambedkar called this article the heart and soul of the Constitution|Article 32|Article 21|Article 368|Article 370
The right to education is in|Article 21A|Article 24|Article 45A|Article 29
Fundamental Duties were added by the|42nd Amendment|44th Amendment|73rd Amendment|86th Amendment
Panchayati Raj got constitutional status by the|73rd Amendment|42nd Amendment|61st Amendment|101st Amendment
The voting age was lowered to 18 by the|61st Amendment|42nd Amendment|52nd Amendment|73rd Amendment
Which article sets up the Union and State Public Service Commissions?|Article 315|Article 280|Article 324|Article 356
The Election Commission is set up under|Article 324|Article 280|Article 315|Article 76
The Finance Commission is set up under|Article 280|Article 324|Article 315|Article 148
Who appoints the Governor of a state?|The President|The Prime Minister|The Chief Minister|The Chief Justice
The Rajya Sabha is a|Permanent house|House dissolved every five years|House dissolved every six years|House of nominated members
Money bills can begin only in the|Lok Sabha|Rajya Sabha|Either house|Joint sitting
The first President of India|Rajendra Prasad|S. Radhakrishnan|Zakir Husain|C. Rajagopalachari
Kerala's K. R. Narayanan was the|President of India|Prime Minister|Speaker|Chief Justice
The Right to Information Act was passed in|2005|2000|2009|1996
The Dandi March took place in|1930|1920|1942|1919
The Quit India Movement began in|1942|1930|1947|1935
Jallianwala Bagh is in|Amritsar|Lahore|Delhi|Lucknow
The Indian National Congress was founded in|1885|1905|1857|1920
Who gave the slogan 'Jai Hind' its fame?|Subhas Chandra Bose|Bhagat Singh|Lala Lajpat Rai|Bal Gangadhar Tilak
The national song Vande Mataram was written by|Bankim Chandra Chatterjee|Rabindranath Tagore|Muhammad Iqbal|Sarojini Naidu
The longest river that flows within India|Ganga|Godavari|Yamuna|Krishna
The largest state by area|Rajasthan|Madhya Pradesh|Maharashtra|Uttar Pradesh
The Tropic of Cancer does not pass through|Odisha|Gujarat|Tripura|Jharkhand
Black soil is best for|Cotton|Tea|Rubber|Cardamom
The Reserve Bank of India was set up in|1935|1949|1947|1921
Banks were first nationalised in|1969|1955|1980|1991
GST came into force on 1 July|2017|2015|2016|2019
India's first satellite|Aryabhata|Rohini|INSAT-1B|Bhaskara
ISRO's main launch centre is at|Sriharikota|Thumba|Bengaluru|Balasore
Who is the father of the Indian space programme?|Vikram Sarabhai|Homi Bhabha|A. P. J. Abdul Kalam|Satish Dhawan
Consumer Protection Act in force today was passed in|2019|1986|2002|2012
The Bharatiya Nyaya Sanhita replaced the|Indian Penal Code|Evidence Act|Criminal Procedure Code|Police Act`),
  science: P(`Force equals mass times|Acceleration|Speed|Volume|Distance
The unit of electric current|Ampere|Volt|Ohm|Watt
Light travels in a second about|300,000 km|3,000 km|30,000 km|3 million km
Sound cannot travel through|A vacuum|Water|Steel|Air
pH of pure water|7|1|10|14
The gas plants take in for photosynthesis|Carbon dioxide|Oxygen|Nitrogen|Helium
The most common gas in the air|Nitrogen|Oxygen|Argon|Carbon dioxide
The powerhouse of the cell|Mitochondrion|Nucleus|Ribosome|Vacuole
The chemical symbol of iron|Fe|Ir|In|I
Common salt is|Sodium chloride|Potassium chloride|Calcium carbonate|Sodium carbonate
Baking soda is|Sodium bicarbonate|Sodium hydroxide|Calcium oxide|Magnesium sulphate
The hardest natural substance|Diamond|Quartz|Iron|Granite
The metal that is liquid at room temperature|Mercury|Sodium|Gallium arsenide|Lead
The largest organ of the human body|Skin|Liver|Lung|Brain
The largest gland in the human body|Liver|Pancreas|Thyroid|Spleen
The universal donor blood group|O negative|AB positive|A positive|B negative
Insulin is made in the|Pancreas|Liver|Kidney|Thyroid
Lack of vitamin C causes|Scurvy|Rickets|Beriberi|Night blindness
Lack of vitamin A causes|Night blindness|Scurvy|Goitre|Rickets
Lack of iodine causes|Goitre|Anaemia|Scurvy|Rickets
Bones in an adult human body|206|201|212|300
Malaria is spread by the|Female Anopheles mosquito|Male Culex mosquito|House fly|Aedes mosquito
Dengue is spread by the|Aedes mosquito|Anopheles mosquito|Sand fly|Tick
Leptospirosis spreads mostly through|Water fouled by rat urine|Cough|Mosquito bites|Touch
The planet with the most visible rings|Saturn|Mars|Venus|Mercury
The largest planet|Jupiter|Saturn|Neptune|Earth
The SI unit of power|Watt|Joule|Newton|Pascal
Energy a moving body has|Kinetic energy|Potential energy|Chemical energy|Nuclear energy
A device that turns motion into electricity|Generator|Motor|Transformer|Battery
Rusting needs|Water and oxygen|Only water|Only oxygen|Nitrogen
DNA has the shape of a|Double helix|Single ring|Flat sheet|Cube
Which lens corrects short sight?|Concave|Convex|Cylindrical|Bifocal
The smallest unit of an element|Atom|Molecule|Cell|Compound
Which blood cells fight infection?|White cells|Red cells|Platelets|Plasma cells only`),
  english: P(`Choose the correct sentence|Neither of them is ready|Neither of them are ready|Neither of them were being ready|Neither of them be ready
She has lived here ___ 2010|since|for|from|by
The opposite of 'scarce'|Plentiful|Rare|Thin|Costly
A word close in meaning to 'candid'|Frank|Sweet|Hidden|Angry
He is good ___ mathematics|at|in|on|with
One who cannot be corrected|Incorrigible|Invincible|Inaudible|Illegible
The plural of 'criterion'|Criteria|Criterions|Criterias|Criterium
'To let the cat out of the bag' means|To give away a secret|To free an animal|To shop in haste|To tell a lie
Correct spelling|Accommodation|Accomodation|Acommodation|Accommodasion
If I ___ you, I would apologise|were|was|am|be
Passive of 'He wrote a letter'|A letter was written by him|A letter is written by him|A letter has written by him|A letter wrote him
A person who speaks many languages|Polyglot|Linguaphile|Orator|Bilingual
Fill in: ___ honest man|An|A|The one|No article ever
The antonym of 'expand'|Contract|Extend|Enlarge|Explain
'Break the ice' means|Start a conversation|Win a match|End a friendship|Cool a drink
Correct spelling|Conscience|Consience|Conscence|Concience
Reported speech: She said, 'I am tired'|She said that she was tired|She said that I am tired|She said that she is being tired|She says she tired
I look forward to ___ you|meeting|meet|met|have met
Collective noun: a ___ of lions|pride|flock|swarm|school
Few and ___ between|far|less|rare|wide`),
  malayalam: P(`'സൂര്യൻ' എന്നതിന്റെ പര്യായം|ആദിത്യൻ|ഇന്ദു|അനിലൻ|വാരിധി
'ജലം' എന്നതിന്റെ പര്യായം|വാരി|അഗ്നി|അനിലൻ|ധര
'ഉയർച്ച' യുടെ വിപരീതപദം|താഴ്ച|വളർച്ച|നേട്ടം|മേന്മ
ശരിയായ പദം ഏത്?|അധ്യാപകൻ|അദ്യാപകൻ|അധ്യാബകൻ|അദ്ധ്യാപഗൻ
'മഴക്കാലം' പിരിച്ചെഴുതുമ്പോൾ|മഴ + കാലം|മഴക് + കാലം|മ + ഴക്കാലം|മഴക്ക + ലം
'ആനവാൽ മോതിരം' എന്നതിൽ മോതിരം ഒരു|ആഭരണം|മൃഗം|പക്ഷി|വൃക്ഷം
'കരിമ്പിൻ' എന്നതിലെ അടിസ്ഥാന പദം|കരിമ്പ്|കരി|കമ്പ്|മ്പിൻ
'ധീരൻ' എന്നതിന്റെ സ്ത്രീലിംഗം|ധീര|ധീരത്തി|ധീരിണിക|ധീരൻമ
'രമണൻ' എഴുതിയത്|ചങ്ങമ്പുഴ|വള്ളത്തോൾ|ഉള്ളൂർ|വയലാർ
'വീണപൂവ്' എഴുതിയത്|കുമാരനാശാൻ|ചങ്ങമ്പുഴ|ജി. ശങ്കരക്കുറുപ്പ്|ഇടശ്ശേരി`),
  office: P(`A public asks for a certificate you cannot issue. You should|Tell them which office can, and note it down|Ask them to come tomorrow|Say nothing|Send them away
A file must be kept in order by its|File number and date|Colour|Weight|Size
Under the RTI Act a reply is normally due within|30 days|7 days|90 days|One year
Someone offers money to speed up a file|Refuse and report it|Take half|Take it and tell nobody|Ask for more
An urgent note from the head of office goes to the top of the|Pending files|Recycle bin|Lunch list|Notice board only
MS Excel is used mainly for|Calculations in tables|Drawing cartoons|Playing music|Sending letters by post
Ctrl + Z does|Undo|Save|Print|Close
A copy of a mail to someone without others seeing goes in|Bcc|Cc|Subject|Signature
The register of letters received is the|Inward register|Cash book|Muster roll|Stock book
Attendance is marked in the|Muster roll|Cash book|Log book|Despatch register
A mistake in a register should be|Struck out once and initialled|Rubbed out|Torn off|Hidden with ink
The software Kerala offices use for files|e-Office|Photoshop|AutoCAD|WhatsApp`),
  tech: P(`The safest place for a password|A password manager|A text file|A sticky note|An email to yourself
Least privilege means|Only the access a job needs|No access at all|Everybody is an administrator|Access for one day
MFA adds|A second proof of who you are|A longer user name|A faster sign-in|More storage
Phishing is|Tricking people into giving secrets|A kind of firewall|A backup method|A fishing game
A leaver's account should be|Disabled the same day|Kept for a year|Shared with the team|Renamed
HTTPS protects data|On its way over the network|Printed on paper|Inside your head|On a lost USB stick
1 byte is|8 bits|4 bits|16 bits|10 bits
RAM is|Working memory|Permanent storage|A printer|A cable
The brain of the computer|CPU|Monitor|Keyboard|Fan
An IP address identifies a|Device on a network|Person by law|File on a disk|Keyboard key
SQL is used to work with|Databases|Pictures|Sound|Printers
A user says 'the internet is down'. First|Ask what they see and check one other device|Reinstall Windows|Buy a new router|Close the ticket
Backups are useful only if you|Test restoring them|Hide them|Name them well|Print them
Which one is an operating system?|Linux|Chrome|Excel|Google
DNS turns names into|IP addresses|Passwords|Pictures|Emails`),
  bank: P(`Money kept for a fixed time at a fixed rate is a|Fixed deposit|Current account|Overdraft|Cheque
KYC stands for|Know Your Customer|Keep Your Cash|Know Your Credit|Key Yearly Charges
The rate at which RBI lends to banks for a short time|Repo rate|Base rate|Prime rate|Coupon rate
A cheque is valid from its date for|Three months|Six months|One year|One month
NEFT is used for|Sending money between accounts|Buying gold|Opening lockers|Printing notes
Assets equal liabilities plus|Capital|Sales|Drawings|Expenses
Somebody phones asking a customer for an OTP. The bank|Never asks for it|Asks once a year|Asks at night|Asks if they forget
UPI was developed by|NPCI|SEBI|LIC|NABARD
Deposits are insured by DICGC up to|₹5 lakh|₹1 lakh|₹50,000|₹1 crore
A loan against a house is a|Mortgage|Bill|Draft|Bond
The regulator of the share market|SEBI|RBI|IRDAI|TRAI
IFSC has how many characters?|11|8|15|6
A two-line crossing on a cheque means|Pay into an account only|Pay cash at once|It is cancelled|It is a gift
Every debit has a|Credit|Loan|Tax|Fine`),
  teach: P(`The zone of proximal development was described by|Vygotsky|Piaget|Skinner|Pavlov
Stages of cognitive development were described by|Piaget|Vygotsky|Thorndike|Bruner
A child learns best when|Active and curious|Afraid|Silent all day|Copying only
Continuous evaluation helps to|Find and fix gaps early|Punish the weak|Rank families|Fill registers
A child with dyslexia finds it hard to|Read|Walk|Hear|See colours
Multiple intelligences is the idea of|Howard Gardner|Sigmund Freud|John Dewey|Maria Montessori
Learning by doing was championed by|John Dewey|Pavlov|Plato|Herbart
The Right to Education Act covers ages|6 to 14|3 to 18|5 to 10|10 to 18
Corporal punishment in schools is|Banned|Allowed once a day|Left to parents|Allowed with a small stick
Two students answer differently. A good teacher|Asks each to explain|Scolds one|Ignores both|Ends the class
A lesson plan begins with the|Learning outcomes|Holiday list|Exam marks|Seating chart
Reinforcement in learning is linked to|Skinner|Piaget|Vygotsky|Gandhi`),
  health: P(`Normal body temperature is about|37 °C|32 °C|40 °C|35 °C
Normal adult pulse at rest|60 to 100 a minute|20 to 40 a minute|120 to 160 a minute|100 to 140 a minute
The first step before touching a patient|Clean your hands|Take a photo|Call the family|Write the bill
A blood pressure cuff goes on the|Upper arm|Ankle first|Neck|Wrist only
CPR for an adult: pushes a minute|100 to 120|40 to 60|160 to 200|10 to 20
The ambulance number in Kerala|108|100|101|139
A used needle goes into a|Puncture-proof sharps box|Dustbin|Pocket|Sink
Which part pumps blood?|Heart|Liver|Lung|Kidney
Oxygen is carried by|Haemoglobin|Insulin|Platelets|Bile
A sudden drooping face and slurred speech may be a|Stroke|Cold|Sprain|Toothache
ORS is given for|Loss of fluid in diarrhoea|Broken bones|Short sight|Hair fall
BCG vaccine protects against|Tuberculosis|Polio|Measles|Tetanus
A burn should first be|Cooled under running water|Rubbed with toothpaste|Covered in oil|Left alone
The study of the heart|Cardiology|Neurology|Dermatology|Nephrology
Snake bite: the right thing|Keep still and go to hospital|Cut the wound|Suck the poison|Tie tight ropes
The outer layer of the skin|Epidermis|Dermis|Cornea|Cortex
Which patient is seen first in casualty?|The one who cannot breathe|The one who came first|The loudest|The youngest always
The kidneys make|Urine|Bile|Insulin|Saliva`),
  road: P(`In India we drive on the|Left|Right|Middle|Either side
A round sign with a red border gives|An order you must follow|Advice|Information only|Directions to a town
A triangular sign gives|A warning|An order|Parking rates|A town's name
A steady yellow light means|Stop if you safely can|Speed up|Turn right|Sound the horn
Overtake on the|Right|Left|Footpath|Curve
On a narrow hill road, give way to the vehicle|Going up|Going down|That is bigger|That is louder
Near a hospital you must not|Sound the horn|Slow down|Use mirrors|Use the clutch
An ambulance behind you with its siren on|Move left and let it pass|Race it|Stop in the middle|Ignore it
The zebra crossing belongs first to|People on foot|Buses|Two-wheelers|Lorries
A double yellow line in the centre|Must not be crossed|May be crossed to park|Is for buses|Is a cycle track
Helmets are needed by|Rider and pillion|Rider only|Pillion only|Nobody in town
Drunk driving can cost you|Fine, jail and the licence|A warning letter|Nothing the first time|A new licence
Papers to carry|Licence, RC, insurance, PUC|Passport and ration card|School certificate|Electricity bill
In fog use|Low beam|High beam|Hazard lights and speed|No lights
Before turning you should|Signal and check the mirror|Sound the horn twice|Close your eyes|Speed up
Parking is not allowed|On a bridge|In a car park|At home|In a marked bay
At an unmanned level crossing|Stop, look both ways, then cross|Drive on fast|Follow the car in front|Sound the horn and go
A tyre bursts at speed|Hold the wheel and slow gently|Brake hard|Jump out|Turn sharply`),
  trade: P(`Before working on a line you must|Switch off, lock and test it dead|Wear a watch|Wet your hands|Ask a friend to hold it
The earth wire is|Green|Red|Black|Blue
A fuse protects against|Too much current|Low light|Noise|Dust
Resistance is measured in|Ohms|Volts|Watts|Amps
Home supply in India is about|230 V, 50 Hz|110 V, 60 Hz|12 V|440 V, 60 Hz
Volts times amps gives|Watts|Ohms|Hertz|Farads
Somebody is stuck to a live wire|Cut the power first|Pull them by hand|Pour water|Run away
An MCB is a|Small circuit breaker|Meter|Lamp|Motor
A multimeter reads current when joined in|Series|Parallel|Reverse|A loop of rope
The tool to tighten bolts to a set force|Torque wrench|Hammer|Chisel|Pliers
Engine oil is there to|Cut friction|Cool the brakes|Clean glass|Fill tyres
Brakes that feel spongy usually have|Air in the line|Too much petrol|A flat battery|A loose seat
A four-stroke engine fires once every|Two turns|One turn|Four turns|Half turn
A transformer changes|Voltage|Direct current to light|Frequency|Weight`),
  law: P(`The police helpline in India|112|108|1098|139
The child helpline|1098|112|101|181
The women helpline|181|139|108|1930
Cyber fraud should be reported to|1930|101|1098|1551
An arrested person must be brought before a magistrate within|24 hours|7 days|48 hours|One month
Article 22 protects people who are|Arrested|Married|Voting|Travelling abroad
An FIR is a|First Information Report|Final Inquiry Record|Fine Issue Receipt|Fast Inquiry Request
A woman may normally be arrested at night only with|A magistrate's order and a woman officer|Two witnesses|Her employer's leave|A press note
A zero FIR can be filed at|Any police station|Only the nearest one|Only a court|Only online
At a crime scene the first officer should|Keep people out and save life first|Take souvenirs|Clean the floor|Post a photo
Someone who cannot pay for a lawyer gets|Free legal aid|No trial|A fine|A foreign lawyer
The police chief of a district is the|District Police Chief (SP)|Tahsildar|Collector|Village Officer`),
  aptitude: [], maths: [],
  rail: P(`Rail passengers' helpline|139|112|108|1930
A red signal means|Stop dead|Go slow|Go|Whistle
The gauge of most Indian railways|1,676 mm|1,435 mm|1,000 mm|762 mm
The headquarters of Southern Railway|Chennai|Thiruvananthapuram|Bengaluru|Secunderabad
A passenger has fallen near the track|Stop trains and call for help|Announce the next train|Wait|Sell a ticket
The first Indian passenger train ran in 1853 from Bombay to|Thane|Pune|Surat|Nashik
PNR stands for|Passenger Name Record|Personal Number Row|Platform Notice Report|Public Network Rail
The first railway line in Kerala ran between|Tirur and Beypore|Kochi and Aluva|Kollam and Punalur|Kannur and Mangaluru`)
};
// written papers of the big examinations: choose the best plan of an answer
export const MAINS = P(`A hill village is cut off by a landslide at night. Your first order|Rescue teams and warning to nearby homes, then shelter and supplies|Call a press meeting|Wait for daylight to begin planning|Ask for a report in a week
A quarry gives 300 jobs but cracks houses close by|Stop blasting, study it independently, plan work and safety together|Close the file|Let the owner decide|Allow it at night only
Best opening for an essay on 'Development without displacement'|A definition, one real case, and the question it raises|A film song|A list of dates|A personal quarrel
Your senior asks you to sign a false report|Refuse in writing and record the facts|Sign and complain later|Take leave|Sign with a small signature
Two groups want the same ground for a festival|Hear both, settle turns in writing, plan crowd safety|Favour the bigger group|Ban both for ever|Toss a coin
Paddy fields are being filled for buildings|Apply the wetland law, map the fields, support farmers|Ignore it as progress|Fine the farmers|Sell the rest
The best evidence for a policy answer|Data, a committee's finding and a field example|A rumour|A forwarded message|One friend's view
Water is short in summer though rain is heavy|Recharge, storage and fair sharing by ward|Pray for rain|Tankers for a few|Dig without a survey
How should an answer of 250 words be built?|Short opening, headed points, balanced end|One long paragraph|Only bullet words|A poem
Ageing people live alone in many houses|Neighbourhood care teams, day homes, visiting nurses|Leave it to families|Move them to towns|Do a survey every ten years
A viral message blames one community for a theft|Check, deny it with facts, act against the sender, reassure all|Share it to warn people|Wait for it to cool|Shut the internet for a month
Local bodies matter in Kerala because|Plans, money and work are decided near the people|They look good|They cost less paper|They replace courts
A fishing harbour and a turtle beach share a shore|Seasonal limits agreed with fishers and scientists|Close the harbour|Move the turtles|Do nothing
What makes a good public service?|Easy to reach, fair, quick and answerable|Tall buildings|Many forms|Long queues`);
// interview: the answers with the marks the board gives, out of ten
export const BOARD = [
  ['Why do you want this post?', ['To serve well in work I have prepared for', 10], ['It is a steady job, and I will do it properly', 7], ['My family wants it', 3], ['For the power', 0]],
  ['Tell us about a failure.', ['I failed, found out why, and changed how I worked', 10], ['I was unlucky', 3], ['I never fail', 0], ['Others let me down', 1]],
  ['A crowd is angry at your counter.', ['Listen, explain the wait, and open a token line', 10], ['Call the police at once', 3], ['Close the counter', 0], ['Serve the loudest', 1]],
  ['You do not know an answer now.', ['I say so, and say how I would find out', 10], ['I guess with confidence', 2], ['I change the subject', 1], ['I stay silent', 3]],
  ['Your friend asks for a favour at work.', ['Treat him like everybody else', 10], ['Help him this once', 1], ['Ask a colleague to do it', 0], ['Tell him to come after hours', 1]],
  ['What would you change in your home town?', ['One thing, with a plan and a cost', 10], ['Everything', 2], ['Nothing at all', 3], ['The people', 0]],
  ['How do you keep up under pressure?', ['Order the work, share it, and rest enough', 10], ['I work without sleep', 3], ['I leave it for tomorrow', 0], ['I get angry but finish', 2]],
  ['An order is unfair but lawful.', ['Carry it out and put my objection in writing', 10], ['Quietly ignore it', 2], ['Tell the newspapers', 1], ['Resign the same day', 3]]
];
const near = (a, k = 4) => { const s = new Set([a]); while (s.size < 4) { const d = Math.max(1, Math.round(Math.abs(a) * .12)); const v = a + pick([-1, 1]) * int(1, Math.max(3, d * 2)); if (v > 0) s.add(v); } return [...s]; }, q4 = (q, a, f = x => String(x)) => [q, ...near(a).map(f)], rs = x => '₹' + x.toLocaleString('en-IN');
const SUMS = [
  () => { const p = pick([5, 10, 12, 15, 20, 25, 30, 40]), n = pick([200, 240, 400, 500, 600, 800, 1200]); return q4(`${p}% of ${n}`, p * n / 100); }, () => { const a = int(12, 48), n = int(4, 6), L = Array.from({ length: n - 1 }, () => a + int(-9, 9)); const l = a * n - L.reduce((x, y) => x + y, 0); return l > 0 ? q4(`The average of ${[...L, l].join(', ')}`, a) : SUMS[0](); },
  () => { const p = pick([2000, 5000, 8000, 10000]), r = pick([5, 6, 8, 10]), t = int(2, 4); return q4(`Simple interest on ${rs(p)} at ${r}% a year for ${t} years`, p * r * t / 100, rs); }, () => { const v = pick([36, 45, 54, 60, 72]), h = pick([2, 3, 4]); return q4(`A bus runs at ${v} km/h for ${h} hours. How far?`, v * h, x => x + ' km'); },
  () => { const c = pick([200, 400, 500, 800]), g = pick([10, 15, 20, 25]); return q4(`Bought for ${rs(c)}, sold at ${g}% profit. Selling price?`, c * (100 + g) / 100, rs); }, () => { const n = int(11, 29); return q4(`The square of ${n}`, n * n); }, () => { const n = int(11, 32); return q4(`√${n * n}`, n); },
  () => { const a = int(3, 9), b = int(2, 5), c = a * b; const m = pick([6, 8, 10, 12]); return q4(`${m} workers finish a job in ${c} days. How long do ${m * b} workers need?`, a, x => x + ' days'); }, () => { const g = int(3, 12), [a, b] = pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5]]); return q4(`The LCM of ${g * a} and ${g * b}`, g * a * b); }, () => { const g = int(3, 14), [a, b] = pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5]]); return q4(`The HCF of ${g * a} and ${g * b}`, g); },
  () => { const [a, b] = pick([[2, 3], [3, 5], [1, 4], [3, 4]]), k = int(20, 90); return q4(`Share ${rs((a + b) * k)} in the ratio ${a} : ${b}. The larger share?`, Math.max(a, b) * k, rs); }, () => { const x = int(3, 15), m = int(2, 7), c = int(2, 20); return q4(`${m}x + ${c} = ${m * x + c}. x is`, x); } ];
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], sh = (w, k) => [...w].map(c => AZ[(AZ.indexOf(c) + k + 26) % 26]).join('');
const WITS = [
  () => { const a = int(2, 9), d = int(3, 9); return q4(`${[0, 1, 2, 3].map(i => a + d * i).join(', ')}, ?`, a + d * 4); }, () => { const a = int(1, 4), r = pick([2, 3]); return q4(`${[0, 1, 2, 3].map(i => a * r ** i).join(', ')}, ?`, a * r ** 4); }, () => { const s = int(2, 7); return q4(`${[0, 1, 2, 3].map(i => (s + i) ** 2).join(', ')}, ?`, (s + 4) ** 2); },
  () => { const w = pick(['RIVER', 'PADDY', 'COCO', 'TEAK', 'BOAT']), v = pick(['LAMP', 'ROAD', 'TRAIN', 'MANGO']), k = pick([1, 2, 3]); return [`If ${w} is written ${sh(w, k)}, then ${v} is`, sh(v, k), sh(v, k + 1), sh(v, -k), sh(v, k + 2)]; }, () => { const d = int(0, 6), n = int(9, 60), r = (d + n) % 7; return [`Today is ${DAYS[d]}. After ${n} days it is`, DAYS[r], DAYS[(r + 1) % 7], DAYS[(r + 3) % 7], DAYS[(r + 5) % 7]]; },
  () => pick([['You face north, turn right, then right again. You face', 'South', 'North', 'East', 'West'], ['You face east and turn left twice. You face', 'West', 'East', 'North', 'South'], ['Odd one out', 'Carrot', 'Mango', 'Banana', 'Jackfruit'], ['Odd one out', 'Lamp', 'Sparrow', 'Crow', 'Parrot'], ['Doctor is to hospital as teacher is to', 'School', 'Court', 'Garage', 'Bank'], ['Book is to read as food is to', 'Eat', 'Cook house', 'Plate', 'Salt'], ['Anil is taller than Binu. Binu is taller than Chitra. The shortest is', 'Chitra', 'Anil', 'Binu', 'Cannot be told'], ['Pointing to a man, Rema says, “His mother is my mother’s only daughter.” Rema is his', 'Mother', 'Sister', 'Aunt', 'Grandmother']]),
  () => { const h = pick([3, 6, 9]), a = { 3: 90, 6: 180, 9: 90 }[h]; return [`The angle between the hands at ${h} o’clock`, a + '°', (a === 90 ? 60 : 150) + '°', (a === 90 ? 120 : 90) + '°', '45°']; }, () => { const n = int(20, 48), l = int(4, 15); return q4(`In a row of ${n}, you are ${l}th from the left. From the right you are`, n - l + 1, x => x + 'th'); } ];
// a fresh paper: so many questions, taken in turn from the subjects
export function paper(subjects, n, seen = new Set()) { const bag = {}, out = [], used = new Set(); for (let i = 0; out.length < n && i < n * 6; i++) { const s = subjects[i % subjects.length]; let q; if (s === 'maths' || s === 'aptitude') q = pick(s === 'maths' ? SUMS : WITS)(); else { bag[s] ||= mix(s === 'mains' ? MAINS : BANK[s]); q = bag[s].pop(); } if (!q || used.has(q[0])) continue; used.add(q[0]); out.push({ s, q: q[0], a: q[1], o: mix(q.slice(1, 5)) }); } return out; }
export const SUBJECT = { kerala: 'Kerala', india: 'India and the Constitution', science: 'Science', english: 'English', malayalam: 'Malayalam', office: 'Office work', tech: 'Computers', bank: 'Banking', teach: 'Teaching', health: 'Health', road: 'Road rules', trade: 'Trade theory', law: 'Law and safety', aptitude: 'Reasoning', maths: 'Arithmetic', rail: 'Railways', mains: 'Written paper' };
// one small lesson: three facts of a subject, and a question on one of them
export function lesson(s) { if (s === 'maths' || s === 'aptitude') { const L = Array.from({ length: 3 }, () => pick(s === 'maths' ? SUMS : WITS)()); return { facts: L.slice(0, 2).map(q => [q[0], q[1]]), q: { s, q: L[2][0], a: L[2][1], o: mix(L[2].slice(1, 5)) } }; } const L = mix(s === 'mains' ? MAINS : BANK[s]).slice(0, 3), q = pick(L); return { facts: L.map(q => [q[0], q[1]]), q: { s, q: q[0], a: q[1], o: mix(q.slice(1, 5)) } }; }
