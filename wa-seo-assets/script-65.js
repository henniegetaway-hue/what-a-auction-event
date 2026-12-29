
(function(){
'use strict';
const keys=['LANGUAGE','REGISTER - MY ACCOUNT','CLIVIA AUCTIONS','GROUP AUCTIONS','CLIVIA CHATS','RULES & TERMS','CREATE YOUR OWN EVENT','BEST 10','ADMIN','CREATE','CREATE YOUR OWN ONLINE AUCTION','CREATE • BUILD • RUN YOUR OWN AUCTION','BUILD AND TEST YOUR EVENT BEFORE GOING LIVE','BUILD YOUR OWN AUCTION EVENT WITH 80+ LOT CARDS.','INVITE FRIENDS AND PARTNERS','LOAD HERE','HORSES','VEHICLES','MIXED GOODS','HORSE AUCTION','VINTAGE CAR AUCTION','GENERAL AUCTION','SAMPLE ONLY — NOT FOR SALE','DEMO — BIDDING DISABLED','VIEW AUCTION','LOAD LOTS','MY AUCTIONS','MY GROUP AUCTIONS','NEW ACCOUNT','ACCOUNT DETAILS','SIGN IN','FORGOT PASSWORD','BID','PRE-BID','MAX BID','SET','SAVE','CANCEL','PUBLISH','SEARCH WEBSITE','BACK TO MY AUCTIONS','START YOUR OWN AUCTION BUSINESS RIGHT HERE','THE SELLER WILL CONTACT THE HIGHEST BIDDER AFTER THE AUCTION.','EXAMPLE HORSE LOT WITH PHOTOGRAPHS AND DETAILS.','EXAMPLE VEHICLE LOT WITH PHOTOGRAPHS AND DETAILS.','EXAMPLE LOT FOR A MIXED AUCTION EVENT.'];
const rows={
sk:'Jazyk|Registrácia – môj účet|Aukcie klívií|Skupinové aukcie|Diskusie o klíviách|Pravidlá a podmienky|Vytvorte si vlastné podujatie|Najlepších 10|Správa|Vytvoriť|Vytvorte si vlastnú online aukciu|Vytvorte • Pripravte • Riaďte vlastnú aukciu|Pripravte a otestujte podujatie pred spustením|Vytvorte si vlastné aukčné podujatie s viac ako 80 kartami položiek.|Pozvite priateľov a partnerov|Pridať tu|Kone|Vozidlá|Rôzny tovar|Aukcia koní|Aukcia historických áut|Všeobecná aukcia|Len ukážka – nie je na predaj|Ukážka – prihadzovanie vypnuté|Zobraziť aukciu|Pridať položky|Moje aukcie|Moje skupinové aukcie|Nový účet|Údaje účtu|Prihlásiť sa|Zabudnuté heslo|Prihodiť|Predbežná ponuka|Maximálna ponuka|Nastaviť|Uložiť|Zrušiť|Zverejniť|Hľadať na webe|Späť na moje aukcie|Začnite tu podnikať s vlastnými aukciami|Predajca po aukcii kontaktuje záujemcu s najvyššou ponukou.|Ukážka položky s koňom, fotografiami a podrobnosťami.|Ukážka položky s vozidlom, fotografiami a podrobnosťami.|Ukážková položka pre zmiešanú aukciu.',
af:'Taal|Registreer - my rekening|Clivia-veilings|Groepveilings|Clivia-geselsies|Reëls en bepalings|Skep jou eie geleentheid|Beste 10|Admin|Skep|Skep jou eie aanlyn veiling|Skep • Bou • Bestuur jou eie veiling|Bou en toets jou geleentheid voordat dit begin|Bou jou eie veilinggeleentheid met 80+ lotkaarte.|Nooi vriende en vennote|Laai hier|Perde|Voertuie|Gemengde goedere|Perdeveiling|Klassieke motorveiling|Algemene veiling|Slegs voorbeeld — nie te koop nie|Demo — bieding gedeaktiveer|Bekyk veiling|Laai lotte|My veilings|My groepveilings|Nuwe rekening|Rekeningbesonderhede|Meld aan|Wagwoord vergeet|Bied|Voorafbod|Maksimumbod|Stel|Stoor|Kanselleer|Publiseer|Soek webwerf|Terug na my veilings|Begin jou eie veilingbesigheid hier|Die verkoper sal die hoogste bieër ná die veiling kontak.|Voorbeeld van ’n perdelot met foto’s en besonderhede.|Voorbeeld van ’n voertuiglot met foto’s en besonderhede.|Voorbeeldlot vir ’n gemengde veiling.',
fr:'Langue|Inscription - mon compte|Enchères de clivias|Enchères de groupe|Discussions Clivia|Règles et conditions|Créez votre événement|Top 10|Administration|Créer|Créez vos propres enchères en ligne|Créer • Construire • Gérer vos enchères|Préparez et testez votre événement avant son lancement|Créez votre événement avec plus de 80 fiches de lots.|Invitez amis et partenaires|Ajouter ici|Chevaux|Véhicules|Articles divers|Vente de chevaux|Vente de voitures anciennes|Vente générale|Exemple uniquement — pas à vendre|Démo — enchères désactivées|Voir les enchères|Ajouter des lots|Mes enchères|Mes enchères de groupe|Nouveau compte|Informations du compte|Connexion|Mot de passe oublié|Enchérir|Pré-enchère|Enchère maximale|Définir|Enregistrer|Annuler|Publier|Rechercher sur le site|Retour à mes enchères|Lancez votre activité de vente aux enchères ici|Le vendeur contactera le meilleur enchérisseur après la vente.|Exemple de lot de chevaux avec photos et détails.|Exemple de lot de véhicules avec photos et détails.|Exemple de lot pour une vente mixte.',
de:'Sprache|Registrierung - mein Konto|Clivia-Auktionen|Gruppenauktionen|Clivia-Chat|Regeln und Bedingungen|Eigene Veranstaltung erstellen|Top 10|Verwaltung|Erstellen|Eigene Online-Auktion erstellen|Erstellen • Aufbauen • Eigene Auktion leiten|Veranstaltung vor dem Start aufbauen und testen|Eigene Auktion mit über 80 Loskarten erstellen.|Freunde und Partner einladen|Hier hinzufügen|Pferde|Fahrzeuge|Gemischte Waren|Pferdeauktion|Oldtimerauktion|Allgemeine Auktion|Nur Beispiel — nicht zu verkaufen|Demo — Gebote deaktiviert|Auktion ansehen|Lose hinzufügen|Meine Auktionen|Meine Gruppenauktionen|Neues Konto|Kontodaten|Anmelden|Passwort vergessen|Bieten|Vorgebot|Höchstgebot|Festlegen|Speichern|Abbrechen|Veröffentlichen|Website durchsuchen|Zurück zu meinen Auktionen|Starten Sie hier Ihr eigenes Auktionsgeschäft|Der Verkäufer kontaktiert den Höchstbietenden nach der Auktion.|Beispiel eines Pferdeloses mit Fotos und Details.|Beispiel eines Fahrzeugloses mit Fotos und Details.|Beispiellos für eine gemischte Auktion.',
es:'Idioma|Registro - mi cuenta|Subastas de clivias|Subastas de grupo|Chats de Clivia|Reglas y condiciones|Crea tu propio evento|Los 10 mejores|Administración|Crear|Crea tu propia subasta en línea|Crea • Prepara • Gestiona tu subasta|Prepara y prueba tu evento antes de iniciarlo|Crea tu evento de subasta con más de 80 fichas de lotes.|Invita a amigos y socios|Añadir aquí|Caballos|Vehículos|Artículos variados|Subasta de caballos|Subasta de coches clásicos|Subasta general|Solo ejemplo — no está en venta|Demo — pujas desactivadas|Ver subasta|Añadir lotes|Mis subastas|Mis subastas de grupo|Nueva cuenta|Datos de la cuenta|Iniciar sesión|Olvidé mi contraseña|Pujar|Puja previa|Puja máxima|Establecer|Guardar|Cancelar|Publicar|Buscar en el sitio|Volver a mis subastas|Inicia aquí tu propio negocio de subastas|El vendedor contactará al mejor postor después de la subasta.|Ejemplo de lote de caballos con fotos y detalles.|Ejemplo de lote de vehículos con fotos y detalles.|Ejemplo de lote para una subasta mixta.',
pt:'Idioma|Registo - minha conta|Leilões de clívias|Leilões de grupo|Chats de Clivia|Regras e condições|Crie o seu próprio evento|Top 10|Administração|Criar|Crie o seu próprio leilão online|Criar • Preparar • Gerir o seu leilão|Prepare e teste o seu evento antes do início|Crie o seu evento com mais de 80 cartões de lotes.|Convide amigos e parceiros|Adicionar aqui|Cavalos|Veículos|Artigos variados|Leilão de cavalos|Leilão de carros clássicos|Leilão geral|Apenas exemplo — não está à venda|Demo — licitações desativadas|Ver leilão|Adicionar lotes|Os meus leilões|Os meus leilões de grupo|Nova conta|Dados da conta|Iniciar sessão|Esqueci a palavra-passe|Licitar|Licitação prévia|Licitação máxima|Definir|Guardar|Cancelar|Publicar|Pesquisar no site|Voltar aos meus leilões|Inicie aqui o seu negócio de leilões|O vendedor contactará o maior licitante após o leilão.|Exemplo de lote de cavalos com fotos e detalhes.|Exemplo de lote de veículos com fotos e detalhes.|Exemplo de lote para um leilão misto.',
zh:'语言|注册 - 我的账户|君子兰拍卖|团体拍卖|君子兰聊天|规则与条款|创建自己的活动|前十名|管理|创建|创建自己的在线拍卖|创建 • 筹备 • 运营自己的拍卖|上线前创建并测试活动|创建拥有80多个拍品卡的拍卖活动。|邀请朋友和合作伙伴|在此添加|马匹|车辆|各类物品|马匹拍卖|经典汽车拍卖|综合拍卖|仅供示例 — 不出售|演示 — 禁止出价|查看拍卖|添加拍品|我的拍卖|我的团体拍卖|新账户|账户详情|登录|忘记密码|出价|预先出价|最高出价|设置|保存|取消|发布|搜索网站|返回我的拍卖|在这里开启自己的拍卖业务|拍卖结束后，卖家将联系最高出价者。|带有照片和详情的马匹拍品示例。|带有照片和详情的车辆拍品示例。|综合拍卖的拍品示例。',
ja:'言語|登録 - マイアカウント|クリビアオークション|グループオークション|クリビアチャット|規則と利用条件|イベントを作成|ベスト10|管理|作成|オンラインオークションを作成|作成 • 準備 • 運営|公開前にイベントを作成してテスト|80以上の出品カードでオークションを作成。|友人やパートナーを招待|ここから出品|馬|車両|さまざまな商品|馬のオークション|クラシックカーオークション|総合オークション|サンプルのみ — 販売対象外|デモ — 入札不可|オークションを見る|出品を追加|マイオークション|マイグループオークション|新規アカウント|アカウント詳細|ログイン|パスワードを忘れた|入札|事前入札|最高入札額|設定|保存|キャンセル|公開|サイト内検索|マイオークションに戻る|ここからオークション事業を始める|オークション終了後、売り手が最高入札者に連絡します。|写真と詳細付きの馬の出品例。|写真と詳細付きの車両の出品例。|総合オークションの出品例。',
ar:'اللغة|التسجيل - حسابي|مزادات الكليفيا|مزادات المجموعات|دردشة الكليفيا|القواعد والشروط|أنشئ حدثك الخاص|أفضل 10|الإدارة|إنشاء|أنشئ مزادك الإلكتروني الخاص|أنشئ • جهز • أدِر مزادك|جهز واختبر حدثك قبل إطلاقه|أنشئ مزادك بأكثر من 80 بطاقة عرض.|ادعُ الأصدقاء والشركاء|أضف هنا|خيول|مركبات|سلع متنوعة|مزاد الخيول|مزاد السيارات الكلاسيكية|مزاد عام|مثال فقط — ليس للبيع|عرض تجريبي — المزايدة معطلة|عرض المزاد|إضافة المعروضات|مزاداتي|مزادات مجموعاتي|حساب جديد|تفاصيل الحساب|تسجيل الدخول|نسيت كلمة المرور|زايد|مزايدة مسبقة|الحد الأقصى للمزايدة|تحديد|حفظ|إلغاء|نشر|البحث في الموقع|العودة إلى مزاداتي|ابدأ مشروع المزادات الخاص بك هنا|سيتواصل البائع مع صاحب أعلى عرض بعد المزاد.|مثال لعرض خيول مع صور وتفاصيل.|مثال لعرض مركبات مع صور وتفاصيل.|مثال لعرض في مزاد متنوع.',
hi:'भाषा|पंजीकरण - मेरा खाता|क्लिविया नीलामी|समूह नीलामी|क्लिविया चैट|नियम और शर्तें|अपना आयोजन बनाएं|शीर्ष 10|प्रशासन|बनाएं|अपनी ऑनलाइन नीलामी बनाएं|बनाएं • तैयार करें • अपनी नीलामी चलाएं|शुरू करने से पहले आयोजन तैयार करें और जांचें|80 से अधिक लॉट कार्ड के साथ अपनी नीलामी बनाएं।|दोस्तों और साझेदारों को आमंत्रित करें|यहां जोड़ें|घोड़े|वाहन|विविध सामान|घोड़ों की नीलामी|पुरानी क्लासिक कारों की नीलामी|सामान्य नीलामी|केवल नमूना — बिक्री के लिए नहीं|डेमो — बोली बंद है|नीलामी देखें|लॉट जोड़ें|मेरी नीलामियां|मेरी समूह नीलामियां|नया खाता|खाते का विवरण|साइन इन|पासवर्ड भूल गए|बोली लगाएं|पूर्व बोली|अधिकतम बोली|तय करें|सहेजें|रद्द करें|प्रकाशित करें|वेबसाइट खोजें|मेरी नीलामियों पर लौटें|यहां से अपना नीलामी व्यवसाय शुरू करें|नीलामी के बाद विक्रेता सबसे ऊंची बोली लगाने वाले से संपर्क करेगा।|फोटो और विवरण के साथ घोड़े के लॉट का नमूना।|फोटो और विवरण के साथ वाहन लॉट का नमूना।|मिश्रित नीलामी के लिए लॉट का नमूना।',
nl:'Taal|Registreren - mijn account|Clivia-veilingen|Groepsveilingen|Clivia-chat|Regels en voorwaarden|Maak je eigen evenement|Top 10|Beheer|Maken|Maak je eigen online veiling|Maak • Bouw • Beheer je eigen veiling|Bouw en test je evenement voor de start|Maak je eigen veiling met meer dan 80 kavelkaarten.|Nodig vrienden en partners uit|Hier toevoegen|Paarden|Voertuigen|Diverse goederen|Paardenveiling|Veiling van klassieke auto’s|Algemene veiling|Alleen voorbeeld — niet te koop|Demo — bieden uitgeschakeld|Veiling bekijken|Kavels toevoegen|Mijn veilingen|Mijn groepsveilingen|Nieuw account|Accountgegevens|Inloggen|Wachtwoord vergeten|Bieden|Vooraf bieden|Maximumbod|Instellen|Opslaan|Annuleren|Publiceren|Website doorzoeken|Terug naar mijn veilingen|Start hier je eigen veilingbedrijf|De verkoper neemt na de veiling contact op met de hoogste bieder.|Voorbeeldkavel van een paard met foto’s en details.|Voorbeeldkavel van een voertuig met foto’s en details.|Voorbeeldkavel voor een gemengde veiling.'
};
const dictionaries=Object.fromEntries(Object.entries(rows).map(([lang,row])=>[lang,new Map(keys.map((k,i)=>[k,row.split('|')[i]]))]));
const sampleLabels={en:'SAMPLE LOT',sk:'UKÁŽKOVÁ POLOŽKA',af:'VOORBEELDLOT',fr:'LOT EXEMPLE',de:'BEISPIELLOS',es:'LOTE DE EJEMPLO',pt:'LOTE DE EXEMPLO',zh:'示例拍品',ja:'出品例',ar:'عرض تجريبي',hi:'नमूना लॉट',nl:'VOORBEELDKAVEL'};
for(let i=1;i<=3;i++){
 const key='SAMPLE LOT '+i;keys.push(key);
 for(const [code,dict] of Object.entries(dictionaries))dict.set(key,(sampleLabels[code]||'SAMPLE LOT')+' '+i);
}
const bannerLabels={sk:'KARTY POLOŽIEK',af:'LOTKAARTE',fr:'FICHES DE LOTS',de:'LOSKARTEN',es:'FICHAS DE LOTES',pt:'CARTÕES DE LOTES',zh:'拍品卡',ja:'出品カード',ar:'بطاقات العرض',hi:'लॉट कार्ड',nl:'KAVELKAARTEN'};
keys.push('LOT CARDS');
for(const [code,dict] of Object.entries(dictionaries))dict.set('LOT CARDS',bannerLabels[code]||'LOT CARDS');
const modelLanguages='ar bg bn cs da de el es fi fr he hi hr hu id it ja kn ko lt mr nl no pl pt ro ru sk sl sv ta te th tr uk vi zh zh-Hant'.split(' ');
const languages=['en','af','zu','xh','sw',...modelLanguages];
const labels=new Set(keys);
const aliases={'PREBID':'PRE-BID','MAXIMUM BID':'MAX BID','LOG IN':'SIGN IN','LOGIN':'SIGN IN','REGISTER':'NEW ACCOUNT'};
const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toUpperCase();
function keyOf(s){let k=norm(s).replace(/(?:\s*(?:🌺|🌸|🌼|🚗|🐂|🐎))+$/u,'').trim();return aliases[k]||k;}
function languageCode(raw){try{const tag=new Intl.Locale(raw);if(tag.language==='zh'&&(tag.script==='Hant'||['TW','HK','MO'].includes(tag.region)))return 'zh-Hant';return tag.language;}catch{return 'en';}}
let saved='';try{saved=localStorage.getItem('waPreferredLanguage')||'';}catch{}
const requestedLanguage=new URLSearchParams(location.search).get('lang');
let language=languages.includes(requestedLanguage)?requestedLanguage:saved&&languages.includes(saved)?saved:languageCode(navigator.languages?.[0]||navigator.language||'en');
if(languages.includes(requestedLanguage)){try{localStorage.setItem('waPreferredLanguage',requestedLanguage);}catch{}}
if(!languages.includes(language))language='en';
let generation=0, timer=0, translator=null, translatorLanguage='', busy=false;
const bar=document.createElement('div');bar.id='waLanguageBar';bar.setAttribute('translate','no');
const label=document.createElement('label');label.htmlFor='waLanguageChoice';label.textContent='🌐 Language';
const select=document.createElement('select');select.id='waLanguageChoice';
const builtInGroup=document.createElement('optgroup');builtInGroup.label='Built-in languages';
const deviceGroup=document.createElement('optgroup');deviceGroup.label=window.Translator?'Browser language model':'Use browser Translate';
for(const code of languages){const opt=document.createElement('option');opt.value=code;try{opt.textContent=new Intl.DisplayNames([code],{type:'language'}).of(code);}catch{opt.textContent=code;}(code==='en'||dictionaries[code]?builtInGroup:deviceGroup).append(opt);}
select.append(builtInGroup,deviceGroup);
select.value=language;
const translateButton=document.createElement('button');translateButton.type='button';translateButton.textContent='Translate public descriptions';
const status=document.createElement('div');status.id='waLanguageStatus';status.setAttribute('role','status');status.hidden=true;
bar.append(label,select,translateButton,status);
const top=document.querySelector('.app > .top');if(top)top.after(bar);else document.body.prepend(bar);
const wrapperClass='waOriginalLabel';
const eligible='button,a,label,h2,h3,.event80Text,.event80ShareCaption,.whatEventShareCaption,.cliviaTopShareCaption,.auctionLotShareCaption,#siteBrandTagline,#auctionTitleTop,#nextAuctionTop,#auctionStatus,#cliviaNavigationMenu span,.eventSampleCard .lotTop span,.event80Cards small,.eventSampleCard .lotBody p,.eventSampleCard .lotBody strong,.whatGroupGalleryMax span';
const excluded='#waLanguageBar,#publicEventName,#publicEventTagline,#publicEventDescription,.creatorPublicLotDetails h3,.whatGroupGalleryDetails h3,#pageAdmin,#cliviaPasswordRecoveryBox,#passwordRecoveryBox,script,style,select,textarea,[contenteditable=true],.creatorShortcutChildren,.waPublicTranslation';
const ariaBefore=new WeakMap();
function clearLabel(el){
 if(!el.hasAttribute('data-wa-label'))return;
 const wrap=Array.from(el.children).find(x=>x.classList.contains(wrapperClass));
 if(wrap)wrap.replaceWith(...wrap.childNodes);
 const translatedAria=el.getAttribute('data-wa-label');el.removeAttribute('data-wa-label');el.removeAttribute('data-wa-language');
 if(ariaBefore.has(el)){const old=ariaBefore.get(el);if(el.getAttribute('aria-label')===translatedAria){if(old===null)el.removeAttribute('aria-label');else el.setAttribute('aria-label',old);}ariaBefore.delete(el);}
}
function setLabel(el,translated){
 if(el.dataset.waLabel===translated&&el.dataset.waLanguage===language&&el.firstElementChild?.classList.contains(wrapperClass))return;
 clearLabel(el);
 const wrap=document.createElement('span');wrap.className=wrapperClass;
 wrap.append(...el.childNodes);el.append(wrap);el.dataset.waLabel=translated;el.dataset.waLanguage=language;
 if(el.matches('button,a,label')){ariaBefore.set(el,el.getAttribute('aria-label'));el.setAttribute('aria-label',translated);}
}
function visible(el){return !el.closest('[hidden],.hidden,[aria-hidden=true]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';}
function scan(){
 const dict=dictionaries[language];
 document.querySelectorAll('[data-wa-label]').forEach(el=>{
   const wrap=el.firstElementChild;
   if(!dict||!wrap?.classList.contains(wrapperClass)||!labels.has(keyOf(el.textContent))||el.dataset.waLanguage!==language)clearLabel(el);
 });
 if(!dict)return;
 for(const el of document.querySelectorAll(eligible)){
   if(el.closest(excluded)||el.closest('.waOriginalLabel')||!visible(el))continue;
   const k=keyOf(el.textContent),translated=dict.get(k);
   if(!translated)continue;
   const original=el.firstElementChild?.classList.contains(wrapperClass);
   // Restrict to static, exact UI phrases. Preserve live labels and JS textContent.
   if(!original&&el.children.length&&!(el.matches('.event80Text,.event80Cards small')))continue;
   setLabel(el,translated);
 }
}
function schedule(){if(timer)return;timer=setTimeout(()=>{timer=0;scan();schedulePublic();},150);}
function message(text){status.textContent=text;status.hidden=!text;}
function supportedLanguage(){return language!=='en'&&!!window.Translator&&modelLanguages.includes(language);}
let autoTimer=0,blockedLanguage='',rerun=false;
const translationCache=new Map(),translatedNodes=new WeakMap();
function refreshBar(){
 label.textContent='🌐 '+(dictionaries[language]?.get('LANGUAGE')||'Language');
 const supported=supportedLanguage();
 translateButton.hidden=!supported||(!!dictionaries[language]&&!eligibleDescriptions().length);
 translateButton.disabled=busy;
 translateButton.textContent=language==='sk'?'Zapnúť preklad':dictionaries[language]?'Translate descriptions':'Enable translation';
 if(language==='en')message('');
 else if(dictionaries[language])message('');
 else if(supported)message('Enable translation if your browser language model is not ready.');
 else message('Use your browser’s Translate option for this language.');
}
function clearTranslations(){document.querySelectorAll('.waPublicTranslation').forEach(x=>x.remove());}
function choose(){
 generation++;busy=false;blockedLanguage='';rerun=false;clearTimeout(autoTimer);autoTimer=0;clearTranslations();
 if(translator){try{translator.destroy();}catch{}translator=null;translatorLanguage='';}
 try{localStorage.setItem('waPreferredLanguage',language);}catch{}
 refreshBar();scan();schedulePublic();
}
select.addEventListener('change',()=>{language=select.value;const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',language);history.replaceState(history.state,'',url.pathname+url.search+url.hash);}choose();});
function sourceText(el){return el.textContent.trim();}
function eligibleDescriptions(){
 return [...document.querySelectorAll('[data-wa-public-description]')].filter(el=>visible(el)&&sourceText(el)&&sourceText(el).length<=3000);
}
function cleanStale(){
 for(const node of document.querySelectorAll('.waPublicTranslation')){
  const meta=translatedNodes.get(node);
  if(!meta||meta.target!==language||node.previousElementSibling!==meta.el||!meta.el.hasAttribute('data-wa-public-description')||sourceText(meta.el)!==meta.original)node.remove();
 }
}
function alreadyTranslated(el){
 const node=el.nextElementSibling, meta=node&&translatedNodes.get(node);
 return !!(meta&&meta.el===el&&meta.target===language&&meta.original===sourceText(el));
}
function schedulePublic(){
 cleanStale();
 translateButton.hidden=!supportedLanguage()||(!!dictionaries[language]&&!eligibleDescriptions().length);
 if(!supportedLanguage()||blockedLanguage===language||autoTimer)return;
 if(dictionaries[language]&&!eligibleDescriptions().some(el=>!alreadyTranslated(el)))return;
 if(busy){rerun=true;return;}
 autoTimer=setTimeout(()=>{autoTimer=0;void translatePublic(false);},350);
}
async function translatePublic(allowDownload){
 if(!supportedLanguage()||busy)return;
 const target=language,run=generation;
 const items=eligibleDescriptions().filter(el=>!alreadyTranslated(el)).slice(0,80);
 const needsLabels=!dictionaries[target];
 if(!items.length&&!needsLabels){if(allowDownload)message(target==='sk'?'Otvorte zverejnenú aukciu na preklad popisov.':'Open a published auction to translate its public descriptions.');return;}
 busy=true;translateButton.disabled=true;
 try{
  if(!translator||translatorLanguage!==target){
   const options={sourceLanguage:'en',targetLanguage:target};
   const availability=await window.Translator.availability(options);
   if(run!==generation)return;
   if(availability==='unavailable'){blockedLanguage=target;message('On-device translation is unavailable. Use your browser’s Translate option instead.');return;}
   if(availability!=='available'&&!allowDownload){blockedLanguage=target;message('Select the translation button once to download your browser’s language model.');return;}
   message('Preparing on-device translation…');
   const fresh=await window.Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>{if(run===generation)message('Downloading language model: '+Math.round(e.loaded*100)+'%');});}});
   if(run!==generation){fresh.destroy();return;}
   translator=fresh;translatorLanguage=target;
  }
  if(needsLabels){
   const dict=new Map();
   for(const key of keys){
    if(run!==generation)return;
    const rendered=await translator.translate(key);
    if(run!==generation)return;
    if(typeof rendered==='string'&&rendered.trim())dict.set(key,rendered);
   }
   dictionaries[target]=dict;scan();refreshBar();
  }
  let done=0;
  for(const el of items){
   if(run!==generation)return;
   if(!el.isConnected||!visible(el)||!el.hasAttribute('data-wa-public-description')||alreadyTranslated(el))continue;
   const original=sourceText(el);
   if(!original||original.length>3000)continue;
   const cacheKey=target+'\u0000'+original;
   let result=translationCache.get(cacheKey);
   if(result===undefined){
    result=await translator.translate(original);
    if(run!==generation)return;
    if(translationCache.size>=500)translationCache.delete(translationCache.keys().next().value);
    translationCache.set(cacheKey,result);
   }
   if(run!==generation)return;
   if(!el.isConnected||!visible(el)||!el.hasAttribute('data-wa-public-description')||sourceText(el)!==original||alreadyTranslated(el))continue;
   const p=document.createElement('div');p.className='waPublicTranslation';p.lang=target;p.dir='auto';p.textContent=result;
   p.setAttribute('aria-label','Machine translation: '+result);
   translatedNodes.set(p,{el,original,target});el.after(p);done++;
  }
  if(done)message('Automatic machine translations appear below the originals. Verify the original wording before bidding.');
  else if(needsLabels)message('');
  else if(allowDownload)message('No additional public descriptions could be translated.');
 }catch(e){if(run===generation){blockedLanguage=target;message('On-device translation is unavailable. Use your browser’s Translate option instead.');}}
 finally{
  if(run===generation){
   busy=false;translateButton.disabled=false;
   if(rerun){rerun=false;schedulePublic();}
   else if(items.length===80&&!blockedLanguage)schedulePublic();
  }
 }
}
translateButton.addEventListener('click',()=>{blockedLanguage='';clearTimeout(autoTimer);autoTimer=0;void translatePublic(true);});
const observer=new MutationObserver(records=>{
 // Ignore our own modifications; rescan when auctions or navigation are dynamically rendered.
 if(records.some(r=>!r.target.parentElement?.closest('#waLanguageBar,.waPublicTranslation')&&!r.target.closest?.('#waLanguageBar,.waPublicTranslation')&&
   (r.type==='attributes'||r.type==='characterData'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===3||!n.classList?.contains(wrapperClass)&&!n.classList?.contains('waPublicTranslation')))))schedule();
});
observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});
refreshBar();scan();schedulePublic();
})();
