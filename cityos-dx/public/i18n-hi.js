// Hindi for the officer console (our addition). The screens are written in English; when an officer picks हिंदी, this
// file swaps the words of the interface (menus, headings, buttons, form labels, hints) for Hindi. Data stays as it is
// recorded: names of departments, sensors and datasets, alert messages, ids, codes and numbers are not translated.
// Words not in the list stay in English, so a missing entry never breaks a screen.
'use strict';
(function () {
  const HI = {
    // Header, login, menu
    'ICCC console': 'ICCC कंसोल', 'demo': 'डेमो', 'Log out': 'लॉग आउट', 'Show document references': 'दस्तावेज़ संदर्भ दिखाएँ', 'Hide document references': 'दस्तावेज़ संदर्भ छिपाएँ',
    'City OS Data Exchange Console · from the BIS data exchange draft (2019) and the City OS paper (2023)': 'सिटी OS डेटा एक्सचेंज कंसोल · BIS डेटा एक्सचेंज ड्राफ़्ट (2019) और सिटी OS पेपर (2023) पर आधारित',
    'Research prototype with synthetic demo data. Not an official, certified or live city system.': 'शोध प्रोटोटाइप, बनावटी डेमो डेटा के साथ। यह कोई आधिकारिक, प्रमाणित या चालू शहरी सिस्टम नहीं है।',
    'Officer login': 'अधिकारी लॉगिन', 'Sign in': 'साइन इन', 'Username': 'यूज़रनेम', 'Password': 'पासवर्ड', 'Log in': 'लॉग इन', 'Set a new password': 'नया पासवर्ड बनाएँ', 'Current password': 'मौजूदा पासवर्ड', 'New password': 'नया पासवर्ड', 'Change password': 'पासवर्ड बदलें',
    'Loading…': 'लोड हो रहा है…', 'Nothing to show.': 'दिखाने के लिए कुछ नहीं।',
    'Today': 'आज', 'Control-room map': 'कंट्रोल रूम नक्शा', 'Incidents': 'घटनाएँ', 'SCOS tasks': 'SCOS कार्य', 'Catalogue': 'कैटलॉग', 'Data access': 'डेटा एक्सेस',
    'Provider console': 'प्रदाता कंसोल', 'Camera video': 'कैमरा वीडियो', 'City intelligence': 'सिटी इंटेलिजेंस', 'ICCC dashboard': 'ICCC डैशबोर्ड', 'Citizen alerts': 'नागरिक अलर्ट',
    'Sector reports': 'क्षेत्रवार रिपोर्ट', 'Certificates and trust': 'प्रमाणपत्र और भरोसा', 'Operations and audit': 'संचालन और ऑडिट', 'Status page': 'स्थिति पेज',
    'Read-only visitor login: look at any screen; nothing can be changed': 'सिर्फ़ देखने वाला विज़िटर लॉगिन: हर स्क्रीन देख सकते हैं; कुछ बदला नहीं जा सकता',
    // Today
    'alerts in the last 24 hours, on the control-room map': 'पिछले 24 घंटों के अलर्ट, कंट्रोल रूम नक्शे पर', 'SCOS scenarios ready to walk through': 'SCOS परिदृश्य, दिखाने के लिए तैयार',
    'links between city services, from 52 past Kanpur incidents': 'शहरी सेवाओं के बीच कड़ियाँ, कानपुर की 52 पिछली घटनाओं से', 'real news events': 'असली ख़बरों वाली घटनाएँ', 'exchange services up': 'एक्सचेंज सेवाएँ चालू',
    'Latest alerts': 'ताज़ा अलर्ट', 'All alerts and the monthly report': 'सभी अलर्ट और मासिक रिपोर्ट', 'If something fails, who acts next?': 'कुछ विफल हो, तो आगे कौन काम करे?',
    'SCOS follows links seen in 52 past Kanpur incidents and suggests which department may act next.': 'SCOS कानपुर की 52 पिछली घटनाओं में देखी गई कड़ियों पर चलता है और सुझाव देता है कि आगे कौन-सा विभाग काम कर सकता है।',
    'Suggestions only:': 'सिर्फ़ सुझाव:', 'the control room decides.': 'फ़ैसला कंट्रोल रूम करता है।', 'Explore the links': 'कड़ियाँ देखें', 'A worked example (KI-045)': 'एक हल किया गया उदाहरण (KI-045)', 'All 52 incidents': 'सभी 52 घटनाएँ',
    'S1 · Heavy rain and waterlogging': 'S1 · भारी बारिश और जलभराव', 'S2 · Power cut hits water supply': 'S2 · बिजली कटौती से पानी की आपूर्ति ठप', 'S3 · Road works or digging damage': 'S3 · सड़क का काम या खुदाई से नुकसान',
    'Research addition; the two documents do not ask for it. Links are from news reports and not yet checked by departments.': 'शोध से जोड़ा गया; दोनों दस्तावेज़ इसे नहीं माँगते। कड़ियाँ ख़बरों से हैं और विभागों ने अभी जाँची नहीं हैं।',
    'Data exchange health and your identity': 'डेटा एक्सचेंज की स्थिति और आपकी पहचान', 'items': 'आइटम', 'Services': 'सेवाएँ', 'up': 'चालू', 'down': 'बंद', 'You': 'आप', 'Signed in as': 'लॉग इन:', 'How failures spread': 'विफलता कैसे फैलती है',
    'City lifelines': 'शहर की जीवनरेखाएँ', 'Open incidents': 'खुली घटनाएँ',
    // Control-room map
    'our addition': 'हमारा जोड़', 'Alerts, last 24 h:': 'अलर्ट, पिछले 24 घंटे:', 'Updates every minute.': 'हर मिनट अपडेट होता है।', 'Alerts in the last 24 hours': 'पिछले 24 घंटों के अलर्ट',
    'Pick an alert or a point on the map.': 'कोई अलर्ट या नक्शे पर कोई बिंदु चुनें।', 'Who acts next': 'आगे कौन काम करे', 'just now': 'अभी',
    'Flood': 'बाढ़', 'Air Quality': 'वायु गुणवत्ता', 'Intelligent Transit': 'परिवहन', 'Solid Waste': 'ठोस कचरा', 'Weather': 'मौसम', 'Citizen Grievance': 'नागरिक शिकायत', 'Power': 'बिजली', 'Water': 'पानी', 'Fire': 'आग',
    // Incidents
    'pilot feature': 'पायलट सुविधा', 'Report an incident': 'घटना दर्ज करें', 'New incident': 'नई घटना', 'Short title': 'छोटा शीर्षक', 'Area': 'इलाका', 'Priority': 'प्राथमिकता',
    'High: acknowledge in 30 min, finish in 4 h': 'उच्च: 30 मिनट में स्वीकार, 4 घंटे में पूरा', 'Medium: acknowledge in 2 h, finish in 24 h': 'मध्यम: 2 घंटे में स्वीकार, 24 घंटे में पूरा', 'Low: acknowledge in 8 h, finish in 72 h': 'निम्न: 8 घंटे में स्वीकार, 72 घंटे में पूरा',
    'First failed service': 'सबसे पहले विफल सेवा', 'What happened': 'क्या हुआ', 'Source (caller, field report, news)': 'स्रोत (फ़ोन करने वाला, फ़ील्ड रिपोर्ट, ख़बर)', 'Report incident': 'घटना दर्ज करें',
    'Incident list': 'घटनाओं की सूची', 'Open and resolved': 'खुली और हल हुई', 'Closed': 'बंद', 'All': 'सभी', 'high': 'उच्च', 'medium': 'मध्यम', 'low': 'निम्न',
    'high priority': 'उच्च प्राथमिकता', 'medium priority': 'मध्यम प्राथमिकता', 'low priority': 'निम्न प्राथमिकता',
    'reported': 'दर्ज', 'assigned': 'सौंपा गया', 'in progress': 'काम जारी', 'tasks done': 'काम पूरे', 'resolved': 'हल हुआ', 'closed': 'बंद', 'acknowledged': 'स्वीकार किया', 'working': 'काम जारी', 'done': 'पूरा',
    'late to acknowledge': 'स्वीकार करने में देर', 'overdue': 'समय सीमा पार', 'Department tasks': 'विभागों के कार्य', 'No department assigned yet.': 'अभी कोई विभाग नहीं सौंपा गया।',
    'Acknowledge': 'स्वीकार करें', 'Working': 'काम जारी', 'Done': 'पूरा', 'Add note': 'नोट जोड़ें', 'Assign': 'सौंपें', 'Assign another department': 'कोई और विभाग सौंपें',
    'SCOS suggestion: who acts next': 'SCOS सुझाव: आगे कौन काम करे', 'Mark resolved': 'हल हुआ मानें', 'Close incident': 'घटना बंद करें', 'Reopen': 'फिर से खोलें', 'What happened so far': 'अब तक क्या हुआ',
    'Reported': 'दर्ज', 'Assigned': 'सौंपा गया', 'Acknowledged': 'स्वीकार किया', 'Task done': 'कार्य पूरा', 'Note': 'नोट', 'Resolved': 'हल हुआ', 'Reopened': 'फिर खोली गई',
    'From the frozen dependency map (links seen in 2 or more past incidents, evidence C1). A suggestion only.': 'स्थिर निर्भरता नक्शे से (कम से कम 2 पिछली घटनाओं में देखी गई कड़ियाँ, साक्ष्य C1)। सिर्फ़ सुझाव।',
    'Not available': 'उपलब्ध नहीं', 'No closed incidents yet.': 'अभी कोई बंद घटना नहीं।', 'No open incidents. Report one with the form above.': 'कोई खुली घटना नहीं। ऊपर के फ़ॉर्म से दर्ज करें।', 'No open incidents for your department.': 'आपके विभाग के लिए कोई खुली घटना नहीं।',
    'e.g. Feeder trip stops water pumping': 'जैसे फ़ीडर ट्रिप से पानी की पंपिंग बंद', 'e.g. Kidwai Nagar': 'जैसे किदवई नगर', 'you decide': 'फ़ैसला आप करते हैं',
    // SCOS tasks (the screen also has its own Hindi; these cover the rest)
    'research addition': 'शोध से जोड़ा गया', 'Reset demo': 'डेमो रीसेट करें', 'Where this comes from': 'यह कहाँ से आता है', 'Open data:': 'खुला डेटा:', 'dependency explorer on the portal': 'पोर्टल पर निर्भरता एक्सप्लोरर', 'developer page': 'डेवलपर पेज',
    // Catalogue and data access
    'Search': 'खोजें', 'any type': 'कोई भी प्रकार', 'Item': 'आइटम', 'Pick an item from the results.': 'नतीजों में से कोई आइटम चुनें।', 'text, e.g. drain': 'शब्द, जैसे drain', 'tag, e.g. flood': 'टैग, जैसे flood',
    'Search the data exchange catalogue by text, tag, area or time (BIS 4.5.1).': 'डेटा एक्सचेंज कैटलॉग को शब्द, टैग, इलाके या समय से खोजें (BIS 4.5.1)।',
    'Request an access token, then read data with it. The steps follow BIS Figure 2.': 'एक्सेस टोकन माँगें, फिर उससे डेटा पढ़ें। ये कदम BIS चित्र 2 के अनुसार हैं।',
    '1. Request a token': '1. टोकन माँगें', 'Request token': 'टोकन माँगें', '2. Read data': '2. डेटा पढ़ें', 'Send': 'भेजें', 'My tokens': 'मेरे टोकन', 'My consent requests': 'मेरे सहमति अनुरोध', 'Inbox': 'इनबॉक्स',
    'purpose': 'उद्देश्य', 'item id': 'आइटम id', 'token (blank for public items)': 'टोकन (सार्वजनिक आइटम के लिए ख़ाली)', 'when': 'कब', 'message': 'संदेश',
    'Your account has no certificate, so you can only read public items.': 'आपके खाते में प्रमाणपत्र नहीं है, इसलिए आप सिर्फ़ सार्वजनिक आइटम पढ़ सकते हैं।',
    // Camera video
    'Camera': 'कैमरा', 'Get access token': 'एक्सेस टोकन लें', 'No token yet. Public cameras need none.': 'अभी टोकन नहीं। सार्वजनिक कैमरों को इसकी ज़रूरत नहीं।', 'Live': 'लाइव', 'Stopped.': 'रुका हुआ।',
    'Play live': 'लाइव चलाएँ', 'Pause': 'रोकें', 'Stop': 'बंद करें', 'Archive': 'पुरानी रिकॉर्डिंग', 'From': 'से', 'To': 'तक', 'Load': 'लोड करें', 'Load a time range.': 'समय-सीमा लोड करें।', 'Play': 'चलाएँ', 'Download this picture': 'यह तस्वीर डाउनलोड करें',
    // City intelligence
    'Call an API': 'API चलाएँ', 'Request body (JSON, blank for defaults)': 'अनुरोध (JSON, डिफ़ॉल्ट के लिए ख़ाली)', 'Call': 'चलाएँ', 'Show OpenAPI': 'OpenAPI दिखाएँ', 'Ask a question': 'सवाल पूछें', 'Ask': 'पूछें',
    'Keyword matching onto the APIs. Not a language model.': 'शब्दों के मिलान से API चुना जाता है। यह कोई भाषा मॉडल नहीं है।', 'Pivot': 'पिवट', 'Plug in an analytic': 'नया विश्लेषण जोड़ें', 'Register': 'दर्ज करें', 'Analytics repository': 'विश्लेषण भंडार',
    // ICCC dashboard, status, sector reports
    'Alerts raised by analytics and the monthly report on system performance (City OS Section 4).': 'विश्लेषण से उठे अलर्ट और सिस्टम के प्रदर्शन की मासिक रिपोर्ट (सिटी OS खंड 4)।',
    'time': 'समय', 'domain': 'क्षेत्र', 'alert': 'अलर्ट', 'source': 'स्रोत', 'API use': 'API उपयोग', 'Alerts by domain': 'क्षेत्रवार अलर्ट', 'Uptime': 'चालू रहने का समय', 'service': 'सेवा', 'checks': 'जाँचें',
    'Measured by this server on its own requests and heartbeats. Not an independent monitor. Window: last 24 hours.': 'यह सर्वर अपने अनुरोधों और हार्टबीट से मापता है। स्वतंत्र निगरानी नहीं। अवधि: पिछले 24 घंटे।',
    'requests': 'अनुरोध', 'Who is in this report': 'इस रिपोर्ट में कौन है', 'answered': 'जवाब मिला', 'city': 'शहर', 'Transport': 'परिवहन', 'Figure': 'आँकड़ा', 'Value': 'मान', 'Better': 'बेहतर',
    'Solid waste': 'ठोस कचरा', 'Flood and drainage': 'बाढ़ और जल निकासी', 'Environment': 'पर्यावरण', 'Citizen services': 'नागरिक सेवाएँ', 'Central access rules': 'केंद्रीय एक्सेस नियम', 'No state or national rules apply to this node.': 'इस नोड पर कोई राज्य या राष्ट्रीय नियम लागू नहीं।',
    // Citizen alerts
    'Write an alert': 'अलर्ट लिखें', 'Kind': 'प्रकार', 'Level': 'स्तर', 'Show for (hours)': 'कितने घंटे दिखे', 'Send for approval': 'मंज़ूरी के लिए भेजें', 'All alerts': 'सभी अलर्ट', 'Status': 'स्थिति', 'Alert': 'अलर्ट',
    'Written by': 'किसने लिखा', 'Decided by': 'किसने फ़ैसला किया', 'e.g. Zone 6': 'जैसे ज़ोन 6', 'Title (English)': 'शीर्षक (अंग्रेज़ी)', 'Message (English): what is happening and what people should do': 'संदेश (अंग्रेज़ी): क्या हो रहा है और लोग क्या करें',
    'Title in Hindi (optional)': 'हिंदी में शीर्षक (वैकल्पिक)', 'Message in Hindi (optional)': 'हिंदी में संदेश (वैकल्पिक)', 'different': 'दूसरा',
    'flood': 'बाढ़', 'water': 'पानी', 'power': 'बिजली', 'traffic': 'यातायात', 'health': 'स्वास्थ्य', 'fire': 'आग', 'air': 'हवा', 'other': 'अन्य', 'info': 'सूचना', 'advisory': 'सलाह', 'warning': 'चेतावनी',
    'Approve': 'मंज़ूर करें', 'Reject': 'अस्वीकार करें', 'pending': 'लंबित', 'approved': 'मंज़ूर', 'rejected': 'अस्वीकार',
    // Provider console
    'Consent requests': 'सहमति अनुरोध', 'Policy of an item': 'आइटम की नीति', 'Licence agreement with an app developer': 'ऐप डेवलपर के साथ लाइसेंस समझौता', 'Record licence': 'लाइसेंस दर्ज करें', 'Revoke a consumer': 'उपभोक्ता की पहुँच हटाएँ',
    'Revoke access': 'पहुँच हटाएँ', 'All consent and data flows': 'सभी सहमतियाँ और डेटा प्रवाह', "Your department's datasets": 'आपके विभाग के डेटासेट', '1. Provider entry for your department': '1. आपके विभाग की प्रदाता प्रविष्टि',
    'Create provider entry': 'प्रदाता प्रविष्टि बनाएँ', '2. Add a dataset group (one data model, one resource server)': '2. डेटासेट समूह जोड़ें (एक डेटा मॉडल, एक रिसोर्स सर्वर)', 'Data model': 'डेटा मॉडल', 'Resource server': 'रिसोर्स सर्वर',
    'Access object': 'एक्सेस ऑब्जेक्ट', 'Add group': 'समूह जोड़ें', '3. Add a dataset to a group': '3. समूह में डेटासेट जोड़ें', 'Group': 'समूह', 'Access label': 'एक्सेस लेबल', 'Type': 'प्रकार', 'Add dataset': 'डेटासेट जोड़ें',
    '4. Add data to a dataset': '4. डेटासेट में डेटा जोड़ें', 'Dataset': 'डेटासेट', 'add rows': 'पंक्तियाँ जोड़ें', 'replace all rows': 'सभी पंक्तियाँ बदलें', 'Columns for this dataset:': 'इस डेटासेट के कॉलम:', 'Add one row': 'एक पंक्ति जोड़ें',
    'Save this row': 'यह पंक्ति सहेजें', 'Download a CSV template': 'CSV टेम्पलेट डाउनलोड करें', 'Add rows': 'पंक्तियाँ जोड़ें', 'public': 'सार्वजनिक', 'protected': 'सुरक्षित', 'private': 'निजी', 'confidential': 'गोपनीय',
    'valid 30 days': '30 दिन मान्य', 'valid 90 days': '90 दिन मान्य', 'valid 180 days': '180 दिन मान्य', 'valid 365 days': '365 दिन मान्य', 'description': 'विवरण', 'tags, comma separated': 'टैग, कॉमा से अलग',
    'department name, e.g. Kanpur Jal Sansthan': 'विभाग का नाम, जैसे कानपुर जल संस्थान', 'what data you provide': 'आप कौन-सा डेटा देते हैं', 'website (optional)': 'वेबसाइट (वैकल्पिक)', 'longitude (optional)': 'देशांतर (वैकल्पिक)', 'latitude (optional)': 'अक्षांश (वैकल्पिक)',
    'Consent requests, policies P = (C, A), licences and the list of consent and data flows (BIS 5.3, 5.4, 5.6).': 'सहमति अनुरोध, नीतियाँ P = (C, A), लाइसेंस और सहमति व डेटा प्रवाह की सूची (BIS 5.3, 5.4, 5.6)।',
    // Certificates and trust
    'The DX Certificate Authority, certificate requests, revocation and organisations (BIS 5.3, 5.4.2, 7.1).': 'DX प्रमाणपत्र प्राधिकरण, प्रमाणपत्र अनुरोध, रद्दीकरण और संगठन (BIS 5.3, 5.4.2, 7.1)।',
    'Certificate requests': 'प्रमाणपत्र अनुरोध', 'Approve and issue': 'मंज़ूर करें और जारी करें', 'Issued certificates': 'जारी प्रमाणपत्र', 'Revoke': 'रद्द करें', 'Revocation list': 'रद्द प्रमाणपत्रों की सूची', 'Download CRL (PEM)': 'CRL डाउनलोड करें (PEM)',
    'Trusted certificate authorities': 'भरोसेमंद प्रमाणपत्र प्राधिकरण', 'Organisations and white-list': 'संगठन और व्हाइट-लिस्ट', 'Add a department': 'विभाग जोड़ें', 'Add department': 'विभाग जोड़ें', 'Add a person': 'व्यक्ति जोड़ें', 'Add person': 'व्यक्ति जोड़ें',
    'Class': 'श्रेणी', 'Role': 'भूमिका', 'Logins': 'लॉगिन', 'Unlock': 'अनलॉक करें', 'Visitor logins for officials': 'अधिकारियों के लिए विज़िटर लॉगिन', 'Create read-only login': 'सिर्फ़ देखने वाला लॉगिन बनाएँ', 'Remove visitor login': 'विज़िटर लॉगिन हटाएँ',
    'One login per person. It can see the control room, SCOS and audit screens but cannot change anything. Its password is shown once. Remove it after the visit.': 'हर व्यक्ति के लिए एक लॉगिन। यह कंट्रोल रूम, SCOS और ऑडिट स्क्रीन देख सकता है पर कुछ बदल नहीं सकता। पासवर्ड एक बार दिखता है। मुलाक़ात के बाद इसे हटा दें।',
    "official's name, e.g. R K Sharma": 'अधिकारी का नाम, जैसे आर के शर्मा', 'full name': 'पूरा नाम',
    // Operations and audit
    'Signed audit log, statistics, backups and service drills (BIS 5.5, 5.6).': 'हस्ताक्षरित ऑडिट लॉग, आँकड़े, बैकअप और सेवा अभ्यास (BIS 5.5, 5.6)।', 'Audit log': 'ऑडिट लॉग', 'chain verified': 'चेन जाँची गई', 'Show:': 'दिखाएँ:',
    'All entries': 'सभी प्रविष्टियाँ', 'SCOS only (new incidents and task decisions)': 'सिर्फ़ SCOS (नई घटनाएँ और कार्य के फ़ैसले)', 'Statistics by interface': 'इंटरफ़ेस के अनुसार आँकड़े', 'Backups': 'बैकअप', 'Take backup now': 'अभी बैकअप लें',
    'Service drills': 'सेवा अभ्यास', 'Resume': 'फिर चालू करें', 'Pause a service to test the failure handling in BIS 5.6. Remember to resume it.': 'BIS 5.6 की विफलता-व्यवस्था जाँचने के लिए कोई सेवा रोकें। बाद में फिर चालू करना याद रखें।',
    "Report an incident, pick the service that failed first, and assign departments. SCOS suggests the departments in the order the failure may reach them;": "घटना दर्ज करें, सबसे पहले विफल सेवा चुनें, और विभागों को काम सौंपें। SCOS उन विभागों को उसी क्रम में सुझाता है जिसमें विफलता उन तक पहुँच सकती है;",
    "whom to assign. Every step is written to the signed audit log. Nothing is sent outside this system, and incidents here are never added to the dependency map.": "कि किसे सौंपना है। हर कदम हस्ताक्षरित ऑडिट लॉग में लिखा जाता है। इस सिस्टम से बाहर कुछ नहीं भेजा जाता, और ये घटनाएँ निर्भरता नक्शे में कभी नहीं जोड़ी जातीं।",
    "Incidents with a task for your department. Acknowledge each task, post updates, and mark it done. The control room resolves and closes the incident. Every step is written to the signed audit log. Nothing is sent outside this system, and incidents here are never added to the dependency map.": "वे घटनाएँ जिनमें आपके विभाग का कार्य है। हर कार्य स्वीकार करें, अपडेट लिखें, और पूरा होने पर 'पूरा' दबाएँ। घटना को कंट्रोल रूम हल और बंद करता है। हर कदम हस्ताक्षरित ऑडिट लॉग में लिखा जाता है। इस सिस्टम से बाहर कुछ नहीं भेजा जाता, और ये घटनाएँ निर्भरता नक्शे में कभी नहीं जोड़ी जातीं।",
    "The record of incidents and department tasks (read only). Every step is written to the signed audit log. Nothing is sent outside this system, and incidents here are never added to the dependency map.": "घटनाओं और विभागों के कार्यों का रिकॉर्ड (सिर्फ़ देखने के लिए)। हर कदम हस्ताक्षरित ऑडिट लॉग में लिखा जाता है। इस सिस्टम से बाहर कुछ नहीं भेजा जाता, और ये घटनाएँ निर्भरता नक्शे में कभी नहीं जोड़ी जातीं।",
    "Live and archived playback of a camera, with pause and stop, and download of single pictures (BIS 4.5.2.1). The pictures are synthetic; no real camera is connected. Protected cameras need an access token, as for any other data.": "कैमरे का लाइव और पुराना वीडियो, रोकने और बंद करने के साथ, और एक-एक तस्वीर डाउनलोड (BIS 4.5.2.1)। तस्वीरें बनावटी हैं; कोई असली कैमरा जुड़ा नहीं है। सुरक्षित कैमरों के लिए, बाकी डेटा की तरह, एक्सेस टोकन चाहिए।",
    "Domain APIs of the City Intelligence Layer (City OS Sections 3 and 4). Inputs are read only through the data exchange; protected inputs need your data exchange access.": "सिटी इंटेलिजेंस लेयर के क्षेत्रवार API (सिटी OS खंड 3 और 4)। इनपुट सिर्फ़ डेटा एक्सचेंज से पढ़े जाते हैं; सुरक्षित इनपुट के लिए आपकी डेटा एक्सचेंज पहुँच चाहिए।",
    "Give the full specification (City OS Figure 13). Inputs are checked against the ontology and the catalogue's data models.": "पूरा विवरण दें (सिटी OS चित्र 13)। इनपुट ऑन्टोलॉजी और कैटलॉग के डेटा मॉडल से जाँचे जाते हैं।",
    "An officer writes an alert; a": "एक अधिकारी अलर्ट लिखता है;",
    "control room officer approves it before it appears on the public portal (two-person rule). Alerts are shown on the portal only: no SMS, e-mail or app message is sent. Every step is written to the signed audit log. This screen is our addition; the two documents do not ask for it.": "कंट्रोल रूम अधिकारी उसे मंज़ूर करता है, तभी वह सार्वजनिक पोर्टल पर दिखता है (दो-व्यक्ति नियम)। अलर्ट सिर्फ़ पोर्टल पर दिखते हैं: कोई SMS, ई-मेल या ऐप संदेश नहीं भेजा जाता। हर कदम हस्ताक्षरित ऑडिट लॉग में लिखा जाता है। यह स्क्रीन हमारा जोड़ है; दोनों दस्तावेज़ इसे नहीं माँगते।",
    "Registers and white-lists the department and gives it an organisation certificate, so its staff can have certificates (BIS 5.4.2).": "विभाग को दर्ज और व्हाइट-लिस्ट करता है और उसे संगठन प्रमाणपत्र देता है, ताकि उसके कर्मचारियों को प्रमाणपत्र मिल सकें (BIS 5.4.2)।",
    "Issues a certificate and a login. The e-mail domain decides the department. The person must change the password at first login.": "प्रमाणपत्र और लॉगिन जारी करता है। ई-मेल डोमेन से विभाग तय होता है। पहले लॉगिन पर व्यक्ति को पासवर्ड बदलना होगा।",
    "columns for a location), or paste CSV or a JSON list below.": "कॉलम रखें), या नीचे CSV या JSON सूची चिपकाएँ।",
    "Or many rows at once: choose a CSV file (first line = column names; use": "या एक साथ कई पंक्तियाँ: CSV फ़ाइल चुनें (पहली पंक्ति = कॉलम के नाम; जगह के लिए",
    "and": "और",
    "Tables": "तालिकाएँ",
    "Federation": "फ़ेडरेशन",
    "Ask all cities": "सभी शहरों से पूछें",
    "name": "नाम",
    "type": "प्रकार",
    "label": "लेबल",
    "status": "स्थिति",
    "role": "भूमिका",
    "username": "यूज़रनेम",
    "certificate": "प्रमाणपत्र",
    "locked": "लॉक",
    "expires": "समाप्ति",
    "holder": "धारक",
    "operator": "ऑपरेटर",
    "provider": "प्रदाता",
    "auditor": "ऑडिटर",
    "admin": "प्रशासक",
    ", role": ", भूमिका",
    ", certificate": ", प्रमाणपत्र",
    "ward": "वार्ड",
    "route": "रूट",
    'actor': 'किसने', 'action': 'काम', 'detail': 'विवरण', 'events': 'घटनाएँ', 'refused': 'मना किया',
  };
  // Sentences with numbers or names in them.
  const RULES = [
    [/^Good (morning|afternoon|evening), (.+)$/, (m, t, n) => `${{ morning: 'सुप्रभात', afternoon: 'नमस्कार', evening: 'शुभ संध्या' }[t]}, ${n}`],
    [/^(\d+) red$/, (m, n) => `${n} लाल`], [/^(\d+) decisions? so far$/, (m, n) => `अब तक ${n} फ़ैसले`], [/^running (\d+) min$/, (m, n) => `${n} मिनट से चालू`],
    [/^(\d+) of (\d+) (of your tasks|tasks) done$/, (m, a, b, w) => `${b} में से ${a} ${w === 'tasks' ? 'कार्य' : 'आपके कार्य'} पूरे`], [/^(\d+) late$/, (m, n) => `${n} में देरी`],
    [/^(\d+) found$/, (m, n) => `${n} मिले`], [/^· (Zone \d+) · (\d+) min ago$/, (m, z, n) => `· ${z} · ${n} मिनट पहले`], [/^· (Zone \d+) · just now$/, (m, z) => `· ${z} · अभी`],
    [/^Past incidents, real \((\d+)\)$/, (m, n) => `पिछली घटनाएँ, असली (${n})`], [/^Sensors, demo \((\d+)\)$/, (m, n) => `सेंसर, डेमो (${n})`],
    [/^Synthetic demo data\. Up for (\d+) s\.$/, (m, n) => `बनावटी डेमो डेटा। ${n} सेकंड से चालू।`],
    [/^step (\d+): /, (m, n) => `कदम ${n}: `], [/^first failure: /, () => 'पहली विफलता: '],
    [/acknowledge by /g, () => 'स्वीकार करें: '], [/, finish by /g, () => ', पूरा करें: '], [/^SCOS suggestion/, () => 'SCOS सुझाव'], [/^assigned by the control room/, () => 'कंट्रोल रूम ने सौंपा'],
    [/^Monthly report (\d{4}-\d\d)$/, (m, d) => `मासिक रिपोर्ट ${d}`], [/^Sector reports: (.+)$/, (m, c) => `क्षेत्रवार रिपोर्ट: ${c}`],
    [/^(\d+) entries, hash chain and Ed25519 signatures intact$/, (m, n) => `${n} प्रविष्टियाँ, हैश चेन और Ed25519 हस्ताक्षर सही`],
    [/^Sector-wise performance figures computed by each city's City Intelligence Layer from its own data exchange\. A state node reads each city's figures through that city's data exchange; a national node reads the state reports\./, () => 'हर शहर की सिटी इंटेलिजेंस लेयर अपने डेटा एक्सचेंज से क्षेत्रवार प्रदर्शन आँकड़े निकालती है। राज्य नोड हर शहर के आँकड़े उसी शहर के डेटा एक्सचेंज से पढ़ता है; राष्ट्रीय नोड राज्य रिपोर्ट पढ़ता है।'],
    [/^First failed service: /, () => 'सबसे पहले विफल सेवा: '], [/ · reported by /, () => ' · दर्ज किया: '], [/^SCOS सुझाव, link /, () => 'SCOS सुझाव, कड़ी '],
    [/^Pause (.+)$/, (m, x) => `${x} रोकें`],
    [/^(\d+) min ago$/, (m, n) => `${n} मिनट पहले`],
  ];
  const SKIP = 'pre,code,script,style,textarea,.mono,.json,td.small,[data-no-hi]';
  function word(s) {
    const t = s.trim(); if (!t || !/[A-Za-z]/.test(t)) return null;
    if (Object.prototype.hasOwnProperty.call(HI, t)) return s.replace(t, HI[t]);
    let out = t, hit = false;
    for (const [re, fn] of RULES) { if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, fn); hit = true; } re.lastIndex = 0; }
    return hit ? s.replace(t, out) : null;
  }
  function translate(root) {
    if (!on() || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = []; let n;
    while ((n = w.nextNode())) if (!n.parentElement?.closest(SKIP)) nodes.push(n);
    for (const x of nodes) { const v = word(x.nodeValue); if (v !== null && v !== x.nodeValue) x.nodeValue = v; }
    root.querySelectorAll?.('[placeholder],[aria-label],[title]').forEach(e => {
      for (const a of ['placeholder', 'aria-label']) { const v = e.getAttribute(a); const h = v && Object.prototype.hasOwnProperty.call(HI, v.trim()) ? HI[v.trim()] : null; if (h) e.setAttribute(a, h); }
    });
  }
  const on = () => localStorage.getItem('dx-lang') === 'hi';
  let obs = null;
  function start() {
    document.documentElement.lang = on() ? 'hi' : 'en';
    if (!on()) { obs?.disconnect(); obs = null; return; }
    translate(document.body);
    if (!obs) {
      let queued = false;
      obs = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; translate(document.body); }); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }
  window.consoleHi = { HI, RULES, word, translate, on, start, set(v) { localStorage.setItem('dx-lang', v ? 'hi' : 'en'); } };
})();
