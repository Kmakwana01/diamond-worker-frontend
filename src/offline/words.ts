import i18n from "../utils/i18n";
import es from "../locales/offline-es.json";
import fr from "../locales/offline-fr.json";
const strings = `
Suggested from your phone region. Check before saving work.|તમારા ફોનના વિસ્તાર મુજબ સૂચવ્યું છે. કામ સાચવતા પહેલાં તપાસો.|आपके फ़ोन के क्षेत्र के अनुसार सुझाया गया है। काम सहेजने से पहले जाँच लें।
Choose your currency before saving work.|કામ સાચવતા પહેલાં તમારું ચલણ પસંદ કરો.|काम सहेजने से पहले अपनी मुद्रा चुनें।
Saved currency for this diary.|આ ડાયરી માટે સાચવેલું ચલણ.|इस डायरी के लिए सहेजी गई मुद्रा।
Currency cannot change after entries are saved. A new currency does not convert old amounts.|કામની નોંધો સાચવ્યા પછી ચલણ બદલી શકાતું નથી. નવું ચલણ જૂની રકમ બદલતું નથી.|काम की प्रविष्टियाँ सहेजने के बाद मुद्रा नहीं बदल सकती। नई मुद्रा पुरानी रकम नहीं बदलती।
Currency code|ચલણ કોડ|मुद्रा कोड
Enter a valid three-letter currency code.|માન્ય ત્રણ અક્ષરનો ચલણ કોડ લખો.|मान्य तीन अक्षरों वाला मुद्रा कोड लिखें।
Auto uses a supported phone language. Other languages use English for now.|આપમેળે ફોનની ઉપલબ્ધ ભાષા વાપરે છે. બીજી ભાષાઓમાં હમણાં અંગ્રેજી દેખાશે.|अपने आप फ़ोन की उपलब्ध भाषा चुनी जाती है। अन्य भाषाओं में अभी अंग्रेज़ी दिखेगी।
Phone language|ફોનની ભાષા|फ़ोन की भाषा
Change|બદલો|बदलें
Card|કાર્ડ|कार्ड
Mobile money|મોબાઇલ મની|मोबाइल मनी
No reward ad is available right now. Please try again later.|હાલમાં રિવોર્ડ જાહેરાત ઉપલબ્ધ નથી. પછી ફરી પ્રયત્ન કરો.|अभी रिवॉर्ड विज्ञापन उपलब्ध नहीं है। कृपया बाद में प्रयास करें।
Checking saved reward…|સાચવેલું રિવોર્ડ તપાસી રહ્યા છીએ…|सहेजा गया रिवॉर्ड जाँच रहे हैं…
Preparing reward ads…|રિવોર્ડ જાહેરાતો તૈયાર થઈ રહી છે…|रिवॉर्ड विज्ञापन तैयार हो रहे हैं…
Try again shortly|થોડી વારમાં ફરી પ્રયત્ન કરો|थोड़ी देर में फिर प्रयास करें
Enable reward ads|રિવોર્ડ જાહેરાતો ચાલુ કરો|रिवॉर्ड विज्ञापन चालू करें
Retry in|ફરી પ્રયત્ન કરો|फिर प्रयास करें
seconds|સેકન્ડ|सेकंड
Done reviewing|સમીક્ષા પૂર્ણ|समीक्षा पूरी
Ad-free hour|જાહેરાત વિના એક કલાક|एक घंटा बिना विज्ञापन
Ads paused until|જાહેરાતો આ સમય સુધી બંધ|इस समय तक विज्ञापन बंद
Complete one optional rewarded ad to pause banner and full-screen ads for one hour.|બેનર અને પૂર્ણ-સ્ક્રીન જાહેરાતો એક કલાક માટે બંધ કરવા એક વૈકલ્પિક રિવોર્ડ જાહેરાત પૂર્ણ કરો.|बैनर और पूर्ण-स्क्रीन विज्ञापन एक घंटे बंद करने के लिए एक वैकल्पिक रिवॉर्ड विज्ञापन पूरा करें।
Watch an ad for 1 ad-free hour|એક કલાક જાહેરાત વગર માટે જાહેરાત જુઓ|एक घंटा बिना विज्ञापन के लिए विज्ञापन देखें
Loading ad…|જાહેરાત લોડ થઈ રહી છે…|विज्ञापन लोड हो रहा है…
Load reward ad|રિવોર્ડ જાહેરાત લોડ કરો|रिवॉर्ड विज्ञापन लोड करें
Ad unavailable. Try again later.|જાહેરાત ઉપલબ્ધ નથી. પછી ફરી પ્રયત્ન કરો.|विज्ञापन उपलब्ध नहीं है। बाद में प्रयास करें।
Ads depend on availability. Your diary stays free to use.|જાહેરાતો ઉપલબ્ધતા પર આધારિત છે. તમારી ડાયરી મફત જ રહે છે.|विज्ञापन उपलब्धता पर निर्भर हैं। आपकी डायरी मुफ़्त रहती है।
Advertisement|જાહેરાત|विज्ञापन
Ad privacy choices|જાહેરાત ગોપનીયતા પસંદગીઓ|विज्ञापन की निजता के विकल्प
Checking PIN…|પિન તપાસી રહ્યા છીએ…|पिन जाँचा जा रहा है…
Use 6–12 digits for your PIN.|તમારા પિન માટે 6–12 અંકો વાપરો.|अपने पिन के लिए 6–12 अंक इस्तेमाल करें।
PIN (6–12)|પિન (6–12)|पिन (6–12)
The PINs do not match.|બંને પિન સરખા નથી.|दोनों पिन मेल नहीं खाते।
Set up a screen lock in Android Settings first.|પહેલાં Android સેટિંગ્સમાં સ્ક્રીન લૉક સેટ કરો.|पहले Android सेटिंग्स में स्क्रीन लॉक सेट करें।
Sun|રવિ|रवि
Mon|સોમ|सोम
Tue|મંગળ|मंगल
Wed|બુધ|बुध
Thu|ગુરુ|गुरु
Fri|શુક્ર|शुक्र
Sat|શનિ|शनि
Previous copy|પાછલી નકલ|पिछली प्रति
Box|બોક્સ|डिब्बा
Packet|પેકેટ|पैकेट
Trip|ફેરો|चक्कर
Terms|શરતો|शर्तें
On|ચાલુ|चालू
Off|બંધ|बंद
Save PDF|PDF સાચવો|PDF सहेजें
Blank password saves readable data. Minimum 8 characters for encryption.|પાસવર્ડ વિના માહિતી વાંચી શકાશે. સુરક્ષા માટે ઓછામાં ઓછા ૮ અક્ષર.|खाली पासवर्ड से डेटा खुला रहेगा। सुरक्षा के लिए कम से कम 8 अक्षर रखें।
Device lock limits access. The database is not encrypted.|ફોન લૉક પ્રવેશ રોકે છે. ડેટાબેઝ એન્ક્રિપ્ટેડ નથી.|फ़ोन लॉक पहुँच रोकता है। डेटाबेस एन्क्रिप्टेड नहीं है।
Use device authentication to change or recover your PIN.|PIN બદલવા કે પાછો મેળવવા ફોન લૉકનો ઉપયોગ કરો.|PIN बदलने या वापस पाने के लिए फ़ोन लॉक का उपयोग करें।
Cutting|કટિંગ|कटिंग
Polishing|પોલિશિંગ|पॉलिशिंग
Furniture|ફર્નિચર|फ़र्नीचर
Repair|સમારકામ|मरम्मत
Assembly|જોડાણ|असेंबली
Maintenance|જાળવણી|रखरखाव
Emergency|તાત્કાલિક|आपातकाल
PipelineWork|પાઇપલાઇન|पाइपलाइन
BathroomFitting|બાથરૂમ ફિટિંગ|बाथरूम फिटिंग
MotorWork|મોટરનું કામ|मोटर का काम
Helper|મદદનીશ|सहायक
Contractor|ઠેકેદાર|ठेकेदार
Home|હોમ|होम
Diary|ડાયરી|डायरी
Payments|ચુકવણીઓ|भुगतान
Reports|અહેવાલ|रिपोर्ट
Settings|સેટિંગ્સ|सेटिंग्स
Add|ઉમેરો|जोड़ें
Work|કામ|काम
Payment|ચુકવણી|भुगतान
Attendance|હાજરી|हाज़िरी
Expense|ખર્ચ|खर्च
Bonus|બોનસ|बोनस
Deduction|કપાત|कटौती
Opening|શરૂઆતની બાકી|शुरुआती शेष
Diamond|હીરા|हीरा
Textile|કાપડ|कपड़ा
Factory|ફેક્ટરી|फैक्ट्री
Construction|બાંધકામ|निर्माण
Mason|કડિયો|राजमिस्त्री
Labourer|દાડિયા|मज़दूर
Carpenter|સુથાર|बढ़ई
Plumber|પ્લમ્બર|प्लंबर
Electrician|ઇલેક્ટ્રિશિયન|इलेक्ट्रीशियन
Painter|રંગકામ|पेंटर
Driver|ડ્રાઇવર|ड्राइवर
Tailor|દરજી|दर्जी
Mechanic|મિકેનિક|मैकेनिक
Agriculture|ખેતી|खेती
Delivery|ડિલિવરી|डिलीवरी
Shop|દુકાન|दुकान
Employee|કર્મચારી|कर्मचारी
Freelancer|ફ્રીલાન્સર|फ्रीलांसर
Other|અન્ય|अन्य
Custom|પોતાનું|अपना
Piece|નંગ|नग
Day|દિવસ|दिन
Hour|કલાક|घंटा
Job|કામ દીઠ|प्रति काम
Unit|એકમ|इकाई
Salary|માસિક પગાર|मासिक वेतन
Fixed|નિશ્ચિત|निश्चित
Calendar days|મહિનાના દિવસો|महीने के दिन
Scheduled days|કામના દિવસો|कार्य दिवस
Present|હાજર|उपस्थित
Half|અડધો દિવસ|आधा दिन
Absent|ગેરહાજર|अनुपस्थित
Paid leave|પગારી રજા|सवेतन छुट्टी
Unpaid leave|બિનપગારી રજા|अवैतनिक छुट्टी
Holiday|રજા|छुट्टी
Weekly off|સાપ્તાહિક રજા|साप्ताहिक छुट्टी
Advance|એડવાન્સ|अग्रिम
Partial|આંશિક|आंशिक
Settlement|પગાર હિસાબ|वेतन निपटान
Cash|રોકડ|नकद
Bank|બેંક|बैंक
Cheque|ચેક|चेक
Language|ભાષા|भाषा
Your work, in one place|તમારા કામનો બધો હિસાબ|आपके काम का पूरा हिसाब
Track earnings and payments offline|ઇન્ટરનેટ વિના કમાણી અને ચુકવણી નોંધો|बिना इंटरनेट कमाई और भुगतान लिखें
Step|પગલું|कदम
Choose your language|તમારી ભાષા પસંદ કરો|अपनी भाषा चुनें
Start in four easy steps. You can change these choices later.|ચાર સરળ પગલાંથી શરૂ કરો. આ પસંદગીઓ પછી બદલી શકશો.|चार आसान कदमों में शुरू करें। ये विकल्प बाद में बदल सकते हैं।
What work do you do? Choose one.|તમે કયું કામ કરો છો? એક પસંદ કરો.|आप क्या काम करते हैं? एक चुनें।
No matching work. Clear search to see all work types.|કામ મળ્યું નથી. બધાં કામ જોવા માટે શોધ ખાલી કરો.|काम नहीं मिला। सभी काम देखने के लिए खोज खाली करें।
Show all work types|બધાં કામ જુઓ|सभी काम देखें
Choose how your pay is calculated.|તમને કઈ રીતે પૈસા મળે છે તે પસંદ કરો.|आपको पैसे कैसे मिलते हैं, चुनें।
Paid for each piece you finish.|દરેક તૈયાર કરેલા પીસના પૈસા મળે છે.|हर तैयार पीस के पैसे मिलते हैं।
Paid for each day you work.|કામ કરેલા દરેક દિવસના પૈસા મળે છે.|काम के हर दिन के पैसे मिलते हैं।
Paid for each hour you work.|કામ કરેલા દરેક કલાકના પૈસા મળે છે.|काम के हर घंटे के पैसे मिलते हैं।
Paid for each job you finish.|દરેક પૂરું કરેલા કામના પૈસા મળે છે.|हर पूरे किए काम के पैसे मिलते हैं।
Paid for each unit you make.|બનાવેલા દરેક યુનિટના પૈસા મળે છે.|बनाई गई हर यूनिट के पैसे मिलते हैं।
Paid a monthly salary.|દર મહિને પગાર મળે છે.|हर महीने वेतन मिलता है।
Paid one amount for the work.|કામ માટે નક્કી કરેલા પૈસા મળે છે.|काम के लिए तय पैसे मिलते हैं।
Your usual rate (optional)|તમારો સામાન્ય ભાવ (જરૂરી નથી)|आपकी सामान्य दर (ज़रूरी नहीं)
You can change the rate when you add work. Leave this empty if you do not know it yet.|કામ ઉમેરતી વખતે ભાવ બદલી શકશો. અત્યારે ખબર ન હોય તો ખાલી રાખો.|काम जोड़ते समय दर बदल सकते हैं। अभी पता न हो तो खाली छोड़ें।
Enter a valid rate or leave it empty.|સાચો ભાવ લખો અથવા ખાલી રાખો.|सही दर लिखें या खाली छोड़ें।
These details are optional. You can add them later.|આ વિગતો જરૂરી નથી. પછી ઉમેરી શકશો.|ये जानकारी ज़रूरी नहीं है। बाद में जोड़ सकते हैं।
Your name (optional)|તમારું નામ (જરૂરી નથી)|आपका नाम (ज़रूरी नहीं)
Who gives you work? (optional)|કામ કોણ આપે છે? (જરૂરી નથી)|काम कौन देता है? (ज़रूरी नहीं)
Past balance (optional)|જૂની બાકી રકમ (જરૂરી નથી)|पुराना बकाया (ज़रूरी नहीं)
Enter a past balance only if you already have money to receive or an advance to repay.|જૂના પૈસા લેવાના હોય અથવા એડવાન્સ પાછો આપવાનો હોય તો જ રકમ લખો.|पुराने पैसे लेने हों या एडवांस लौटाना हो, तभी रकम लिखें।
This past balance is|આ જૂની રકમ છે|यह पुरानी रकम है
Your work is saved on this phone. You do not need an account or internet.|તમારા કામનો હિસાબ આ ફોનમાં સાચવાય છે. ખાતું કે ઇન્ટરનેટ જરૂરી નથી.|आपके काम का हिसाब इस फ़ोन में सहेजा जाता है। खाता या इंटरनेट ज़रूरी नहीं।
No work recorded this month.|આ મહિને કામની નોંધ નથી.|इस महीने काम की कोई एंट्री नहीं है।
Record your first work|તમારું પહેલું કામ નોંધો|अपना पहला काम दर्ज करें
Add work to start tracking your earnings.|કમાણીનો હિસાબ શરૂ કરવા કામ ઉમેરો.|कमाई का हिसाब शुरू करने के लिए काम जोड़ें।
Continue|આગળ|आगे
Occupation|વ્યવસાય|पेशा
How do you earn?|કમાણી કેવી રીતે કરો છો?|आप कैसे कमाते हैं?
Get started|શરૂ કરો|शुरू करें
Name|નામ|नाम
Employer|માલિક|नियोक्ता
Employers|માલિકો|नियोक्ता
Personal|વ્યક્તિગત|व्यक्तिगत
All|બધા|सभी
Method|પદ્ધતિ|तरीका
Rate|ભાવ|दर
Quantity|જથ્થો|मात्रा
Date|તારીખ|तारीख
Title|કામનું નામ|नाम या विवरण
Notes|નોંધ|नोट
Amount|રકમ|राशि
Save|સાચવો|सहेजें
Cancel|રદ કરો|रद्द करें
Back|પાછા|पीछे
Delete|કાઢો|हटाएँ
Edit|ફેરફાર|बदलें
Copy|નકલ|कॉपी
Today|આજે|आज
Yesterday|ગઈકાલે|कल
This week|આ અઠવાડિયું|इस सप्ताह
Last week|ગત અઠવાડિયું|पिछला सप्ताह
This month|આ મહિનો|इस महीने
Last month|ગત મહિનો|पिछला महीना
This year|આ વર્ષ|इस वर्ष
Last year|ગત વર્ષ|पिछला वर्ष
From|થી|से
To|સુધી|तक
Earned|કમાણી|कमाई
Received|મળેલ|प्राप्त
Outstanding|લેવાના બાકી|बकाया
Through|સુધીનો હિસાબ|तक का हिसाब
Net income|ચોખ્ખી આવક|शुद्ध आय
Working days|કામના દિવસો|काम के दिन
Refresh saved changes|સાચવેલા ફેરફારો ફરી લોડ કરો|सहेजे गए बदलाव फिर लोड करें
Your changes are saved. Refresh the screen to see them.|તમારા ફેરફારો સાચવાયા છે. જોવા માટે સ્ક્રીન ફરી લોડ કરો.|आपके बदलाव सहेज दिए गए हैं। देखने के लिए स्क्रीन फिर लोड करें।
Your changes are saved, but notification cleanup failed. Check Reminders.|ફેરફારો સાચવાયા છે, પણ સૂચનાઓ સાફ થઈ નથી. રિમાઇન્ડર્સ તપાસો.|बदलाव सहेज दिए गए हैं, लेकिन सूचनाएँ साफ नहीं हुईं। रिमाइंडर जाँचें।
Retry maintenance|જાળવણી ફરી પ્રયાસ કરો|रखरखाव फिर करें
Maintenance is pending. Your saved diary is safe.|જાળવણી બાકી છે. સાચવેલી ડાયરી સુરક્ષિત છે.|रखरखाव लंबित है। सहेजी हुई डायरी सुरक्षित है।
Reminder setup is pending. Save to retry.|રિમાઇન્ડર સેટઅપ બાકી છે. ફરી પ્રયાસ કરવા સાચવો.|रिमाइंडर सेटअप लंबित है। फिर प्रयास करने के लिए सहेजें।
Your changes are saved. Maintenance is pending. Check Backup and restore or Reminders.|ફેરફારો સાચવાયા છે. જાળવણી બાકી છે. બેકઅપ અથવા રિમાઇન્ડર્સ તપાસો.|बदलाव सहेजे गए हैं। रखरखाव लंबित है। बैकअप या रिमाइंडर जाँचें।
Backup is too large or its size cannot be verified. Limit: 64 MB.|બેકઅપ મોટો છે અથવા માપ જાણી શકાયું નથી. મર્યાદા: 64 MB.|बैकअप बहुत बड़ा है या आकार जाँचा नहीं जा सका। सीमा: 64 MB।
No valid recovery copy is available.|યોગ્ય પુનઃપ્રાપ્તિ નકલ ઉપલબ્ધ નથી.|मान्य पुनर्प्राप्ति प्रति उपलब्ध नहीं है।
Add work|કામ ઉમેરો|काम जोड़ें
Record payment|ચુકવણી નોંધો|भुगतान लिखें
Recent activity|છેલ્લી નોંધો|हाल की गतिविधि
No entries yet|હજુ નોંધ નથી|अभी कोई रिकॉर्ड नहीं
Search|શોધો|खोजें
More|વધુ|और
Save and add another|સાચવીને બીજી નોંધ કરો|सहेजें और फिर जोड़ें
Save template|નમૂનો સાચવો|टेम्पलेट सहेजें
Templates|નમૂનાઓ|टेम्पलेट
Time in minutes|મિનિટ|मिनट
Start HH:mm|શરૂ HH:mm|शुरू HH:mm
End HH:mm|અંત HH:mm|अंत HH:mm
Break minutes|વિરામ મિનિટ|विराम मिनट
Overtime minutes|વધારાની મિનિટ|ओवरटाइम मिनट
Hourly overtime rate|વધારાનો કલાક દીઠ ભાવ|ओवरटाइम प्रति घंटा
Unpaid days|બિનપગારી દિવસ|अवैतनिक दिन
Reference|સંદર્ભ|संदर्भ
Reimbursed|ભરપાઈ થઈ|प्रतिपूर्ति मिली
Transport|મુસાફરી|यात्रा
Food|ભોજન|खाना
Tools|સાધનો|औज़ार
Material|સામગ્રી|सामग्री
Machine|મશીન|मशीन
Rent|ભાડું|किराया
Check values|વિગતો તપાસો|विवरण जाँचें
Duplicate|આ નોંધ પહેલેથી છે અથવા વેતન બે વાર ગણાશે|यह रिकॉर्ड पहले से है या वेतन दो बार गिना जाएगा
Try again|ફરી પ્રયત્ન કરો|फिर कोशिश करें
Discard changes?|ફેરફારો છોડવા છે?|बदलाव छोड़ें?
Confirm|ખાતરી કરો|पुष्टि करें
Overpayment|વધારે ચુકવણી|अधिक भुगतान
Balance after payment|ચુકવણી પછી બાકી|भुगतान के बाद शेष
Archive|સંગ્રહમાં મૂકો|संग्रह करें
Restore|પુનઃસ્થાપિત કરો|बहाल करें
Theme|દેખાવ|थीम
Auto|આપમેળે|स्वचालित
Dark|ઘેરો|गहरा
Light|આછો|हल्का
Currency|ચલણ|मुद्रा
Monthly goal|માસિક લક્ષ્ય|मासिक लक्ष्य
Insights|વિશ્લેષણ|विश्लेषण
Average|સરેરાશ|औसत
Highest|સૌથી વધુ|सबसे अधिक
Lowest|સૌથી ઓછું|सबसे कम
Previous period|ગત સમયગાળો|पिछली अवधि
Backup|બેકઅપ|बैकअप
Backup and restore|બેકઅપ અને પુનઃસ્થાપના|बैकअप और बहाली
Share|મોકલો|साझा करें
Preview|પૂર્વદર્શન|पूर्वावलोकन
Password|પાસવર્ડ|पासवर्ड
Keep your password safe. It cannot be recovered.|પાસવર્ડ સાચવો. પાછો મળી શકશે નહીં.|पासवर्ड सुरक्षित रखें। इसे वापस नहीं पाया जा सकता।
Replace all entries?|બધી નોંધો બદલવી છે?|सभी रिकॉर्ड बदलें?
Clear local diary|સ્થાનિક ડાયરી ખાલી કરો|स्थानीय डायरी साफ़ करें
Back up first. This cannot be undone.|પહેલા બેકઅપ લો. આ પાછું થઈ શકશે નહીં.|पहले बैकअप लें। इसे वापस नहीं कर सकेंगे।
Saved|સાચવ્યું|सहेजा गया
Old server records are unavailable. Import a backup or add an opening balance.|જૂની સર્વરની નોંધો ઉપલબ્ધ નથી. બેકઅપ લાવો અથવા શરૂઆતની બાકી ઉમેરો.|पुराने सर्वर के रिकॉर्ड उपलब्ध नहीं हैं। बैकअप लाएँ या शुरुआती शेष जोड़ें।
Unlock|અનલૉક|अनलॉक
Device lock|ફોન લૉક|फ़ोन लॉक
Reminders|યાદ અપાવો|रिमाइंडर
Help|મદદ|सहायता
Privacy|ગોપનીયતા|गोपनीयता
Add work to earn. Record only money received as payments. Back up before uninstalling.|કમાણી માટે કામ ઉમેરો. મળેલ રકમ જ ચુકવણીમાં નોંધો. એપ કાઢતા પહેલાં બેકઅપ લો.|कमाई के लिए काम जोड़ें। केवल मिली राशि भुगतान में लिखें। ऐप हटाने से पहले बैकअप लें।
Calendar|કૅલેન્ડર|कैलेंडर
Details|વિગતો|विवरण
Schedule|સમય|समय
Status|સ્થિતિ|स्थिति
Filter|ગાળો|फ़िल्टर
Time|સમય|समय
Add daily wage|દૈનિક વેતન ઉમેરો|दैनिक वेतन जोड़ें
Use a different date or remove the existing record.|બીજી તારીખ પસંદ કરો અથવા જૂની નોંધ કાઢો.|दूसरी तारीख चुनें या पुराना रिकॉर्ड हटाएँ।
`
  .trim()
  .split("\n")
  .map((line) => line.split("|"));
export const languages: Record<string, string> = {
  en: "English",
  gu: "ગુજરાતી",
  hi: "हिन्दी",
  es: "Español",
  fr: "Français",
};
Object.keys(languages).forEach((lang, i) =>
  i18n.addResourceBundle(
    lang,
    "offline",
    lang === "es"
      ? es
      : lang === "fr"
        ? fr
        : Object.fromEntries(strings.map((row) => [row[0], row[i]])),
  ),
);
export const translate = (lng: string) => (key: string) =>
  i18n.t(key, {
    lng,
    ns: "offline",
    keySeparator: false,
    nsSeparator: false,
    defaultValue: key,
  }) as string;
