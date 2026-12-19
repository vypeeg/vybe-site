/* =========================================================
   VYBE — storefront logic
   ========================================================= */
(function () {
  "use strict";

  var DATA = window.VYBE_CATALOG || { settings: { prices: {}, whatsapp: "201508016013", display: "01508016013" }, categories: [], posters: [] };

  /* حماية: لو منتجين ليهم نفس الـ ID (أو ID فاضي) بنخلي كل واحد ID فريد، عشان تغيير مقاس منتج مايبدّلش صور باقي المنتجات */
  (function () {
    var seen = {};
    (DATA.posters || []).forEach(function (p, i) {
      var base = String(p.id || "").trim() || ("poster-" + (i + 1));
      var id = base, n = 2;
      while (seen[id]) id = base + "-" + (n++);
      seen[id] = true;
      p.id = id;
    });
  })();

  /* كل المقاسات الممكنة. اللي بيظهر منها في الموقع بيتحدد من الأدمن (settings.sizeEnabled) ولازم يكون له سعر */
  var ALL_SZ = ["10x20", "15x20", "20x30", "30x40", "40x50"];
  var SZL = { "10x20": "\u202A10×20\u202C", "15x20": "\u202A15×20\u202C", "20x30": "\u202A20×30\u202C", "30x40": "\u202A30×40\u202C", "40x50": "\u202A40×50\u202C" };
  var SZR = { "10x20": [10, 20], "15x20": [15, 20], "20x30": [20, 30], "30x40": [30, 40], "40x50": [40, 50] };
  var FRAME_W = { "10x20": "30%", "15x20": "36%", "20x30": "42%", "30x40": "52%", "40x50": "60%" };

  function activeSizes() {
    var s = DATA.settings || {};
    var en = s.sizeEnabled || {};
    var pr = s.prices || {};
    var list = ALL_SZ.filter(function (sz) {
      var on = sz in en ? en[sz] !== false : (sz === "20x30" || sz === "30x40");
      return on && Number(pr[sz]) > 0;
    });
    return list.length ? list : ["30x40"];
  }
  var SZ = activeSizes();
  function validSize(sz) { return SZ.indexOf(sz) >= 0; }
  function fallbackSize() { return SZ.indexOf("30x40") >= 0 ? "30x40" : SZ[0]; }

  var GOV = {
    ar: ["القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الشرقية", "الدقهلية", "الغربية", "المنوفية", "البحيرة", "كفر الشيخ", "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "شمال سيناء", "جنوب سيناء", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح"],
    en: ["Cairo", "Giza", "Alexandria", "Qalyubia", "Sharqia", "Dakahlia", "Gharbia", "Monufia", "Beheira", "Kafr El Sheikh", "Damietta", "Port Said", "Ismailia", "Suez", "North Sinai", "South Sinai", "Faiyum", "Beni Suef", "Minya", "Assiut", "Sohag", "Qena", "Luxor", "Aswan", "Red Sea", "New Valley", "Matrouh"]
  };

  var WA_MSG = {
    ar: {
      float: "أهلاً VYBE، عايز أسأل عن التصاميم.",
      clinic: "أهلاً VYBE، عندي عيادة وعايز أعرف تفاصيل اللوحات المخصصة.",
      start: "أهلاً VYBE، عايز أبدأ طلب.",
      question: "أهلاً VYBE، عندي سؤال.",
      footer: "أهلاً VYBE، عايز أتواصل معاكم.",
      custom: "أهلاً VYBE، عندي فكرة تصميم مخصوص وعايز أعرف التفاصيل."
    },
    en: {
      float: "Hello VYBE, I have a question about the designs.",
      clinic: "Hello VYBE, I have a clinic and would like details about custom pieces.",
      start: "Hello VYBE, I'd like to place an order.",
      question: "Hello VYBE, I have a question.",
      footer: "Hello VYBE, I'd like to get in touch.",
      custom: "Hello VYBE, I have a custom design idea and would like details."
    }
  };

  var I18N = {
    ar: {
      dir: "rtl",
      "meta.title": "VYBE — فن يليق بجدرانك | بوسترات بإطارات جاهزة للتعليق",
      "meta.desc": "بوسترات فنية بإطارات جاهزة للتعليق، تُصنع بعناية وتوصل لباب بيتك. اختر تصميمك أو ابدأ من صورتك. شحن لكل محافظات مصر، ومقدّم الشحن فودافون كاش والباقي عند الاستلام.",
      "a11y.skip": "تخطى إلى المحتوى",

      "nav.collection": "التصاميم",
      "nav.studio": "جرّب صورتك",
      "nav.sizes": "المقاسات",
      "nav.clinics": "للعيادات",
      "nav.order": "طريقة الطلب",
      "nav.faq": "أسئلة",
      "nav.cart": "السلة",
      "nav.menu": "القائمة",
      "nav.close": "إغلاق",
      "nav.lang": "English",
      "nav.themeDark": "تبديل الوضع الداكن",
      "nav.themeLight": "تبديل الوضع الفاتح",
      "nav.home": "الرئيسية",
      "nav.about": "عن VYBE",
      "nav.flags": "أعلام",
      "nav.frames": "براويز",
      "nav.led": "ليد",
      "nav.decor": "ديكور",
      "nav.home-decor": "ديكور",
      "home.flags.soon": "قريبًا",
      "home.hub.lead": "VYBE بيت واحد، وقسم لكل ذوق: براويز، أعلام، ليد، وديكور. اختار قسمك وشوف كل اللي فيه.",
      "home.deptCta": "اختار القسم",
      "home.depts.eyebrow": "VYBE — الأقسام",
      "home.depts.title": "اختار قسمك",
      "home.depts.lead": "كل قسم ليه صفحته ومنتجاته لوحده. اختار القسم اللي بتدوّر عليه.",
      "home.dept.framesSub": "بوسترات وبراويز حائط جاهزة للتعليق",
      "dept.switch": "أنت في قسم:",
      "dept.ready": "جاهز دلوقتي",
      "dept.soon": "قريبًا",
      "dept.enter": "ادخل القسم",
      "dept.frames.desc": "لوحات وبوسترات بإطارات جاهزة للتعليق على الحيطة",
      "dept.flags.desc": "أعلام قماش بتصاميم مختلفة تدي أي مكان شخصية",
      "dept.led.desc": "إضاءة ليد ونيون تنوّر أي ركن وتغيّر جو المكان",
      "dept.decor.desc": "قطع ديكور بتكمل شكل أي مكان",
      "dept.comingTitle": "القسم ده لسه بيجهّز",
      "dept.comingText": "بنجهّز منتجات قسم {name}، وأول ما تنزل هتظهر هنا على طول. لحد كده جرّب قسم البراويز الجاهز دلوقتي.",
      "footer.admin": "لوحة الإدارة",

      "offers.eyebrow": "عروض الافتتاح",
      "offers.title": "ابدأ مع VYBE بعرض خاص.",
      "offers.lead": "عروض لفترة الافتتاح على مختارات من التصاميم والبراويز الثلاثية.",
      "offers.1t": "خصم الافتتاح",
      "offers.1d": "عروض على مختارات من التصاميم.",
      "offers.2t": "شحن لكل مصر",
      "offers.2d": "لـ27 محافظة، ومقدّم الشحن فودافون كاش.",
      "offers.3t": "براويز ثلاثية",
      "offers.3d": "3 لوحات تكمل بعضها على حيطة واحدة.",
      "offers.all": "كل المنتجات",

      "home.best.eyebrow": "الأكثر طلباً",
      "home.best.title": "الأكثر مبيعاً",
      "home.best.lead": "التصاميم اللي بيعطلبوها أكتر من VYBE.",
      "home.offers.eyebrow": "عروض الافتتاح",
      "home.offers.title": "العروض",
      "home.offers.lead": "السعر قبل الخصم والسعر بعده واضحين على كل لوحة.",
      "home.cat.eyebrow": "تصفّح حسب القسم",
      "home.cat.lead": "كل قسم وليه رفّ — اضغط «عرض الكل» تشوف كل تصاميم القسم.",
      "home.cats.title": "تسوّق حسب الفئة",
      "home.cats.lead": "اختار الفئة وشوف كل تصاميمها على طول.",
      "home.viewAll": "عرض الكل",
      "home.seeMore": "شوف المزيد",
      "home.showLess": "اعرض أقل",
      "card.before": "قبل:",
      "card.save": "وفّر",

      "products.eyebrow": "كل المنتجات",
      "products.title": "بوسترات، نيون، وبراويز ثلاثية.",
      "products.lead": "اختار التصنيف، حدد المقاس، والسعر بيتحدث فورًا. الشحن يُحسب حسب المحافظة ويظهر في السلة.",

      "about.eyebrow": "عن VYBE",
      "about.title": "فن يليق بحكايتك.",
      "about.lead": "VYBE براند مصري متخصص في البوسترات الفنية، النيون، والبراويز الثلاثية. بنختار التصاميم بعناية، وبنطبعها بجودة عالية وإطار جاهز للتعليق — عشان الحيطة تبقى ليها شخصية.",
      "about.1t": "تصاميم مختارة",
      "about.1d": "بوسترات عادية، نيون، وبراويز ثلاثية.",
      "about.2t": "إطار جاهز للتعليق",
      "about.2d": "تفتح العلبة وتعلّقها.",
      "about.4t": "خدمة على واتساب",
      "about.4d": "نساعدك تختار المقاس والتصميم.",

      "reviews.eyebrow": "آراء العملاء",
      "reviews.title": "كلامهم عن VYBE.",
      "reviews.lead": "تجارب حقيقية من عملاء استلموا قطعهم وعلّقوها في بيوتهم وعياداتهم.",
      "reviews.1n": "منال — القاهرة",
      "reviews.1q": "«الجودة أحلى من المتوقع، والتغليف وصل سليم. البرواز الثلاثي غيّر شكل الصالة.»",
      "reviews.2n": "د. أحمد — الإسكندرية",
      "reviews.2q": "«طلبت لوحات للعيادة، التصميم طلع احترافي جدًا والمرضى سألوني عنه.»",
      "reviews.3n": "يوسف — الجيزة",
      "reviews.3q": "«بوستر النيون طلع زي الصور بالظبط، وهطلب تاني أكيد.»",

      "cta.title": "عندك سؤال أو عايز تصميم مخصوص؟",
      "cta.text": "كلمنا على واتساب وهنساعدك تختار المقاس والتصميم المناسب.",

      announce: ["شحن لكل محافظات مصر", "مقدّم الشحن فودافون كاش", "إطار جاهز للتعليق", "تصميم مخصص حسب الطلب"],

      "hero.eyebrow": "VYBE ART HOUSE — القاهرة",
      "hero.title1": "فنّ يليق",
      "hero.title2": "بحكايتك.",
      "hero.lead": "بوسترات فنية بإطارات جاهزة للتعليق، تُصنع بعناية وتوصل لباب بيتك. اختر تصميمك أو ابدأ من صورتك، والباقي علينا.",
      "hero.cta1": "تسوّق التصاميم",
      "hero.cta2": "جرّب صورتك",
      "hero.stat1": "مقاسات",
      "hero.stat2": "تصاميم",
      "hero.stat3": "محافظة",
      "hero.caption": "مختارات — 01",

      "features.1t": "إطار جاهز للتعليق",
      "features.1d": "تفتح العلبة وتعلّقها.",
      "features.2t": "مقدّم الشحن فودافون كاش",
      "features.2d": "وباقي المبلغ كاش عند الاستلام.",
      "features.3t": "شحن لكل مصر",
      "features.3d": "لـ27 محافظة.",
      "features.4t": "جودة مدروسة",
      "features.4d": "طباعة وتغليف يحمي اللوحة.",

      "collection.eyebrow": "01 — المختارات",
      "collection.title": "تصاميم مختارة بعناية.",
      "collection.lead": "كل لوحة تُطبع بإطار جاهز للتعليق. اختر المقاس اللي يناسب مساحتك، والسعر بيتحدث فورًا.",
      "collection.note": "الأسعار شاملة الإطار",
      "collection.all": "الكل",
      "collection.add": "أضف للسلة",
      "collection.from": "يبدأ من",
      "collection.badge": "إطار جاهز",
      "collection.empty": "لا توجد تصاميم في القسم ده.",
      "collection.ctaTitle": "عندك فكرة مختلفة؟",
      "collection.ctaText": "نصمم لك لوحة على مقاسك وألوانك.",
      "collection.ctaBtn": "كلمنا على واتساب",
      "collection.unit": "جنيه",
      "products.search": "ابحث عن تصميم...",
      "products.priceAll": "كل الأسعار",
      "products.price200": "200 جنيه",
      "products.price330": "330 جنيه",
      "products.noResults": "مفيش نتايج. جرّب كلمة تانية.",
      "products.emptyTitle": "مش لاقي اللي بتدوّر عليه؟",
      "products.reset": "امسح البحث والفلتر",
      "products.showMore": "عرض المزيد",
      "quick.view": "نظرة سريعة",
      "quick.added": "تمت الإضافة للسلة",
      "products.sortLabel": "رتّب حسب",
      "products.sortFeatured": "الأبرز",
      "products.sortNewest": "الأحدث",
      "products.sortName": "الاسم أ-ي",
      "products.sortPriceAsc": "السعر: من الأقل",
      "products.sortPriceDesc": "السعر: من الأعلى",
      "products.designOne": "تصميم",
      "products.designMany": "تصاميم",

      "studio.eyebrow": "02 — الاستوديو",
      "studio.title": "شوف صورتك على الحائط قبل ما تطلب.",
      "studio.lead": "ارفع صورتك، اختر المقاس ولون الإطار، وشوف النتيجة مباشرة. الصورة تفضل على جهازك ومش بتترفع لأي سيرفر.",
      "studio.live": "معاينة مباشرة",
      "studio.upload": "ارفع صورتك",
      "studio.uploadHint": "JPG أو PNG — تفضل على جهازك",
      "studio.change": "تغيير الصورة",
      "studio.placeholder": "صورتك هتظهر هنا",
      "studio.drag": "اسحب الصورة لضبط مكانها",
      "studio.containHint": "الصورة كاملة داخل الإطار",
      "studio.size": "المقاس",
      "studio.frame": "لون الإطار",
      "studio.black": "أسود",
      "studio.white": "أبيض",
      "studio.oak": "خشبي",
      "studio.fit": "طريقة العرض",
      "studio.cover": "تملّي الإطار",
      "studio.contain": "الصورة كاملة",
      "studio.mat": "هامش أبيض حوالين الصورة",
      "studio.quality": "جودة الطباعة المتوقعة",
      "studio.qGood": "ممتازة",
      "studio.qMid": "جيدة",
      "studio.qLow": "منخفضة",
      "studio.qGoodText": "دقة الصورة كافية للمقاس ده.",
      "studio.qMidText": "هتتطبع كويس، لكن التفاصيل الدقيقة ممكن تقل شوية.",
      "studio.qLowText": "الصورة صغيرة على المقاس ده. جرّب مقاس أصغر أو صورة أوضح.",
      "studio.qEmpty": "ارفع صورة عشان نقدّر جودة الطباعة.",
      "studio.price": "سعر المقاس",
      "studio.add": "أضف إلى السلة",
      "studio.needPhoto": "ارفع صورة الأول.",
      "studio.privacy": "صورتك لا تُرفع لأي سيرفر — تفضل على جهازك.",
      "studio.badFile": "الصورة دي مش مدعومة. جرّب JPG أو PNG.",
      "studio.photoAdded": "تم رفع الصورة.",

      "sizes.eyebrow": "03 — المقاسات",
      "sizes.title": "مقاسان. إطار واحد يليق.",
      "sizes.lead": "الأشكال مرسومة بالنسبة الحقيقية بين المقاسات، وكل سعر شامل الإطار.",
      "sizes.note1": "الشحن يُحسب حسب المحافظة ويظهر في السلة.",
      "sizes.note2": "مقدّم الشحن فودافون كاش.",
      "sizes.popular": "الأكثر طلبًا",
      "sizes.desc1": "للمكتب، الرف، أو جانب السرير.",
      "sizes.desc2": "الاختيار الأنسب للصالة أو غرفة النوم.",
      "sizes.desc3": "لحيطة كبيرة أو تصميم فيه تفاصيل وكتابة كتير.",
      "sizes.d10x20": "مقاس صغير للرف أو الطاولة أو الهدايا.",
      "sizes.d15x20": "مقاس صغير مناسب للمكتب أو الرف.",
      "sizes.d20x30": "للمكتب، الرف، أو جانب السرير.",
      "sizes.d30x40": "الاختيار الأنسب للصالة أو غرفة النوم.",
      "sizes.d40x50": "لحيطة كبيرة أو تصميم فيه تفاصيل وكتابة كتير.",
      "sizes.cm": "سم",
      "sizes.pick": "اختر تصميمك",

      "values.1t": "طباعة واضحة",
      "values.1d": "ألوان متوازنة وتفاصيل نظيفة.",
      "values.2t": "إطار خفيف",
      "values.2d": "جاهز للتعليق بمسمار واحد.",
      "values.3t": "تغليف آمن",
      "values.3d": "يوصل لبابك بدون خدوش.",

      "clinics.eyebrow": "04 — للعيادات",
      "clinics.title": "جدران العيادة... أول انطباع.",
      "clinics.lead": "لوحات تليق بتخصصك وتخلّي العيادة أهدى وأكثر احترافية. من الاستقبال لغرفة الكشف.",
      "clinics.1": "اسم الطبيب أو شعار العيادة على اللوحة.",
      "clinics.2": "ألوان وتصميم متناسقين مع هوية العيادة.",
      "clinics.3": "3 لوحات أو أكثر للاستقبال وغرفة الكشف بسعر خاص.",
      "clinics.4": "تصميم مخصص حسب الطلب.",
      "clinics.cta": "اطلب عرض لعيادتك",
      "clinics.stamp": "تصميم مخصص",

      "order.eyebrow": "05 — الطلب",
      "order.title": "من الشاشة لباب البيت.",
      "order.cta": "ابدأ طلبك الآن",
      "order.1t": "اختر وأضف للسلة",
      "order.1d": "من التصاميم الجاهزة أو من صورتك الخاصة.",
      "order.2t": "اكتب بياناتك",
      "order.2d": "الاسم، الموبايل، المحافظة، والعنوان بالتفصيل.",
      "order.3t": "أكد الطلب",
      "order.3d": "الطلب بيتسجل على الموقع، ومقدّم الشحن بفودافون كاش والباقي كاش عند الاستلام.",

      "faq.eyebrow": "06 — أسئلة",
      "faq.title": "كل اللي محتاج تعرفه.",
      "faq.lead": "ولو لسه عندك سؤال، كلمنا على واتساب وهنرد عليك بسرعة.",
      "faq.contactTitle": "لسه عندك سؤال؟",
      "faq.contactText": "كلمنا ونرد عليك في أسرع وقت.",
      "faq.contactBtn": "تواصل على واتساب",
      "faq.q1": "هل يوجد عربون؟",
      "faq.a1": "في الدفع عند الاستلام بتحوّل الشحن بس مقدّمًا على فودافون كاش، والباقي كاش لما تستلم. وتقدر كمان تدفع المبلغ كله فودافون كاش.",
      "faq.q2": "الشحن بيوصل لكل المحافظات؟",
      "faq.a2": "نعم، لـ27 محافظة. تكلفة الشحن تُحسب حسب المحافظة وتظهر في السلة قبل تأكيد الطلب.",
      "faq.q3": "إزاي أختار المقاس المناسب؟",
      "faq.a3": "20×30 للمكتب والرف، و30×40 للحيطة العادية أو التصميم اللي فيه تفاصيل وكتابة أكتر.",
      "faq.q4": "ينفع أطلب تصميم مخصوص؟",
      "faq.a4": "أكيد. ابعتلنا الفكرة أو الصورة على واتساب، والسعر يحدد حسب التصميم.",
      "faq.q5": "الصورة اللي برفعها بتتحفظ؟",
      "faq.a5": "لا. معاينة الصورة تتم على جهازك فقط. لو طلبت صورتك الخاصة، ابعتها لنا على واتساب بعد تأكيد الطلب ومعاها رقم الطلب.",
      "faq.q6": "اللوحة بتوصل جاهزة للتعليق؟",
      "faq.a6": "نعم، الإطار مركب واللوحة جاهزة للتعليق.",

      "footer.tagline": "فن يليق بجدرانك. بوسترات بإطارات جاهزة للتعليق، توصل لبابك.",
      "footer.explore": "استكشف",
      "footer.contact": "تواصل",
      "footer.phoneLabel": "واتساب / موبايل",
      "footer.whatsapp": "راسلنا على واتساب",
      "footer.ship": "شحن لكل محافظات مصر",
      "footer.cod": "المقدّم فودافون كاش والباقي عند الاستلام",
      "footer.follow": "تابعنا",
      "footer.rights": "جميع الحقوق محفوظة.",
      "footer.madeIn": "صُنع بعناية في القاهرة.",
      "footer.top": "لأعلى الصفحة",
      "wa.float": "واتساب",

      "cart.title": "سلة الطلبات",
      "cart.step1": "السلة",
      "cart.step2": "المراجعة",
      "cart.emptyTitle": "سلتك فاضية.",
      "cart.emptyText": "لسه مضفتش أي لوحة. ابدأ من التصاميم أو جرّب صورتك.",
      "cart.emptyBtn": "تصفح التصاميم",
      "cart.remove": "حذف",
      "cart.qty": "الكمية",
      "cart.inc": "زيادة الكمية",
      "cart.dec": "تقليل الكمية",
      "cart.subtotal": "إجمالي المنتجات",
      "cart.shipping": "الشحن",
      "cart.grandTotal": "الإجمالي",
      "cart.deposit": "تحويل فودافون كاش",
      "cart.remaining": "الباقي عند الاستلام",
      "cart.shipNote": "في الدفع عند الاستلام بتحوّل الشحن مقدّمًا، والباقي كاش لما تستلم.",
      "cart.formTitle": "بيانات التوصيل",
      "cart.name": "الاسم",
      "cart.phone": "رقم الموبايل",
      "cart.phoneHint": "لازم يكون الرقم عليه واتساب — هنتواصل معاك عليه لتأكيد الطلب وتحويل الشحن.",
      "cart.gov": "المحافظة",
      "cart.govPick": "اختر المحافظة",
      "cart.city": "المدينة / المنطقة",
      "cart.addr": "العنوان بالتفصيل",
      "cart.notes": "ملاحظات (اختياري)",
      "cart.delivery": "طريقة الاستلام",
      "cart.deliveryHome": "شحن للمنزل",
      "cart.deliveryPickup": "استلام من القاهرة",
      "cart.payment": "طريقة الدفع",
      "cart.payCod": "الدفع عند الاستلام",
      "cart.payHintFull": "بعد تأكيد الطلب على واتساب حوّل المبلغ كله على فودافون كاش 01006935540.",
      "cart.payVodafone": "فودافون كاش (المبلغ كله)",
      "cart.payInstapay": "إنستاباي (قريبًا)",
      "cart.payHint": "بعد تأكيد الطلب على واتساب حوّل الشحن بس على فودافون كاش 01006935540، وباقي المبلغ كاش عند الاستلام.",
      "cart.errName": "اكتب اسمك.",
      "cart.errPhone": "اكتب رقم موبايل مصري صحيح (11 رقم) عليه واتساب.",
      "cart.errGov": "اختر المحافظة.",
      "cart.errCity": "اكتب المدينة أو المنطقة.",
      "cart.errAddr": "اكتب العنوان.",
      "cart.review": "راجع الطلب",
      "cart.clear": "تفريغ السلة",
      "cart.readyTitle": "راجع طلبك وأكده.",
      "cart.readyHint": "اتأكد إن رقمك عليه واتساب، وبعدين أكّد الطلب. هنتواصل معاك على واتساب للتأكيد وطلب تحويل الشحن.",
      "cart.confirm": "تأكيد الطلب",
      "cart.sending": "جاري إرسال الطلب...",
      "cart.failed": "الطلب متسجلش. اتأكد من النت وجرّب تاني، أو ابعته على واتساب.",
      "cart.doneTitle": "تم استلام طلبك.",
      "cart.doneText": "حوّل المبلغ ده على فودافون كاش 01006935540 واحتفظ برقم الطلب وإيصال التحويل. هنتواصل معاك على واتساب الرقم اللي كتبته لتأكيد الطلب.",
      "cart.donePhoto": "فاضل تبعت لنا صورتك على واتساب عشان نطبعها.",
      "cart.sendPhoto": "ابعت الصورة على واتساب",
      "cart.doneBtn": "تمام",
      "cart.openWa": "أرسل الطلب على واتساب",
      "cart.copy": "نسخ الرسالة",
      "cart.back": "تعديل الطلب",
      "cart.trust1": "المقدّم فودافون كاش",
      "cart.trust2": "شحن لكل المحافظات",
      "cart.custom": "صورتي الخاصة",
      "cart.close": "إغلاق السلة",

      "frame.black": "فريم أسود",
      "frame.white": "فريم أبيض",
      "frame.oak": "فريم خشبي",
      "fit.cover": "تملّي الإطار",
      "fit.contain": "الصورة كاملة",
      "mat.yes": "بهامش أبيض",

      "msg.intro": "السلام عليكم VYBE، طلب جديد من الموقع:",
      "msg.total": "إجمالي المنتجات",
      "msg.shipping": "الشحن",
      "msg.grandTotal": "الإجمالي",
      "msg.deposit": "تحويل فودافون كاش",
      "msg.remaining": "الباقي (كاش عند الاستلام)",
      "msg.orderId": "رقم الطلب",
      "msg.name": "الاسم",
      "msg.phone": "الموبايل",
      "msg.gov": "المحافظة",
      "msg.city": "المدينة / المنطقة",
      "msg.addr": "العنوان",
      "msg.delivery": "طريقة الاستلام",
      "msg.payment": "طريقة الدفع",
      "msg.notes": "ملاحظات",
      "msg.size": "مقاس",
      "msg.qty": "عدد",
      "msg.customNote": "هبعت الصورة في نفس المحادثة",

      "toast.added": "تمت الإضافة إلى السلة.",
      "toast.removed": "تم حذف اللوحة.",
      "toast.cleared": "تم تفريغ السلة.",
      "toast.copied": "تم نسخ الرسالة.",
      "toast.copyFail": "مقدرناش ننسخ. جرّب تاني."
    },

    en: {
      dir: "ltr",
      "meta.title": "VYBE — Art worthy of your walls | Framed posters",
      "meta.desc": "Framed art, made with care and delivered to your door. Choose a design or start with your own photo. Shipping across Egypt, deposit by Vodafone Cash and the rest on delivery.",
      "a11y.skip": "Skip to content",

      "nav.collection": "Designs",
      "nav.studio": "Try your photo",
      "nav.sizes": "Sizes",
      "nav.clinics": "For clinics",
      "nav.order": "How to order",
      "nav.faq": "FAQ",
      "nav.cart": "Cart",
      "nav.menu": "Menu",
      "nav.close": "Close",
      "nav.lang": "العربية",
      "nav.themeDark": "Toggle dark mode",
      "nav.themeLight": "Toggle light mode",
      "nav.home": "Home",
      "nav.about": "About VYBE",
      "nav.flags": "Flags",
      "nav.frames": "Frames",
      "nav.led": "LED",
      "nav.decor": "Decor",
      "nav.home-decor": "Decor",
      "home.flags.soon": "Coming soon",
      "home.hub.lead": "One VYBE home, a section for every taste: frames, flags, LED and decor. Pick your section and browse it all.",
      "home.deptCta": "Choose a section",
      "home.depts.eyebrow": "VYBE — Departments",
      "home.depts.title": "Choose your section",
      "home.depts.lead": "Every section has its own page and products. Pick the one you're looking for.",
      "home.dept.framesSub": "Posters and framed wall art, ready to hang",
      "dept.switch": "You are in:",
      "dept.ready": "Available now",
      "dept.soon": "Coming soon",
      "dept.enter": "Enter section",
      "dept.frames.desc": "Framed posters and wall art, ready to hang",
      "dept.flags.desc": "Fabric flags in different designs for any space",
      "dept.led.desc": "LED and neon lighting that lights up any corner",
      "dept.decor.desc": "Decor pieces that complete any space",
      "dept.comingTitle": "This section is coming soon",
      "dept.comingText": "We're preparing the {name} products, and they'll appear here as soon as they're ready. In the meantime, check out the frames section.",
      "footer.admin": "Admin panel",

      "offers.eyebrow": "Opening offers",
      "offers.title": "Start with a special VYBE offer.",
      "offers.lead": "Opening-period offers on selected designs and triptych sets.",
      "offers.1t": "Opening discount",
      "offers.1d": "Offers on selected designs.",
      "offers.2t": "Shipping across Egypt",
      "offers.2d": "To 27 governorates. Shipping deposit by Vodafone Cash.",
      "offers.3t": "Triptych frames",
      "offers.3d": "3 panels that complete each other on one wall.",
      "offers.all": "All products",

      "home.best.eyebrow": "Most requested",
      "home.best.title": "Best sellers",
      "home.best.lead": "The designs our customers ask for most.",
      "home.offers.eyebrow": "Opening offers",
      "home.offers.title": "Offers",
      "home.offers.lead": "Both the original and the discounted price are shown on every piece.",
      "home.cat.eyebrow": "Browse by section",
      "home.cat.lead": "Every section has its own shelf — tap “View all” to see the full collection.",
      "home.cats.title": "Shop by category",
      "home.cats.lead": "Pick a category and see all of its designs right away.",
      "home.viewAll": "View all",
      "home.seeMore": "See more",
      "home.showLess": "Show less",
      "card.before": "was",
      "card.save": "Save",

      "products.eyebrow": "All products",
      "products.title": "Posters, neon and triptychs.",
      "products.lead": "Pick a category, choose a size, and the price updates instantly. Shipping is calculated by governorate and shown in the cart.",

      "about.eyebrow": "About VYBE",
      "about.title": "Art that fits your story.",
      "about.lead": "VYBE is an Egyptian brand specialising in art posters, neon pieces and triptych sets. We curate every design and print it with care, framed and ready to hang — so your wall has a personality.",
      "about.1t": "Curated designs",
      "about.1d": "Regular posters, neon and triptychs.",
      "about.2t": "Ready to hang",
      "about.2d": "Open the box and hang it.",
      "about.4t": "WhatsApp support",
      "about.4d": "We help you choose the size and design.",

      "reviews.eyebrow": "Customer reviews",
      "reviews.title": "What they say about VYBE.",
      "reviews.lead": "Real stories from customers who received their pieces and hung them at home and in their clinics.",
      "reviews.1n": "Manal — Cairo",
      "reviews.1q": "“The quality was better than expected and the packaging arrived intact. The triptych transformed the living room.”",
      "reviews.2n": "Dr. Ahmed — Alexandria",
      "reviews.2q": "“I ordered pieces for my clinic; the design looked very professional and patients asked about it.”",
      "reviews.3n": "Youssef — Giza",
      "reviews.3q": "“The neon poster came out exactly like the photos. I’ll definitely order again.”",

      "cta.title": "Have a question or want a custom design?",
      "cta.text": "Message us on WhatsApp and we'll help you choose the right size and design.",

      announce: ["Shipping across Egypt", "Shipping deposit by Vodafone Cash", "Ready to hang", "Custom designs on request"],

      "hero.eyebrow": "VYBE ART HOUSE — CAIRO",
      "hero.title1": "Art worthy of",
      "hero.title2": "your story.",
      "hero.lead": "Framed art, made with care and delivered to your door. Choose a design or start with your own photo — we take care of the rest.",
      "hero.cta1": "Shop the collection",
      "hero.cta2": "Try your photo",
      "hero.stat1": "Sizes",
      "hero.stat2": "Designs",
      "hero.stat3": "Governorates",
      "hero.caption": "Selected works — 01",

      "features.1t": "Ready to hang",
      "features.1d": "Unbox it and hang it.",
      "features.2t": "Shipping deposit by Vodafone Cash",
      "features.2d": "The rest is cash on delivery.",
      "features.3t": "Shipping across Egypt",
      "features.3d": "All 27 governorates.",
      "features.4t": "Considered quality",
      "features.4d": "Printing and packaging that protect the piece.",

      "collection.eyebrow": "01 — The Collection",
      "collection.title": "Selected with care.",
      "collection.lead": "Every piece arrives framed and ready to hang. Choose the size that fits your space — the price updates instantly.",
      "collection.note": "Prices include the frame",
      "collection.all": "All",
      "collection.add": "Add to cart",
      "collection.from": "From",
      "collection.badge": "Ready to hang",
      "collection.empty": "No pieces in this section yet.",
      "collection.ctaTitle": "Have something else in mind?",
      "collection.ctaText": "We'll create a piece in your size and palette.",
      "collection.ctaBtn": "Chat on WhatsApp",
      "collection.unit": "EGP",
      "products.search": "Search designs...",
      "products.priceAll": "All prices",
      "products.price200": "200 EGP",
      "products.price330": "330 EGP",
      "products.noResults": "No results. Try another word.",
      "products.emptyTitle": "Can't find what you're looking for?",
      "products.reset": "Clear search and filters",
      "products.showMore": "Show more",
      "quick.view": "Quick view",
      "quick.added": "Added to cart",
      "products.sortLabel": "Sort by",
      "products.sortFeatured": "Featured",
      "products.sortNewest": "Newest",
      "products.sortName": "Name A–Z",
      "products.sortPriceAsc": "Price: low to high",
      "products.sortPriceDesc": "Price: high to low",
      "products.designOne": "design",
      "products.designMany": "designs",

      "studio.eyebrow": "02 — The Studio",
      "studio.title": "See your photo on the wall before you order.",
      "studio.lead": "Upload a photo, choose a size and frame colour, and preview it instantly. Your photo stays on your device and is never uploaded to a server.",
      "studio.live": "Live preview",
      "studio.upload": "Upload your photo",
      "studio.uploadHint": "JPG or PNG — stays on your device",
      "studio.change": "Change photo",
      "studio.placeholder": "Your photo will appear here",
      "studio.drag": "Drag the photo to position it",
      "studio.containHint": "The whole photo fits inside the frame",
      "studio.size": "Size",
      "studio.frame": "Frame colour",
      "studio.black": "Black",
      "studio.white": "White",
      "studio.oak": "Oak",
      "studio.fit": "Image fit",
      "studio.cover": "Fill the frame",
      "studio.contain": "Whole photo",
      "studio.mat": "White border around the photo",
      "studio.quality": "Expected print quality",
      "studio.qGood": "Excellent",
      "studio.qMid": "Good",
      "studio.qLow": "Low",
      "studio.qGoodText": "Your photo has enough detail for this size.",
      "studio.qMidText": "It will print well; very fine detail may soften slightly.",
      "studio.qLowText": "The photo is small for this size. Try a smaller size or a sharper image.",
      "studio.qEmpty": "Upload a photo to check print quality.",
      "studio.price": "Price for this size",
      "studio.add": "Add to cart",
      "studio.needPhoto": "Upload a photo first.",
      "studio.privacy": "Your photo never leaves your device.",
      "studio.badFile": "That image is not supported. Try JPG or PNG.",
      "studio.photoAdded": "Photo added.",

      "sizes.eyebrow": "03 — Sizes",
      "sizes.title": "Two sizes. One frame that fits.",
      "sizes.lead": "The frames are drawn in their real proportions, and every price includes the frame.",
      "sizes.note1": "Shipping is calculated by governorate and shown in the cart.",
      "sizes.note2": "Shipping deposit by Vodafone Cash.",
      "sizes.popular": "Most popular",
      "sizes.desc1": "For a desk, a shelf, or beside the bed.",
      "sizes.desc2": "The best fit for a living room or bedroom.",
      "sizes.desc3": "For a large wall or a design with lots of detail and text.",
      "sizes.d10x20": "A small size for a shelf, a table or a gift.",
      "sizes.d15x20": "A compact size for a desk or a shelf.",
      "sizes.d20x30": "For a desk, a shelf, or beside the bed.",
      "sizes.d30x40": "The best fit for a living room or bedroom.",
      "sizes.d40x50": "For a large wall or a design with lots of detail and text.",
      "sizes.cm": "cm",
      "sizes.pick": "Choose a design",

      "values.1t": "Clear printing",
      "values.1d": "Balanced colour and clean detail.",
      "values.2t": "Lightweight frame",
      "values.2d": "Ready to hang on a single nail.",
      "values.3t": "Safe packaging",
      "values.3d": "Arrives at your door without scratches.",

      "clinics.eyebrow": "04 — For Clinics",
      "clinics.title": "Your clinic walls. A first impression.",
      "clinics.lead": "Pieces that suit your specialty and make your clinic calmer and more professional. From reception to the exam room.",
      "clinics.1": "Your name or clinic logo on the piece.",
      "clinics.2": "Colours and a look that match your clinic identity.",
      "clinics.3": "3 or more pieces for reception and the exam room at a special price.",
      "clinics.4": "Custom design priced per request.",
      "clinics.cta": "Request a clinic quote",
      "clinics.stamp": "Custom design",

      "order.eyebrow": "05 — Ordering",
      "order.title": "From screen to doorstep.",
      "order.cta": "Start your order",
      "order.1t": "Choose and add to cart",
      "order.1d": "From the collection or from your own photo.",
      "order.2t": "Enter your details",
      "order.2d": "Name, mobile, governorate, and full address.",
      "order.3t": "Confirm your order",
      "order.3d": "Your order is placed on the website: shipping deposit by Vodafone Cash, the rest cash on delivery.",

      "faq.eyebrow": "06 — FAQ",
      "faq.title": "Everything you need to know.",
      "faq.lead": "Still have a question? Message us on WhatsApp and we'll get back to you quickly.",
      "faq.contactTitle": "Still have a question?",
      "faq.contactText": "Message us and we'll reply as soon as we can.",
      "faq.contactBtn": "Chat on WhatsApp",
      "faq.q1": "Is there a deposit?",
      "faq.a1": "With cash on delivery you only transfer the shipping fee in advance by Vodafone Cash and pay the rest on arrival. You can also pay the full amount by Vodafone Cash.",
      "faq.q2": "Do you ship to every governorate?",
      "faq.a2": "Yes, all 27 governorates. Shipping is calculated by governorate and shown in the cart before you confirm.",
      "faq.q3": "How do I choose a size?",
      "faq.a3": "20×30 for a desk or shelf, and 30×40 for a regular wall or a design with more detail and text.",
      "faq.q4": "Can I order a custom design?",
      "faq.a4": "Absolutely. Send us your idea or reference on WhatsApp and we'll price it per design.",
      "faq.q5": "Is my uploaded photo stored?",
      "faq.a5": "No. The preview happens on your device only. If you order your own photo, send it to us on WhatsApp with your order number after confirming.",
      "faq.q6": "Does it arrive ready to hang?",
      "faq.a6": "Yes. The frame is fitted and the piece is ready to hang.",

      "footer.tagline": "Art worthy of your walls. Framed posters, delivered to your door.",
      "footer.explore": "Explore",
      "footer.contact": "Contact",
      "footer.phoneLabel": "WhatsApp / Mobile",
      "footer.whatsapp": "Message us on WhatsApp",
      "footer.ship": "Shipping across Egypt",
      "footer.cod": "Deposit via Vodafone Cash, rest on delivery",
      "footer.follow": "Follow",
      "footer.rights": "All rights reserved.",
      "footer.madeIn": "Made with care in Cairo.",
      "footer.top": "Back to top",
      "wa.float": "WhatsApp",

      "cart.title": "Your order",
      "cart.step1": "Cart",
      "cart.step2": "Review",
      "cart.emptyTitle": "Your cart is empty.",
      "cart.emptyText": "Nothing here yet. Browse the designs or start with your own photo.",
      "cart.emptyBtn": "Browse designs",
      "cart.remove": "Remove",
      "cart.qty": "Qty",
      "cart.inc": "Increase quantity",
      "cart.dec": "Decrease quantity",
      "cart.subtotal": "Products total",
      "cart.shipping": "Shipping",
      "cart.grandTotal": "Total",
      "cart.deposit": "Vodafone Cash transfer",
      "cart.remaining": "Balance on delivery",
      "cart.shipNote": "With cash on delivery you transfer the shipping fee in advance and pay the rest on arrival.",
      "cart.formTitle": "Delivery details",
      "cart.name": "Name",
      "cart.phone": "Mobile number",
      "cart.phoneHint": "This number must have WhatsApp — we'll message you there to confirm your order and the shipping transfer.",
      "cart.gov": "Governorate",
      "cart.govPick": "Choose governorate",
      "cart.city": "City / area",
      "cart.addr": "Full address",
      "cart.notes": "Notes (optional)",
      "cart.delivery": "Delivery method",
      "cart.deliveryHome": "Home delivery",
      "cart.deliveryPickup": "Pickup in Cairo",
      "cart.payment": "Payment method",
      "cart.payCod": "Cash on delivery",
      "cart.payHintFull": "After we confirm on WhatsApp, send the full amount to Vodafone Cash 01006935540.",
      "cart.payVodafone": "Vodafone Cash (full amount)",
      "cart.payInstapay": "InstaPay (soon)",
      "cart.payHint": "After we confirm on WhatsApp, send only the shipping fee to Vodafone Cash 01006935540. The rest is cash on delivery.",
      "cart.errName": "Enter your name.",
      "cart.errPhone": "Enter a valid Egyptian mobile number (11 digits) with WhatsApp.",
      "cart.errGov": "Choose a governorate.",
      "cart.errCity": "Enter your city or area.",
      "cart.errAddr": "Enter your address.",
      "cart.review": "Review order",
      "cart.clear": "Clear cart",
      "cart.readyTitle": "Review and confirm your order.",
      "cart.readyHint": "Make sure your number has WhatsApp, then confirm. We'll message you there to confirm and arrange the shipping transfer.",
      "cart.confirm": "Confirm order",
      "cart.sending": "Sending your order...",
      "cart.failed": "The order was not placed. Check your connection and try again, or send it on WhatsApp.",
      "cart.doneTitle": "We received your order.",
      "cart.doneText": "Send this amount to Vodafone Cash 01006935540 and keep your order number and transfer receipt. We'll message you on the WhatsApp number you entered to confirm your order.",
      "cart.donePhoto": "One more step: send us your photo on WhatsApp so we can print it.",
      "cart.sendPhoto": "Send photo on WhatsApp",
      "cart.doneBtn": "Done",
      "cart.openWa": "Send order on WhatsApp",
      "cart.copy": "Copy message",
      "cart.back": "Edit order",
      "cart.trust1": "Shipping deposit via Vodafone Cash",
      "cart.trust2": "Shipping across Egypt",
      "cart.custom": "My own photo",
      "cart.close": "Close cart",

      "frame.black": "black frame",
      "frame.white": "white frame",
      "frame.oak": "oak frame",
      "fit.cover": "fills the frame",
      "fit.contain": "whole photo",
      "mat.yes": "white border",

      "msg.intro": "Hello VYBE, a new order from the website:",
      "msg.total": "Products total",
      "msg.shipping": "Shipping",
      "msg.grandTotal": "Total",
      "msg.deposit": "Vodafone Cash transfer",
      "msg.remaining": "Balance (cash on delivery)",
      "msg.orderId": "Order ID",
      "msg.name": "Name",
      "msg.phone": "Mobile",
      "msg.gov": "Governorate",
      "msg.city": "City / area",
      "msg.addr": "Address",
      "msg.delivery": "Delivery",
      "msg.payment": "Payment",
      "msg.notes": "Notes",
      "msg.size": "size",
      "msg.qty": "qty",
      "msg.customNote": "I'll send the photo in this chat",

      "toast.added": "Added to cart.",
      "toast.removed": "Removed.",
      "toast.cleared": "Cart cleared.",
      "toast.copied": "Copied.",
      "toast.copyFail": "Couldn't copy. Try again."
    }
  };

  var S = {
    lang: "ar",
    cart: [],
    cartOpen: false,
    menuOpen: false,
    step: "cart",
    form: { name: "", phone: "", gov: "", city: "", addr: "", notes: "", delivery: "home", payment: "cod" },
    orderId: "",
    errors: {},
    sending: false,
    sendFailed: false,
    done: null,
    category: "all",
    search: "",
    shopLimit: 24,
    sort: "featured",
    priceFilter: "all",
    quickId: null,
    quickSize: null,
    sizeSel: {},
    expandedShelves: {},
    defaultSize: fallbackSize(),
    studio: { photo: null, size: fallbackSize(), frame: "black", fit: "cover", mat: true, px: 50, py: 50 },
    lastFocus: null,
    toastTimer: null
  };

  var numberFmt = new Intl.NumberFormat("en-US");

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) { localStorage.removeItem(key); return null; }
      localStorage.setItem(key, value);
      return value;
    } catch (e) { return null; }
  }
  function t(key) {
    var dict = I18N[S.lang] || I18N.ar;
    return dict[key] != null ? dict[key] : (I18N.ar[key] != null ? I18N.ar[key] : key);
  }
  function posterById(id) {
    for (var i = 0; i < DATA.posters.length; i++) if (DATA.posters[i].id === id) return DATA.posters[i];
    return null;
  }
  function posterName(p) { return S.lang === "en" && p.en ? p.en : p.ar; }
  function posterTag(p) { return S.lang === "en" && p.tagEn ? p.tagEn : (p.tagAr || ""); }
  function catName(c) { return S.lang === "en" && c.en ? c.en : c.ar; }
  function imgSrc(p) { return p.img; }
  /* السعر بعد الخصم: لو المنتج له سعر خاص (p.price) بيتاخد، وإلا بيتاخد السعر العام من الإعدادات */
  function priceOf(sz, pid) {
    if (pid) {
      var p = posterById(pid);
      var own = p && p.price ? Number(p.price[sz]) : 0;
      if (own > 0) return own;
    }
    return Number(DATA.settings.prices[sz]) || 0;
  }
  function itemPrice(item) { return priceOf(item.size, item.type === "custom" ? null : item.pid); }
  /* مقاسات أي منتج: لو له sizes خاصة (أعلام، ديكورات...) بتتاخد، وإلا المقاسات العامة من الإعدادات.
     كده إضافة منتج بمقاس أو سعر مختلف مش محتاجة تعديل كود، بس تزود في catalog.js */
  function posterSizes(p) {
    if (p && p.sizes && p.sizes.length) {
      var own = p.sizes.filter(function (sz) { return priceOf(sz, p.id) > 0; });
      if (own.length) return own;
    }
    return SZ;
  }
  function sizeLabel(sz) {
    return SZL[sz] || ("\u202A" + String(sz).replace("x", "×") + "\u202C");
  }
  function selectedSizeFor(p) {
    var sizes = posterSizes(p);
    var picked = S.sizeSel[p.id] || S.defaultSize;
    if (sizes.indexOf(picked) >= 0) return picked;
    if (sizes.indexOf(fallbackSize()) >= 0) return fallbackSize();
    return sizes[0];
  }
  function designsText(n) {
    return formatNum(n) + " " + t(n === 1 ? "products.designOne" : "products.designMany");
  }
  function formatNum(n) { return numberFmt.format(Number(n) || 0); }
  function unit() { return t("collection.unit"); }
  function cartCount() { return S.cart.reduce(function (n, item) { return n + item.qty; }, 0); }
  function total() { return S.cart.reduce(function (n, item) { return n + itemPrice(item) * item.qty; }, 0); }

  function shippingCost() {
    var map = (DATA.settings && DATA.settings.shipping) || {};
    var v = Number(map[S.form.gov]);
    if (v > 0) return v;
    var def = Number(DATA.settings && DATA.settings.shippingDefault);
    return def > 0 ? def : 90;
  }

  function grandTotal() { return total() + shippingCost(); }
  /* فودافون كاش: المبلغ كله يتحوّل. عند الاستلام: الشحن بس يتحوّل مقدّمًا */
  function payNow() { return S.form.payment === "vodafone" ? grandTotal() : shippingCost(); }
  function payLater() { return grandTotal() - payNow(); }
  function waNumber() { return String(DATA.settings.whatsapp || "201508016013").replace(/\D/g, ""); }
  function waDisplay() { return DATA.settings.display || ("0" + waNumber().replace(/^20/, "")); }
  function waUrl(text) {
    var base = "https://wa.me/" + waNumber();
    return text ? base + "?text=" + encodeURIComponent(text) : base;
  }
  function waMessage(kind) {
    var dict = WA_MSG[S.lang] || WA_MSG.ar;
    return dict[kind] || dict.float;
  }
  function refreshWaLinks() {
    $$("[data-wa]").forEach(function (a) { a.href = waUrl(waMessage(a.getAttribute("data-wa"))); });
  }
  function govName(value) {
    var i = GOV.ar.indexOf(value);
    return i >= 0 ? GOV[S.lang][i] : value;
  }

  /* ---------- theme ---------- */
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"></path></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"></path></svg>';
  var BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1.1 12H7.1L6 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path></svg>';
  var ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"></path></svg>';
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.02.24-3.45-.72-2.93-1.16-4.78-4.2-4.92-4.4-.14-.19-1.17-1.56-1.17-2.98 0-1.41.74-2.1 1-2.4.26-.29.56-.36.75-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.58.81 1.99.88 2.13.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.58.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.09 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.68-.17 1.36Z"></path></svg>';

  function isDark() {
    var attr = document.documentElement.getAttribute("data-theme");
    if (attr) return attr === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function updateThemeMeta() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark() ? "#14130f" : "#f4f0e6");
  }
  function updateThemeButton() {
    var btn = $("themeBtn");
    if (!btn) return;
    btn.innerHTML = isDark() ? SUN : MOON;
    btn.setAttribute("aria-label", isDark() ? t("nav.themeLight") : t("nav.themeDark"));
  }
  function applyTheme(mode) {
    if (mode === "dark" || mode === "light") {
      document.documentElement.setAttribute("data-theme", mode);
      store("vybe-theme", mode);
    } else {
      document.documentElement.removeAttribute("data-theme");
      store("vybe-theme", null);
    }
    updateThemeButton();
    updateThemeMeta();
  }

  /* ---------- toast and clipboard ---------- */
  function toast(message) {
    var el = $("toast");
    if (!el) return;
    el.innerHTML = CHECK + "<span></span>";
    el.querySelector("span").textContent = message;
    el.classList.add("show");
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }
  function copyText(text, successMessage) {
    function done() { toast(successMessage); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else toast(t("toast.copyFail"));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- announcement ---------- */
  function renderAnnounce() {
    var track = $("announceTrack");
    if (!track) return;
    var items = (I18N[S.lang] || I18N.ar).announce || [];
    var group = items.map(function (item) {
      return '<span class="announce__item">' + esc(item) + "</span>";
    }).join("");
    track.innerHTML = '<div class="announce__group">' + group + '</div><div class="announce__group" aria-hidden="true">' + group + "</div>";
  }

  /* ---------- collection ---------- */
  function availablePosters() {
    return DATA.posters.filter(function (p) { return p.available !== false; });
  }

  function renderFilters() {
    var box = $("filters");
    if (!box) return;
    var posters = availablePosters();
    /* الأقسام اللي فيها منتجات بس — وأي قسم جديد يظهر تلقائيًا أول ما يتحط له منتج في الكتالوج */
    var cats = DATA.categories.filter(function (c) {
      return posters.some(function (p) { return p.cat === c.id; });
    });
    var pageCat = document.body ? document.body.getAttribute("data-page-cat") : null;
    if (S.category !== "all" && S.category !== pageCat && !cats.some(function (c) { return c.id === S.category; })) S.category = "all";
    function chip(catId, label, items) {
      var thumb = items.length
        ? '<img class="filter__thumb" src="' + esc(imgSrc(items[0])) + '" alt="" width="56" height="56" loading="lazy" decoding="async">'
        : "";
      return '<button class="filter" type="button" data-action="filter" data-cat="' + esc(catId) + '" aria-pressed="' + (S.category === catId) + '">' +
        thumb + "<span>" + esc(label) + "</span><small>" + items.length + "</small></button>";
    }
    var html = chip("all", t("collection.all"), posters);
    cats.forEach(function (c) {
      html += chip(c.id, catName(c), posters.filter(function (p) { return p.cat === c.id; }));
    });
    box.innerHTML = html;
  }

  function sizeButtons(p, selected) {
    return posterSizes(p).map(function (sz) {
      return '<button class="size-opt" type="button" data-action="size" data-pid="' + esc(p.id) + '" data-size="' + sz + '" aria-pressed="' + (sz === selected) + '">' + esc(sizeLabel(sz)) + "</button>";
    }).join("");
  }

  function productCard(p, rank) {
    var selected = selectedSizeFor(p);
    var tag = posterTag(p);
    var desc = S.lang === "en" ? (p.descEn || p.descAr || "") : (p.descAr || p.descEn || "");
    var colors = String(S.lang === "en" ? (p.colorsEn || p.colorsAr || "") : (p.colorsAr || p.colorsEn || "")).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var pcat = DATA.categories.filter(function (c) { return c.id === p.cat; })[0];
    var sectionLabel = pcat ? (S.lang === "en" ? (pcat.en || pcat.ar) : (pcat.ar || pcat.en)) : "";
    var nowPrice = priceOf(selected, p.id);
    var oldVal = p.oldPrice && Number(p.oldPrice[selected]);
    var hasOld = Number.isFinite(oldVal) && oldVal > nowPrice;
    var priceHtml =
      '<small class="price-from">' + esc(t("collection.from")) + "</small>" +
      (hasOld ? '<span class="price-old">' + formatNum(oldVal) + "</span>" : "") +
      '<span class="price-now" data-price>' + formatNum(nowPrice) + "</span>";
    var saveBadge = hasOld
      ? '<span class="product-save-badge">' + esc(t("card.save")) + " " + formatNum(oldVal - nowPrice) + "</span>"
      : "";
    var rankBadge = rank ? '<span class="product-rank" aria-hidden="true">' + esc(rank) + "</span>" : "";
    return '<article class="product" data-pid="' + esc(p.id) + '">' +
      '<div class="product-media" data-action="quick-view" data-pid="' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(posterName(p)) + '" style="aspect-ratio:' + (p.w || 3) + "/" + (p.h || 4) + '">' +
        '<span class="product-badge">' + esc(sectionLabel || t("collection.badge")) + "</span>" +
        saveBadge +
        rankBadge +
        '<div class="product-frame">' +
          '<img src="' + esc(imgSrc(p)) + '" alt="' + esc(posterName(p)) + '" width="' + (p.w || 600) + '" height="' + (p.h || 800) + '" loading="lazy" decoding="async">' +
        "</div>" +
        '<span class="qv-hint" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>' + esc(t("quick.view")) + '</span>' +
      "</div>" +
      '<div class="product-info">' +
        '<div class="product-title-row"><h3 class="product-title">' + esc(posterName(p)) + "</h3>" +
          (tag ? '<span class="product-tag">' + esc(tag) + "</span>" : "") +
        "</div>" +
        (desc ? '<p class="product-desc">' + esc(desc) + "</p>" : "") +
        (colors.length ? '<div class="product-options">' + colors.map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + "</div>" : "") +
        '<div class="sizes" role="group" aria-label="' + esc(t("studio.size")) + '">' + sizeButtons(p, selected) + "</div>" +
        '<div class="product-buy">' +
          '<span class="product-price' + (hasOld ? " product-price--sale" : "") + '">' + priceHtml + '<small>' + esc(unit()) + "</small></span>" +
          '<button class="add-btn" type="button" data-action="add" data-pid="' + esc(p.id) + '" data-size="' + esc(selected) + '" aria-label="' + esc(t("collection.add") + " — " + posterName(p)) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>' +
            "<span>" + esc(t("collection.add")) + "</span>" +
          "</button>" +
        "</div>" +
      "</div>" +
    "</article>";
  }

  function ctaCard() {
    return '<article class="product product--cta">' +
      '<div class="product-media">' +
        '<span class="cta-card__ghost" aria-hidden="true">VYBE</span>' +
        '<div class="cta-card">' +
          "<h3>" + esc(t("collection.ctaTitle")) + "</h3>" +
          "<p>" + esc(t("collection.ctaText")) + "</p>" +
          '<a class="btn btn--cream btn--small" href="' + esc(waUrl(waMessage("custom"))) + '" target="_blank" rel="noopener">' + esc(t("collection.ctaBtn")) + ARROW + "</a>" +
        "</div>" +
      "</div>" +
    "</article>";
  }

  var SORT_OPTS = ["featured", "newest", "name", "priceAsc", "priceDesc"];
  function sortValue(p) { return priceOf(selectedSizeFor(p), p.id); }
  function sortPosters(list) {
    var out = list.slice();
    if (S.sort === "newest") out.reverse();
    else if (S.sort === "name") out.sort(function (a, b) { return posterName(a).localeCompare(posterName(b), S.lang === "en" ? "en" : "ar"); });
    else if (S.sort === "priceAsc") out.sort(function (a, b) { return sortValue(a) - sortValue(b); });
    else if (S.sort === "priceDesc") out.sort(function (a, b) { return sortValue(b) - sortValue(a); });
    else out.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    return out;
  }

  function renderProductTools() {
    var box = $("productTools");
    if (!box) return;
    var searchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.8-3.8"></path></svg>';
    box.innerHTML =
      '<div class="tool-search">' + searchIcon +
        '<input type="search" id="productSearch" placeholder="' + esc(t("products.search")) + '" aria-label="' + esc(t("products.search")) + '" value="' + esc(S.search) + '">' +
      "</div>" +
      '<label class="tool-sort"><span>' + esc(t("products.sortLabel")) + "</span>" +
        '<select id="productSort" aria-label="' + esc(t("products.sortLabel")) + '">' +
          SORT_OPTS.map(function (key) {
            return '<option value="' + key + '"' + (S.sort === key ? " selected" : "") + ">" + esc(t("products.sort" + key.charAt(0).toUpperCase() + key.slice(1))) + "</option>";
          }).join("") +
        "</select>" +
      "</label>" +
      '<span class="shop-count" id="shopCount" aria-live="polite"></span>';
  }

  function renderProducts() {
    var box = $("products");
    if (!box) return;
    var q = S.search.trim().toLowerCase();
    var list = availablePosters().filter(function (p) {
      if (S.category !== "all" && p.cat !== S.category) return false;
      var selectedSize = selectedSizeFor(p);
      if (S.priceFilter !== "all" && selectedSize !== S.priceFilter) return false;
      if (!q) return true;
      var cat = DATA.categories.filter(function (c) { return c.id === p.cat; })[0];
      var hay = [p.ar, p.en, p.tagAr, p.tagEn, p.descAr, p.descEn, cat ? cat.ar : "", cat ? cat.en : ""].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    list = sortPosters(list);
    var countEl = $("shopCount");
    if (countEl) countEl.textContent = designsText(list.length);
    if (!list.length) {
      var onDeptPage = document.body && document.body.getAttribute("data-category-page") === "1";
      if (onDeptPage) {
        var deptId = currentDept();
        var deptCat = DATA.categories.filter(function (c) { return c.id === deptId; })[0];
        var deptName = deptCat ? catName(deptCat) : t("nav." + deptId);
        box.innerHTML = '<div class="products-empty">' +
          "<h3>" + esc(t("dept.comingTitle")) + "</h3>" +
          '<p class="lead">' + esc(t("dept.comingText").replace("{name}", deptName)) + "</p>" +
          '<a class="btn btn--accent btn--small" href="frames.html">' + esc(t("nav.frames")) + ARROW + "</a> " +
          '<button class="btn btn--outline btn--small" type="button" data-action="reset-shop">' + esc(t("products.reset")) + "</button>" +
        "</div>";
        return;
      }
      box.innerHTML = '<div class="products-empty">' +
        "<h3>" + esc(t("products.emptyTitle")) + "</h3>" +
        '<p class="lead">' + esc(t("products.noResults")) + "</p>" +
        '<button class="btn btn--outline btn--small" type="button" data-action="reset-shop">' + esc(t("products.reset")) + "</button>" +
      "</div>";
      return;
    }
    var visible = list.slice(0, S.shopLimit);
    var remaining = list.length - visible.length;
    box.innerHTML = visible.map(function (p) { return productCard(p); }).join("") +
      (remaining > 0
        ? '<div class="shop-more"><button class="btn btn--outline" type="button" data-action="shop-more">' + esc(t("products.showMore")) + "<small>(" + formatNum(remaining) + ")</small></button></div>"
        : "") +
      ctaCard();
  }

  /* ---------- homepage shelves: small previews -> big images on See more ---------- */
  var SHELF_PREVIEW = 4;
  var ASIDE_DEFAULT = {};

  function setShelfAside(id, content) {
    var el = $(id);
    if (!el) return;
    if (!(id in ASIDE_DEFAULT)) ASIDE_DEFAULT[id] = el.innerHTML;
    el.innerHTML = content || ASIDE_DEFAULT[id];
  }

  function shelfContent(key, items, viewAllHref, gridId, asBox) {
    var expanded = !!S.expandedShelves[key];
    var over = items.length > SHELF_PREVIEW;
    var shown = expanded ? items : items.slice(0, SHELF_PREVIEW);
    gridId = gridId || "shelf-grid-" + esc(key);
    var link = over
      ? '<button class="shelf-see-more" id="see-' + esc(key) + '" type="button" data-action="see-more" data-shelf="' + esc(key) + '" aria-expanded="' + expanded + '" aria-controls="' + gridId + '">' +
          "<span>" + esc(t(expanded ? "home.showLess" : "home.seeMore")) + "</span>" +
          "<small>" + (items.length - SHELF_PREVIEW) + "</small>" +
        "</button>"
      : (viewAllHref
          ? '<a class="shelf-see-more" href="' + esc(viewAllHref) + '"><span>' + esc(t("home.viewAll")) + "</span>" + ARROW + "</a>"
          : "");
    var gridClass = "products shelf-grid " + (expanded ? "shelf-grid--large" : "shelf-grid--mini");
    var cards = shown.map(function (p) { return productCard(p); }).join("");
    var empty = '<p class="lead shelf-empty">' + esc(t("collection.empty")) + "</p>";
    if (asBox) return { link: link, gridClass: gridClass, cards: cards, empty: empty };
    return {
      link: link,
      grid: items.length
        ? '<div class="' + gridClass + '" id="' + gridId + '">' + cards + "</div>"
        : empty
    };
  }

  function renderHomeShelves() {
    var posters = availablePosters();

    /* الأكثر مبيعاً: سكة أفقية مرقّمة، كلها باينة في سكرول جانبي واحد */
    var bestBox = $("bestSellersGrid");
    if (bestBox) {
      var best = posters.filter(function (p) { return p.featured; });
      bestBox.className = "products best-rail";
      bestBox.innerHTML = best.length
        ? best.map(function (p, i) { return productCard(p, i + 1); }).join("")
        : '<p class="lead shelf-empty">' + esc(t("collection.empty")) + "</p>";
      setShelfAside("bestShelfAside", '<a class="text-link" href="products.html"><span>' + esc(t("offers.all")) + "</span>" + ARROW + "</a>");
    }

    /* تسوّق حسب الفئة: كروت للأقسام اللي فيها منتجات بس.
       أي قسم جديد (أعلام، ديكور...) يظهر هنا تلقائيًا أول ما يتحط له منتج،
       وصفحته بتفتح من category.html?cat=المعرف بتاعه من غير أي ملف جديد. */
    var catBox = $("homeCategories");
    if (!catBox) return;
    var cats = DATA.categories.filter(function (c) {
      return posters.some(function (p) { return p.cat === c.id; });
    });
    if (!cats.length) { catBox.innerHTML = ""; return; }
    /* صفحة الأعلام flags.html موجودة قبل منتجاتها: كارت «قريبًا» بيظهر لحد ما تتضاف منتجات الأعلام للكتالوج، بعدها الكارت الطبيعي بياخد مكانه من اللوب فوق */
    var hasFlags = cats.some(function (c) { return c.id === "flags"; });
    var flagsTile = hasFlags ? "" :
      '<a class="cat-tile" href="flags.html">' +
        '<span class="cat-tile__media cat-tile__media--empty"><span class="cat-tile__soon">' + esc(t("nav.flags")) + "</span></span>" +
        '<span class="cat-tile__body"><b>' + esc(t("nav.flags")) + "</b><small>" + esc(t("home.flags.soon")) + "</small></span>" +
        '<span class="cat-tile__arrow" aria-hidden="true">' + ARROW + "</span>" +
      "</a>";
    catBox.innerHTML = '<section class="section section--shelf shelf" id="shopCategories">' +
      '<div class="container">' +
        '<div class="collection-head">' +
          "<div>" +
            '<p class="eyebrow">' + esc(t("home.cat.eyebrow")) + "</p>" +
            "<h2>" + esc(t("home.cats.title")) + "</h2>" +
            '<p class="lead">' + esc(t("home.cats.lead")) + "</p>" +
          "</div>" +
          '<div class="section-head__aside"><a class="text-link" href="products.html"><span>' + esc(t("home.viewAll")) + "</span>" + ARROW + "</a></div>" +
        "</div>" +
        '<div class="cat-tiles">' + cats.map(function (c) {
          var items = posters.filter(function (p) { return p.cat === c.id; });
          var thumbs = items.slice(0, 3).map(function (p) {
            return '<img src="' + esc(imgSrc(p)) + '" alt="" width="300" height="330" loading="lazy" decoding="async">';
          }).join("");
          return '<a class="cat-tile" href="category.html?cat=' + encodeURIComponent(c.id) + '">' +
            '<span class="cat-tile__media">' + thumbs + "</span>" +
            '<span class="cat-tile__body"><b>' + esc(catName(c)) + "</b><small>" + esc(designsText(items.length)) + "</small></span>" +
            '<span class="cat-tile__arrow" aria-hidden="true">' + ARROW + "</span>" +
          "</a>";
        }).join("") + flagsTile + "</div>" +
      "</div>" +
    "</section>";
  }

  function renderAllProducts() {
    renderProducts();
    renderHomeShelves();
  }

  function setCategory(cat) {
    S.category = cat;
    S.shopLimit = 24;
    $$("#filters .filter").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-cat") === cat));
    });
    renderAllProducts();
  }

  function updateProductSize(pid, size) {
    var p = posterById(pid);
    if (!p || posterSizes(p).indexOf(size) < 0) return;
    S.sizeSel[pid] = size;
    $$(".product").forEach(function (card) {
      if (card.getAttribute("data-pid") !== pid) return;
      var rankEl = card.querySelector(".product-rank");
      var holder = document.createElement("div");
      holder.innerHTML = productCard(p, rankEl ? rankEl.textContent : null);
      card.replaceWith(holder.firstChild);
    });
  }

  function pickSize(size) {
    if (!validSize(size)) return;
    S.defaultSize = size;
    DATA.posters.forEach(function (p) { S.sizeSel[p.id] = size; });
    renderAllProducts();
    var target = $("collection");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- sizes ---------- */
  function renderSizes() {
    var box = $("sizeCards");
    if (!box) return;
    box.innerHTML = SZ.map(function (sz, i) {
      var r = SZR[sz];
      var popular = sz === "30x40";
      return '<article class="size-card' + (popular ? " size-card--popular" : "") + '">' +
        (popular ? '<span class="size-card__badge">' + esc(t("sizes.popular")) + "</span>" : "") +
        '<span class="size-card__num">0' + (i + 1) + "</span>" +
        '<div class="size-scale" aria-hidden="true"><i style="width:calc(var(--u)*' + r[0] + ");height:calc(var(--u)*" + r[1] + ')"></i></div>' +
        '<div class="size-card__dim"><bdi dir="ltr">' + SZL[sz] + "</bdi><small>" + esc(t("sizes.cm")) + "</small></div>" +
        '<div class="size-card__price">' + formatNum(priceOf(sz)) + "<small>" + esc(unit()) + "</small></div>" +
        '<p class="size-card__desc">' + esc(t("sizes.d" + sz)) + "</p>" +
        '<button class="btn ' + (popular ? "btn--cream" : "btn--outline") + ' btn--small" type="button" data-action="pick-size" data-size="' + sz + '">' + esc(t("sizes.pick")) + ARROW + "</button>" +
      "</article>";
    }).join("");
  }

  /* ---------- studio ---------- */
  function quality() {
    var photo = S.studio.photo;
    if (!photo) return null;
    var need = SZR[S.studio.size];
    var dpi = 150 / 2.54;
    var needShort = need[0] * dpi;
    var needLong = need[1] * dpi;
    var shortSide = Math.min(photo.w, photo.h);
    var longSide = Math.max(photo.w, photo.h);
    var f = Math.min(shortSide / needShort, longSide / needLong);
    return f >= 1 ? "good" : (f >= 0.67 ? "mid" : "low");
  }

  function renderStudio() {
    var st = S.studio;
    var photo = st.photo;
    var frameCls = st.frame === "white" ? " fc-white" : (st.frame === "oak" ? " fc-oak" : "");
    var matCls = st.mat ? "" : " no-mat";
    var content;
    if (photo) {
      content = '<img src="' + esc(photo.url) + '" alt="" style="object-fit:' + st.fit + ";object-position:" + st.px + "% " + st.py + '%">';
    } else {
      content = '<div class="stage-placeholder">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m21 15-5-5L5 21"></path></svg>' +
        "<span>" + esc(t("studio.placeholder")) + "</span></div>";
    }
    var frameBox = $("studioFrame");
    if (frameBox) {
      frameBox.innerHTML = '<div class="stage-frame' + frameCls + matCls + '" style="--frame-w:' + FRAME_W[st.size] + '">' +
        '<div class="stage-art' + (photo && st.fit === "cover" ? " is-draggable" : "") + '" id="studioArt" style="aspect-ratio:' + SZR[st.size][0] + "/" + SZR[st.size][1] + '">' + content + "</div>" +
      "</div>";
    }

    var hint = $("studioHint");
    if (hint) {
      if (!photo) {
        hint.hidden = true;
        hint.innerHTML = "";
      } else {
        hint.hidden = false;
        hint.innerHTML = st.fit === "cover"
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"></path></svg><span>' + esc(t("studio.drag")) + "</span>"
          : "<span>" + esc(t("studio.containHint")) + "</span>";
      }
    }

    renderStudioControls();
    bindStudioDrag();
  }

  function studioRadio(key, value, current, label) {
    return '<label><input type="radio" name="studio-' + key + '" value="' + value + '" data-studio="' + key + '"' + (value === current ? " checked" : "") + "><span>" + label + "</span></label>";
  }

  function renderStudioControls() {
    var box = $("studioControls");
    if (!box) return;
    var st = S.studio;
    var photo = st.photo;
    var q = quality();
    var qCount = q === "good" ? 3 : (q === "mid" ? 2 : (q === "low" ? 1 : 0));
    var qLabel = q ? t("studio.q" + (q === "good" ? "Good" : (q === "mid" ? "Mid" : "Low"))) : "";
    var qText = q ? t("studio.q" + (q === "good" ? "Good" : (q === "mid" ? "Mid" : "Low")) + "Text") : t("studio.qEmpty");
    var bars = [0, 1, 2].map(function (i) {
      return '<i class="' + (i < qCount ? "on " + q : "") + '"></i>';
    }).join("");
    var frameLabel = t("studio." + st.frame);

    var html = '<label class="upload-box' + (photo ? " has-file" : "") + '" for="studioFile">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M8 8l4-4 4 4"></path><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"></path></svg>' +
      "<div><b>" + esc(photo ? t("studio.change") : t("studio.upload")) + "</b><span>" + esc(photo ? photo.name : t("studio.uploadHint")) + "</span></div>" +
      "</label>" +
      '<input id="studioFile" type="file" accept="image/*" hidden>';

    html += '<div><div class="studio-field-label"><span>' + esc(t("studio.size")) + "</span><b>" + SZL[st.size] + "</b></div>" +
      '<div class="seg">' + SZ.map(function (sz) { return studioRadio("size", sz, st.size, SZL[sz]); }).join("") + "</div></div>";

    html += '<div><div class="studio-field-label"><span>' + esc(t("studio.frame")) + "</span><b>" + esc(frameLabel) + "</b></div>" +
      '<div class="swatches">' +
        '<label class="swatch swatch--black"><input type="radio" name="studio-frame" value="black" data-studio="frame"' + (st.frame === "black" ? " checked" : "") + "><i></i><span>" + esc(t("studio.black")) + "</span></label>" +
        '<label class="swatch swatch--white"><input type="radio" name="studio-frame" value="white" data-studio="frame"' + (st.frame === "white" ? " checked" : "") + "><i></i><span>" + esc(t("studio.white")) + "</span></label>" +
        '<label class="swatch swatch--oak"><input type="radio" name="studio-frame" value="oak" data-studio="frame"' + (st.frame === "oak" ? " checked" : "") + "><i></i><span>" + esc(t("studio.oak")) + "</span></label>" +
      "</div></div>";

    html += '<div><div class="studio-field-label"><span>' + esc(t("studio.fit")) + "</span></div>" +
      '<div class="seg">' +
        studioRadio("fit", "cover", st.fit, esc(t("studio.cover"))) +
        studioRadio("fit", "contain", st.fit, esc(t("studio.contain"))) +
      "</div></div>";

    html += '<label class="switch-row"><span>' + esc(t("studio.mat")) + '</span><span class="switch"><input type="checkbox" data-studio="mat"' + (st.mat ? " checked" : "") + "><i></i></span></label>";

    html += '<div><div class="studio-field-label"><span>' + esc(t("studio.quality")) + "</span></div>" +
      '<div class="quality"><div class="q-bars" aria-hidden="true">' + bars + "</div><p><b>" + esc(qLabel) + "</b>" + (qLabel ? " — " : "") + esc(qText) + "</p></div></div>";

    html += '<div class="studio-buy">' +
      '<div class="studio-price"><span>' + esc(t("studio.price")) + "</span><strong>" + formatNum(priceOf(st.size)) + "<small>" + esc(unit()) + "</small></strong></div>" +
      '<button class="btn btn--accent" type="button" data-action="add-custom"' + (photo ? "" : " disabled") + ">" + esc(t("studio.add")) + ARROW + "</button>" +
      "</div>";

    html += '<p class="studio-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="1"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg><span>' + esc(t("studio.privacy")) + "</span></p>";

    box.innerHTML = html;
  }

  function bindStudioDrag() {
    var art = $("studioArt");
    if (!art || !S.studio.photo || S.studio.fit !== "cover") return;
    var img = art.querySelector("img");
    if (!img) return;
    var on = false, sx = 0, sy = 0, px0 = 50, py0 = 50;

    art.addEventListener("pointerdown", function (e) {
      on = true;
      sx = e.clientX;
      sy = e.clientY;
      px0 = S.studio.px;
      py0 = S.studio.py;
      try { art.setPointerCapture(e.pointerId); } catch (x) { /* noop */ }
      e.preventDefault();
    });

    art.addEventListener("pointermove", function (e) {
      if (!on) return;
      var rect = art.getBoundingClientRect();
      var dx = (e.clientX - sx) / rect.width * 100;
      var dy = (e.clientY - sy) / rect.height * 100;
      S.studio.px = Math.max(0, Math.min(100, px0 - dx));
      S.studio.py = Math.max(0, Math.min(100, py0 - dy));
      img.style.objectPosition = S.studio.px + "% " + S.studio.py + "%";
    });

    function end(e) {
      on = false;
      try { art.releasePointerCapture(e.pointerId); } catch (x) { /* noop */ }
    }
    art.addEventListener("pointerup", end);
    art.addEventListener("pointercancel", end);
  }

  function handleStudioFile(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast(t("studio.badFile"));
      input.value = "";
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      S.studio.photo = { url: url, name: file.name, w: img.naturalWidth, h: img.naturalHeight, px: 50, py: 50 };
      renderStudio();
      toast(t("studio.photoAdded"));
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast(t("studio.badFile"));
      input.value = "";
    };
    img.src = url;
  }

  function addCustom() {
    var st = S.studio;
    if (!st.photo) {
      toast(t("studio.needPhoto"));
      return;
    }
    S.cart.push({
      type: "custom",
      size: st.size,
      frame: st.frame,
      fit: st.fit,
      mat: st.mat,
      file: st.photo.name,
      url: st.photo.url,
      qty: 1
    });
    updateCartCount(true);
    if (S.cartOpen) renderCart();
    toast(t("toast.added"));
  }

  /* ---------- cart data ---------- */
  function saveCart() {
    var keep = S.cart.filter(function (item) { return item.type === "poster"; });
    store("vybe-cart", JSON.stringify(keep));
  }
  function loadCart() {
    try {
      var saved = JSON.parse(store("vybe-cart") || "[]");
      if (!Array.isArray(saved)) return;
      S.cart = saved.filter(function (item) {
        return item && item.type === "poster" && validSize(item.size) && item.qty > 0 && posterById(item.pid);
      }).map(function (item) {
        return { type: "poster", pid: item.pid, size: item.size, qty: Math.max(1, Math.min(99, Number(item.qty) || 1)) };
      });
    } catch (e) { S.cart = []; }
  }
  function addPoster(pid, size) {
    var p = posterById(pid);
    if (!p) return;
    if (!size || posterSizes(p).indexOf(size) < 0) size = selectedSizeFor(p);
    var found = S.cart.filter(function (item) {
      return item.type === "poster" && item.pid === pid && item.size === size;
    })[0];
    if (found) found.qty = Math.min(99, found.qty + 1);
    else S.cart.push({ type: "poster", pid: pid, size: size, qty: 1 });
    saveCart();
    updateCartCount(true);
    if (S.cartOpen) renderCart();
    toast(t("toast.added"));
  }
  function updateCartCount(bump) {
    var n = cartCount();
    var el = $("cartCount");
    if (el) {
      el.textContent = n;
      el.classList.toggle("is-empty", n === 0);
      if (bump) {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
      }
    }
    var btn = $("cartBtn");
    if (btn) btn.setAttribute("aria-label", n ? t("nav.cart") + " (" + n + ")" : t("nav.cart"));
  }

  function cartLineInfo(item) {
    if (item.type === "custom") {
      var sub = SZL[item.size] + " · " + t("frame." + item.frame) + ", " + t("fit." + item.fit) + (item.mat ? ", " + t("mat.yes") : "");
      return { name: t("cart.custom"), sub: sub, thumb: item.url };
    }
    var p = posterById(item.pid);
    return { name: p ? posterName(p) : item.pid, sub: sizeLabel(item.size), thumb: p ? imgSrc(p) : "" };
  }

  function cartLine(item, index) {
    var info = cartLineInfo(item);
    var lineTotal = itemPrice(item) * item.qty;
    return '<div class="cart-line">' +
      '<div class="cart-thumb"><img src="' + esc(info.thumb) + '" alt="" loading="lazy"></div>' +
      '<div class="cart-line__info">' +
        '<div class="cart-line__top"><h4>' + esc(info.name) + '</h4><button class="cart-remove" type="button" data-action="remove" data-i="' + index + '">' + esc(t("cart.remove")) + "</button></div>" +
        '<div class="cart-line__sub">' + esc(info.sub) + "</div>" +
        '<div class="cart-line__bottom">' +
          '<div class="qty">' +
            '<button type="button" data-action="dec" data-i="' + index + '" aria-label="' + esc(t("cart.dec")) + '">&minus;</button>' +
            "<output>" + item.qty + "</output>" +
            '<button type="button" data-action="inc" data-i="' + index + '" aria-label="' + esc(t("cart.inc")) + '">+</button>' +
          "</div>" +
          '<span class="cart-line__price">' + formatNum(lineTotal) + " <small>" + esc(unit()) + "</small></span>" +
        "</div>" +
      "</div>" +
    "</div>";
  }

  function deliveryName(v) {
    return t(v === "pickup" ? "cart.deliveryPickup" : "cart.deliveryHome");
  }

  function paymentName(v) {
    return t(v === "instapay" ? "cart.payInstapay" : (v === "vodafone" ? "cart.payVodafone" : "cart.payCod"));
  }

  function cartForm() {
    var f = S.form, e = S.errors;
    var govOpts = '<option value="">' + esc(t("cart.govPick")) + "</option>" + GOV.ar.map(function (g, i) {
      return '<option value="' + esc(g) + '"' + (g === f.gov ? " selected" : "") + ">" + esc(GOV[S.lang][i]) + "</option>";
    }).join("");
    return '<h4 class="cart-form-title">' + esc(t("cart.formTitle")) + "</h4>" +
      '<form class="cart-form" id="orderForm" novalidate>' +
        '<div class="field-row">' +
          '<label class="field' + (e.name ? " has-error" : "") + '"><span>' + esc(t("cart.name")) + '</span><input type="text" name="name" data-bind="form" autocomplete="name" value="' + esc(f.name) + '"' + (e.name ? ' aria-invalid="true"' : "") + '><span class="err">' + (e.name ? esc(t("cart.errName")) : "") + "</span></label>" +
          '<label class="field' + (e.phone ? " has-error" : "") + '"><span>' + esc(t("cart.phone")) + '</span><input type="tel" name="phone" data-bind="form" autocomplete="tel" inputmode="numeric" dir="ltr" value="' + esc(f.phone) + '"' + (e.phone ? ' aria-invalid="true"' : "") + '><span class="err">' + (e.phone ? esc(t("cart.errPhone")) : "") + '</span><span class="hint">' + esc(t("cart.phoneHint")) + "</span></label>" +
        "</div>" +
        '<div class="field-row">' +
          '<label class="field' + (e.gov ? " has-error" : "") + '"><span>' + esc(t("cart.gov")) + '</span><select name="gov" data-bind="form"' + (e.gov ? ' aria-invalid="true"' : "") + ">" + govOpts + '</select><span class="err">' + (e.gov ? esc(t("cart.errGov")) : "") + "</span></label>" +
          '<label class="field' + (e.city ? " has-error" : "") + '"><span>' + esc(t("cart.city")) + '</span><input type="text" name="city" data-bind="form" autocomplete="address-level2" value="' + esc(f.city) + '"' + (e.city ? ' aria-invalid="true"' : "") + '><span class="err">' + (e.city ? esc(t("cart.errCity")) : "") + "</span></label>" +
        "</div>" +
        '<label class="field' + (e.addr ? " has-error" : "") + '"><span>' + esc(t("cart.addr")) + '</span><textarea name="addr" data-bind="form" autocomplete="street-address"' + (e.addr ? ' aria-invalid="true"' : "") + ">" + esc(f.addr) + '</textarea><span class="err">' + (e.addr ? esc(t("cart.errAddr")) : "") + "</span></label>" +
        '<div class="field-row">' +
          '<label class="field"><span>' + esc(t("cart.delivery")) + '</span><select name="delivery" data-bind="form">' +
            '<option value="home"' + (f.delivery !== "pickup" ? " selected" : "") + ">" + esc(t("cart.deliveryHome")) + "</option>" +
            '<option value="pickup"' + (f.delivery === "pickup" ? " selected" : "") + ">" + esc(t("cart.deliveryPickup")) + "</option>" +
          "</select></label>" +
          '<label class="field"><span>' + esc(t("cart.payment")) + '</span><select name="payment" data-bind="form">' +
            '<option value="cod"' + (f.payment !== "vodafone" ? " selected" : "") + ">" + esc(t("cart.payCod")) + "</option>" +
            '<option value="vodafone"' + (f.payment === "vodafone" ? " selected" : "") + ">" + esc(t("cart.payVodafone")) + "</option>" +
            '<option value="instapay" disabled>' + esc(t("cart.payInstapay")) + "</option>" +
          "</select></label>" +
        "</div>" +
        '<p class="cart-ship-note">' + esc(t(f.payment === "vodafone" ? "cart.payHintFull" : "cart.payHint")) + "</p>" +
        '<label class="field"><span>' + esc(t("cart.notes")) + '</span><textarea name="notes" data-bind="form">' + esc(f.notes) + "</textarea></label>" +
      "</form>";
  }

  function lineText(item) {
    if (item.type === "custom") {
      var opts = t("frame." + item.frame) + ", " + t("fit." + item.fit) + (item.mat ? ", " + t("mat.yes") : "");
      return t("cart.custom") + " (" + item.file + ") — " + t("msg.size") + " " + SZL[item.size] + " — " + opts + " — " + t("msg.qty") + " " + item.qty + " — " + formatNum(priceOf(item.size) * item.qty) + " " + unit() + " (" + t("msg.customNote") + ")";
    }
    var p = posterById(item.pid);
    return (p ? posterName(p) : item.pid) + " — " + t("msg.size") + " " + SZL[item.size] + " — " + t("msg.qty") + " " + item.qty + " — " + formatNum(itemPrice(item) * item.qty) + " " + unit();
  }

  function orderMessage() {
    var f = S.form;
    var lines = S.cart.map(function (item, i) { return (i + 1) + ") " + lineText(item); });
    var parts = [t("msg.intro"), ""].concat(lines).concat([
      "",
      t("msg.total") + ": " + formatNum(total()) + " " + unit(),
      t("msg.shipping") + ": " + formatNum(shippingCost()) + " " + unit(),
      t("msg.grandTotal") + ": " + formatNum(grandTotal()) + " " + unit(),
      t("msg.deposit") + ": " + formatNum(payNow()) + " " + unit(),
      t("msg.remaining") + ": " + formatNum(payLater()) + " " + unit(),
      "",
      t("msg.orderId") + ": " + (S.orderId || "-"),
      t("msg.name") + ": " + f.name,
      t("msg.phone") + ": " + f.phone,
      t("msg.gov") + ": " + govName(f.gov),
      t("msg.city") + ": " + f.city,
      t("msg.addr") + ": " + f.addr,
      t("msg.delivery") + ": " + deliveryName(f.delivery),
      t("msg.payment") + ": " + paymentName(f.payment)
    ]);
    if (f.notes.trim()) parts.push(t("msg.notes") + ": " + f.notes.trim());
    return parts.join("\n");
  }

  function renderCart() {
    var wrap = $("cartWrap");
    if (!wrap) return;
    var count = cartCount();
    var head = '<div class="cart-head"><h3 id="cartTitle">' + esc(t("cart.title")) + (count ? " <small>(" + count + ")</small>" : "") + "</h3>" +
      '<button class="cart-close" type="button" data-action="close-cart" aria-label="' + esc(t("cart.close")) + '">' + CLOSE + "</button></div>";
    var progress = count ? '<div class="cart-progress">' +
      '<span class="' + (S.step === "cart" ? "active" : "") + '"><i>1</i>' + esc(t("cart.step1")) + "</span>" +
      '<span class="' + (S.step === "ready" ? "active" : "") + '"><i>2</i>' + esc(t("cart.step2")) + "</span>" +
      "</div>" : "";

    var body, foot = "";
    if (S.step === "done" && S.done) {
      S.done.seen = true;
      progress = "";
      body = '<div class="cart-review"><h4 class="cart-review-title" tabindex="-1">' + esc(t("cart.doneTitle")) + "</h4>" +
        '<p class="cart-review-hint">' + esc(t("msg.orderId")) + ': <b dir="ltr">' + esc(S.done.orderId) + "</b></p>" +
        '<p class="cart-review-hint">' + esc(t("msg.deposit")) + ": <b>" + formatNum(S.done.deposit) + " " + esc(unit()) + "</b></p>" +
        '<p class="cart-review-hint">' + esc(t("cart.doneText")) + "</p>" +
        (S.done.hasPhoto ? '<p class="cart-review-hint"><b>' + esc(t("cart.donePhoto")) + "</b></p>" : "") + "</div>";
      var photoText = t("cart.custom") + " — " + t("msg.orderId") + ": " + S.done.orderId;
      foot = (S.done.hasPhoto ? '<a class="btn btn--wa btn--block" href="' + esc(waUrl(photoText)) + '" target="_blank" rel="noopener">' + WA_ICON + esc(t("cart.sendPhoto")) + "</a>" : "") +
        '<button class="btn btn--accent btn--block" type="button" data-action="close-cart">' + esc(t("cart.doneBtn")) + "</button>";
    } else if (!S.cart.length) {
      body = '<div class="cart-empty">' + BAG + "<b>" + esc(t("cart.emptyTitle")) + "</b><p>" + esc(t("cart.emptyText")) + "</p>" +
        '<button class="btn btn--accent btn--small" type="button" data-action="browse">' + esc(t("cart.emptyBtn")) + ARROW + "</button></div>";
      foot = '<div class="cart-trust"><span>' + CHECK + esc(t("cart.trust1")) + "</span><span>" + CHECK + esc(t("cart.trust2")) + "</span></div>";
    } else if (S.step === "ready") {
      var msg = orderMessage();
      body = '<div class="cart-review"><h4 class="cart-review-title" tabindex="-1">' + esc(t("cart.readyTitle")) + "</h4>" +
        '<p class="cart-review-hint">' + esc(t("cart.readyHint")) + "</p>" +
        '<div class="cart-preview">' + esc(msg) + "</div></div>";
      foot = (S.sendFailed
          ? '<p class="cart-ship-note" role="alert"><b>' + esc(t("cart.failed")) + "</b></p>"
          : "") +
        '<button class="btn btn--accent btn--block" type="button" data-action="confirm"' + (S.sending ? " disabled" : "") + ">" + esc(t(S.sending ? "cart.sending" : "cart.confirm")) + "</button>" +
        (S.sendFailed
          ? '<a class="btn btn--wa btn--block" href="' + esc(waUrl(msg)) + '" target="_blank" rel="noopener">' + WA_ICON + esc(t("cart.openWa")) + "</a>" +
            '<button class="btn btn--outline btn--block" type="button" data-action="copy-msg">' + esc(t("cart.copy")) + "</button>"
          : "") +
        '<button class="cart-back" type="button" data-action="back">' + esc(t("cart.back")) + "</button>" +
        '<div class="cart-trust"><span>' + CHECK + esc(t("cart.trust1")) + "</span><span>" + CHECK + esc(t("cart.trust2")) + "</span></div>";
    } else {
      var lines = S.cart.map(cartLine).join("");
      body = '<div class="cart-lines">' + lines + "</div>" +
        '<div class="cart-breakdown">' +
          '<div class="cart-totals cart-totals--sub"><span>' + esc(t("cart.subtotal")) + '</span><b>' + formatNum(total()) + " <small>" + esc(unit()) + "</small></b></div>" +
          '<div class="cart-totals cart-totals--sub"><span>' + esc(t("cart.shipping")) + (S.form.gov ? ' (' + esc(govName(S.form.gov)) + ')' : "") + '</span><b>' + formatNum(shippingCost()) + " <small>" + esc(unit()) + "</small></b></div>" +
          '<div class="cart-totals cart-totals--sub"><span>' + esc(t("cart.deposit")) + '</span><b>' + formatNum(payNow()) + " <small>" + esc(unit()) + "</small></b></div>" +
          '<div class="cart-totals cart-totals--sub"><span>' + esc(t("cart.remaining")) + '</span><b>' + formatNum(payLater()) + " <small>" + esc(unit()) + "</small></b></div>" +
        "</div>" +
        '<div class="cart-totals cart-totals--pay"><span>' + esc(t("cart.grandTotal")) + '</span><b>' + formatNum(grandTotal()) + " <small>" + esc(unit()) + "</small></b></div>" +
        (S.form.payment === "vodafone" ? "" : '<p class="cart-ship-note">' + esc(t("cart.shipNote")) + "</p>") +
        cartForm();
      foot = '<button class="btn btn--accent btn--block" type="button" data-action="review">' + esc(t("cart.review")) + ARROW + "</button>" +
        '<button class="cart-clear" type="button" data-action="clear">' + esc(t("cart.clear")) + "</button>" +
        '<div class="cart-trust"><span>' + CHECK + esc(t("cart.trust1")) + "</span><span>" + CHECK + esc(t("cart.trust2")) + "</span></div>";
    }

    wrap.innerHTML = '<div class="cart-scrim" data-action="close-cart"></div>' +
      '<aside class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cartTitle">' +
        head + progress + '<div class="cart-body" id="cartBody">' + body + "</div>" +
        (foot ? '<div class="cart-foot">' + foot + "</div>" : "") +
      "</aside>";
  }

  function syncLock() {
    document.body.classList.toggle("no-scroll", S.cartOpen || S.menuOpen || !!S.quickId);
  }

  function ensureQuickView() {
    var wrap = $("quickView");
    if (wrap) return wrap;
    wrap = document.createElement("div");
    wrap.className = "qv-wrap";
    wrap.id = "quickView";
    wrap.setAttribute("aria-hidden", "true");
    document.body.appendChild(wrap);
    return wrap;
  }

  function renderQuickView() {
    var wrap = ensureQuickView();
    if (!S.quickId) { wrap.innerHTML = ""; return; }
    var p = posterById(S.quickId);
    if (!p) { S.quickId = null; wrap.innerHTML = ""; return; }
    var selected = S.quickSize || selectedSizeFor(p);
    S.quickSize = selected;
    var pcat = DATA.categories.filter(function (c) { return c.id === p.cat; })[0];
    var sectionLabel = pcat ? (S.lang === "en" ? (pcat.en || pcat.ar) : (pcat.ar || pcat.en)) : "";
    var desc = S.lang === "en" ? (p.descEn || p.descAr || "") : (p.descAr || p.descEn || "");
    var colors = String(S.lang === "en" ? (p.colorsEn || p.colorsAr || "") : (p.colorsAr || p.colorsEn || "")).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var nowPrice = priceOf(selected, p.id);
    var oldVal = p.oldPrice && Number(p.oldPrice[selected]);
    var hasOld = Number.isFinite(oldVal) && oldVal > nowPrice;
    var priceHtml = '<small class="price-from">' + esc(t("collection.from")) + "</small>" +
      (hasOld ? '<span class="price-old">' + formatNum(oldVal) + "</span>" : "") +
      '<span class="price-now" data-qv-price>' + formatNum(nowPrice) + "</span>";
    wrap.innerHTML =
      '<div class="qv-overlay" data-action="close-quick"></div>' +
      '<aside class="qv-panel" role="dialog" aria-modal="true" aria-labelledby="qvTitle">' +
        '<button class="qv-close" type="button" data-action="close-quick" aria-label="' + esc(t("cart.close")) + '">' + CLOSE + '</button>' +
        '<div class="qv-media" style="aspect-ratio:' + (p.w || 3) + "/" + (p.h || 4) + '">' +
          '<div class="product-frame qv-frame">' +
            '<img src="' + esc(imgSrc(p)) + '" alt="' + esc(posterName(p)) + '" width="' + (p.w || 600) + '" height="' + (p.h || 800) + '" decoding="async">' +
          '</div>' +
        '</div>' +
        '<div class="qv-body">' +
          '<p class="eyebrow qv-eyebrow">' + esc(sectionLabel || t("collection.badge")) + '</p>' +
          '<h3 class="qv-title" id="qvTitle">' + esc(posterName(p)) + '</h3>' +
          (desc ? '<p class="qv-desc">' + esc(desc) + '</p>' : '') +
          (colors.length ? '<div class="product-options qv-colors">' + colors.map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + '</div>' : '') +
          '<p class="qv-label">' + esc(t("studio.size")) + '</p>' +
          '<div class="sizes qv-sizes" role="group" aria-label="' + esc(t("studio.size")) + '">' +
            posterSizes(p).map(function (sz) {
              var active = sz === selected;
              var label = S.lang === "en" ? "Size " + sz : "مقاس " + sz;
              return '<button class="size-btn' + (active ? " active" : "") + '" type="button" data-action="qv-size" data-pid="' + esc(p.id) + '" data-size="' + esc(sz) + '" aria-pressed="' + (active ? "true" : "false") + '" aria-label="' + esc(label) + '">' + esc(sz) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="qv-buy">' +
            '<span class="product-price' + (hasOld ? " product-price--sale" : "") + '">' + priceHtml + '<small>' + esc(unit()) + '</small></span>' +
            '<button class="add-btn qv-add" type="button" data-action="qv-add" data-pid="' + esc(p.id) + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>' +
              '<span>' + esc(t("collection.add")) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</aside>';
  }

  function openQuickView(pid) {
    var p = posterById(pid);
    if (!p) return;
    if (S.menuOpen) closeMenu();
    S.quickId = pid;
    S.quickSize = selectedSizeFor(p);
    S.lastFocus = document.activeElement;
    renderQuickView();
    var wrap = ensureQuickView();
    wrap.setAttribute("aria-hidden", "false");
    wrap.classList.add("open");
    syncLock();
    setTimeout(function () {
      var close = wrap.querySelector(".qv-close");
      if (close) close.focus();
    }, 60);
  }

  function closeQuickView() {
    var wrap = $("quickView");
    if (!wrap) return;
    S.quickId = null;
    S.quickSize = null;
    wrap.classList.remove("open");
    wrap.setAttribute("aria-hidden", "true");
    syncLock();
    if (S.lastFocus && document.body.contains(S.lastFocus)) {
      try { S.lastFocus.focus(); } catch (e) { /* noop */ }
    }
  }

  function openCart() {
    if (S.menuOpen) closeMenu();
    S.cartOpen = true;
    S.step = S.sending ? "ready" : (S.done && !S.done.seen && !S.cart.length ? "done" : "cart");
    S.lastFocus = document.activeElement;
    renderCart();
    var wrap = $("cartWrap");
    wrap.setAttribute("aria-hidden", "false");
    syncLock();
    requestAnimationFrame(function () { wrap.classList.add("open"); });
    setTimeout(function () {
      var close = wrap.querySelector(".cart-close");
      if (close) close.focus();
    }, 60);
  }

  function closeCart() {
    var wrap = $("cartWrap");
    if (!wrap) return;
    S.cartOpen = false;
    wrap.classList.remove("open");
    wrap.setAttribute("aria-hidden", "true");
    syncLock();
    if (S.lastFocus && document.body.contains(S.lastFocus)) {
      try { S.lastFocus.focus(); } catch (e) { /* noop */ }
    }
    setTimeout(function () {
      if (!S.cartOpen) wrap.innerHTML = "";
    }, 500);
  }

  function openMenu() {
    if (S.cartOpen) closeCart();
    S.menuOpen = true;
    S.lastFocus = document.activeElement;
    var menu = $("mobileMenu");
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    syncLock();
    setTimeout(function () {
      var close = menu.querySelector('[data-action="close-menu"]');
      if (close) close.focus();
    }, 60);
  }

  function closeMenu() {
    var menu = $("mobileMenu");
    if (!menu) return;
    S.menuOpen = false;
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    syncLock();
    if (S.lastFocus && document.body.contains(S.lastFocus)) {
      try { S.lastFocus.focus(); } catch (e) { /* noop */ }
    }
  }

  function validate() {
    var f = S.form, e = {};
    if (!f.name.trim()) e.name = 1;
    var phone = String(f.phone).replace(/[\s\-()]/g, "");
    if (phone.indexOf("+20") === 0) phone = "0" + phone.slice(3);
    else if (phone.indexOf("20") === 0 && phone.length === 12) phone = "0" + phone.slice(2);
    else if (phone.indexOf("1") === 0 && phone.length === 10) phone = "0" + phone;
    if (!/^01[0125][0-9]{8}$/.test(phone)) e.phone = 1;
    else S.form.phone = phone;
    if (!f.gov || GOV.ar.indexOf(f.gov) < 0) e.gov = 1;
    if (!String(f.city || "").trim()) e.city = 1;
    if (!f.addr.trim()) e.addr = 1;
    S.errors = e;
    return Object.keys(e).length === 0;
  }

  /* جوجل Apps Script مش بيرجع CORS headers، فـ fetch العادي هيفشل حتى لو الطلب وصل.
     الحل: إرسال POST بـ no-cors (بيوصل فعلاً)، وبعدين التحقق إن الطلب اتكتب في الشيت
     باستعلام JSONP صغير (action=check). بينجح بس لو الطلب موجود فعلاً في الشيت. */
  function scriptJsonp(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var cb = "vybeCheckCb" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      var s = document.createElement("script");
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        s.remove();
        delete window[cb];
        reject(new Error("timeout"));
      }, timeoutMs || 15000);
      window[cb] = function (data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        s.remove();
        delete window[cb];
        resolve(data);
      };
      s.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        s.remove();
        delete window[cb];
        reject(new Error("jsonp error"));
      };
      s.src = url + (url.indexOf("?") < 0 ? "?" : "&") + "callback=" + cb;
      document.head.appendChild(s);
    });
  }

  function hookUrl(hook, qs) {
    return String(hook).trim() + (String(hook).indexOf("?") < 0 ? "?" : "&") + qs;
  }

  function waitForOrderOnSheet(hook, orderId) {
    var deadline = Date.now() + 35000;
    function attempt() {
      return scriptJsonp(hookUrl(hook, "action=check&id=" + encodeURIComponent(orderId)), 12000)
        .then(function (data) { return !!(data && data.found); }, function () { return false; })
        .then(function (found) {
          if (found || Date.now() >= deadline) return found;
          return new Promise(function (res) { setTimeout(res, 2500); }).then(attempt);
        });
    }
    return attempt();
  }

  function sendToSheet() {
    var hook = String((DATA.settings && DATA.settings.sheetWebhook) || "").trim();
    /* لازم رابط نشر /exec. رابط /dev أو رابط الشيت نفسه مش بيشتغل من المتصفح */
    if (!/^https:\/\/script\.google\.com\/.+\/exec(\?[^\s]*)?$/.test(hook)) {
      return Promise.reject(new Error("bad webhook url"));
    }
    if (!window.fetch) return Promise.reject(new Error("no fetch"));
    var f = S.form;
    var items = S.cart.map(function (item) {
      if (item.type === "custom") {
        return t("cart.custom") + " | " + SZL[item.size] + " | qty " + item.qty + " | " + formatNum(priceOf(item.size) * item.qty) + " " + unit() + " (photo via WhatsApp)";  /* الصورة نفسها مش بتترفع */
      }
      var p = posterById(item.pid);
      return (p ? posterName(p) : item.pid) + " | " + SZL[item.size] + " | qty " + item.qty + " | " + formatNum(itemPrice(item) * item.qty) + " " + unit();
    });
    var payload = {
      orderId: S.orderId,
      createdAt: new Date().toISOString(),
      name: f.name,
      phone: f.phone,
      governorate: govName(f.gov),
      city: f.city,
      address: f.addr,
      delivery: deliveryName(f.delivery),
      payment: paymentName(f.payment),
      notes: f.notes || "",
      items: items,
      productsTotal: total(),
      shipping: shippingCost(),
      deposit: payNow(),
      remaining: payLater(),
      total: grandTotal(),
      status: "new"
    };
    /* no-cors: الرد من جوجل opaque ومش بيتقري، بس الطلب بيتنفذ على السيرفر.
       من غيرها المتصفح كان بيوقف الرد (CORS) ونعتبر الطلب فشل دايماً. */
    return fetch(hook, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(function () {
      /* التأكد إن الطلب اتكتب فعلاً، وإلا العميل يرجع لزرار واتساب كبديل آمن */
      return waitForOrderOnSheet(hook, payload.orderId);
    }).then(function (found) {
      if (!found) throw new Error("order not found on sheet");
    });
  }

  function confirmOrder() {
    if (S.sending || !S.cart.length) return;
    var sent = S.cart.slice();
    var info = {
      orderId: S.orderId,
      deposit: payNow(),
      hasPhoto: sent.some(function (item) { return item.type === "custom"; })
    };
    S.sending = true;
    S.sendFailed = false;
    renderCart();
    sendToSheet().then(function () {
      S.sending = false;
      S.done = info;
      S.cart = S.cart.filter(function (item) { return sent.indexOf(item) < 0; });
      S.orderId = "";
      S.form.notes = "";
      S.step = "done";
      saveCart();
      updateCartCount(true);
      if (!S.cartOpen) return;
      renderCart();
      var title = $("cartWrap").querySelector(".cart-review-title");
      if (title) title.focus();
    }, function () {
      S.sending = false;
      S.sendFailed = true;
      S.step = "ready";
      if (S.cartOpen) renderCart();
    });
  }

  function reviewOrder() {
    if (!validate()) {
      renderCart();
      var order = ["name", "phone", "gov", "city", "addr"];
      for (var i = 0; i < order.length; i++) {
        if (S.errors[order[i]]) {
          var input = $("cartWrap").querySelector('[name="' + order[i] + '"]');
          if (input) input.focus();
          break;
        }
      }
      return;
    }
    if (!S.orderId) {
      S.orderId = "VYBE-" + Date.now().toString(36).toUpperCase().slice(-6);
    }
    S.sendFailed = false;
    S.step = "ready";
    renderCart();
    var body = $("cartBody");
    if (body) body.scrollTop = 0;
    var title = $("cartWrap").querySelector(".cart-review-title");
    if (title) title.focus();
  }

  function clearError(name) {
    if (!S.errors[name]) return;
    delete S.errors[name];
    var input = $("cartWrap").querySelector('[name="' + name + '"]');
    var field = input ? input.closest(".field") : null;
    if (field) {
      field.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
      var err = field.querySelector(".err");
      if (err) err.textContent = "";
    }
  }

  /* ---------- language and static copy ---------- */
  /* لينكات صفحات الأقسام (أعلام، ليد، ديكور) في الهيدر والفوتر وقائمة الموبايل — بتتضاف مرة واحدة لكل مكان، ولو الصفحة فيها اللينك أصلًا بتتخطى */
  var DEPT_LINKS = [
    { href: "flags.html", key: "nav.flags" },
    { href: "led.html", key: "nav.led" },
    { href: "decor.html", key: "nav.decor" }
  ];
  function injectDeptLinks() {
    var containers = [];
    var mainNav = document.querySelector(".main-nav");
    if (mainNav) containers.push(mainNav);
    var menuNav = document.querySelector(".mobile-menu__nav");
    if (menuNav) containers.push(menuNav);
    var firstCol = document.querySelector(".footer-col");
    if (firstCol) containers.push(firstCol);
    containers.forEach(function (box) {
      DEPT_LINKS.forEach(function (link) {
        if (box.querySelector('a[href="' + link.href + '"]')) return;
        var a = document.createElement("a");
        a.setAttribute("href", link.href);
        a.setAttribute("data-i18n", link.key);
        a.textContent = t(link.key);
        box.appendChild(a);
      });
    });
  }

  /* شريط الأقسام تحت الهيدر: العميل شايف هو في أنهي قسم، ويقدر يتنقل بين الأقسام الأربعة */
  var DEPT_ICONS = {
    frames: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1"></rect><path d="M12 4v16"></path></svg>',
    flags: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"></path><path d="M5 4h13l-3 4 3 4H5"></path></svg>',
    led: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10.5 21h3"></path><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1.1 2.2h5c.1-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"></path></svg>',
    decor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"></path><path d="M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3z"></path><path d="M5 19v1.5M19 19v1.5"></path></svg>',
    "home-decor": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"></path><path d="M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3z"></path><path d="M5 19v1.5M19 19v1.5"></path></svg>'
  };
  var DEPT_LIST = [
    { id: "frames", href: "frames.html", key: "nav.frames" },
    { id: "flags", href: "flags.html", key: "nav.flags" },
    { id: "led", href: "led.html", key: "nav.led" },
    { id: "home-decor", href: "decor.html", key: "nav.decor" }
  ];
  function currentDept() {
    var pageCat = document.body ? document.body.getAttribute("data-page-cat") : null;
    if (pageCat) return pageCat;
    var path = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (path === "frames.html" || path === "products.html" || path === "category.html") return "frames";
    if (path === "flags.html") return "flags";
    if (path === "led.html") return "led";
    if (path === "decor.html") return "home-decor";
    return "";
  }
  function renderDeptSwitch() {
    var box = $("deptSwitch");
    if (!box) return;
    var active = currentDept();
    var posters = availablePosters();
    box.innerHTML = '<span class="dept-switch__label">' + esc(t("dept.switch")) + "</span>" +
      DEPT_LIST.map(function (d) {
        var count = d.id === "frames" ? posters.length : posters.filter(function (p) { return p.cat === d.id; }).length;
        var status = count > 0 ? designsText(count) : t("dept.soon");
        return '<a class="dept-switch__link' + (d.id === active ? " is-active" : "") + '"' +
          (d.id === active ? ' aria-current="page"' : "") +
          ' href="' + d.href + '">' + DEPT_ICONS[d.id] + "<span>" + esc(t(d.key)) + "</span><small>" + esc(status) + "</small></a>";
      }).join("");
  }

  function applyLanguage() {
    var dict = I18N[S.lang] || I18N.ar;
    document.documentElement.setAttribute("lang", S.lang);
    document.documentElement.setAttribute("dir", dict.dir);

    var root = document.documentElement;
    var titleAr = root.getAttribute("data-title-ar");
    var titleEn = root.getAttribute("data-title-en");
    var pageTitle = S.lang === "en" ? (titleEn || titleAr) : (titleAr || titleEn);
    var descAr = root.getAttribute("data-desc-ar");
    var descEn = root.getAttribute("data-desc-en");
    var pageDesc = S.lang === "en" ? (descEn || descAr) : (descAr || descEn);

    document.title = pageTitle || dict["meta.title"];
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", pageDesc || dict["meta.desc"]);
    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", pageTitle || dict["meta.title"]);
    var ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", pageDesc || dict["meta.desc"]);
    var ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) ogLocale.setAttribute("content", S.lang === "ar" ? "ar_EG" : "en_US");

    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key] != null) el.textContent = dict[key];
    });

    var langBtn = document.querySelector('[data-action="lang"]');
    if (langBtn) {
      langBtn.textContent = S.lang === "ar" ? "EN" : "ع";
      langBtn.setAttribute("aria-label", t("nav.lang"));
    }
    var menuBtn = $("menuBtn");
    if (menuBtn) menuBtn.setAttribute("aria-label", t("nav.menu"));
    var menu = $("mobileMenu");
    if (menu) {
      menu.setAttribute("aria-label", t("nav.menu"));
      var menuClose = menu.querySelector('[data-action="close-menu"]');
      if (menuClose) menuClose.setAttribute("aria-label", t("nav.close"));
    }
    updateThemeButton();
    updateCartCount();
    updatePosterAlts();
    updateContact();
    var statDesigns = $("statDesigns");
    if (statDesigns) statDesigns.textContent = availablePosters().length;
    var sizesStat = document.querySelector(".hero-stat b");
    if (sizesStat && sizesStat !== statDesigns) sizesStat.textContent = SZ.length;
    renderAnnounce();
    injectDeptLinks();
    renderDeptSwitch();
    renderProductTools();
    renderFilters();
    renderAllProducts();
    renderCategoryPage();
    renderSizes();
    renderStudio();
    if (S.quickId) renderQuickView();
    if (S.cartOpen) renderCart();
    refreshWaLinks();
  }

  function updatePosterAlts() {
    $$("[data-poster-alt]").forEach(function (img) {
      var p = posterById(img.getAttribute("data-poster-alt"));
      if (p) img.alt = posterName(p);
    });
  }

  function updateContact() {
    var display = waDisplay();
    var phone = $("footerPhone");
    if (phone) {
      phone.textContent = display;
      phone.href = "tel:+" + waNumber();
    }
    var menuPhone = $("menuPhone");
    if (menuPhone) menuPhone.textContent = display;

    var tk = DATA.settings.tiktok;
    ["tiktokLink", "tiktokLinkMenu"].forEach(function (id) {
      var link = $(id);
      if (!link) return;
      if (tk) {
        link.href = "https://www.tiktok.com/@" + tk;
        link.hidden = false;
      } else {
        link.hidden = true;
      }
    });
    var ig = DATA.settings.instagram;
    var insta = $("instagramLink");
    if (insta) {
      if (ig) {
        insta.href = "https://www.instagram.com/" + ig;
        insta.hidden = false;
      } else {
        insta.hidden = true;
      }
    }
    var year = $("year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ---------- reveal ---------- */
  function observeReveals() {
    var items = $$(".reveal:not(.is-in)");
    if (!("IntersectionObserver" in window) || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- events ---------- */
  function bindEvents() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-action]");
      if (!el) return;
      var action = el.getAttribute("data-action");

      if (action === "lang") {
        S.lang = S.lang === "ar" ? "en" : "ar";
        store("vybe-lang", S.lang);
        applyLanguage();
      } else if (action === "theme") {
        applyTheme(isDark() ? "light" : "dark");
      } else if (action === "cart") {
        openCart();
      } else if (action === "menu") {
        openMenu();
      } else if (action === "close-cart") {
        closeCart();
      } else if (action === "close-menu") {
        closeMenu();
      } else if (action === "filter") {
        var filterCat = el.getAttribute("data-cat");
        /* في صفحة القسم: كل قسم له صفحته، فالنقر بينقل لصفحة القسم التاني */
        if (document.body.getAttribute("data-category-page") === "1") {
          window.location.href = filterCat === "all" ? "products.html" : "category.html?cat=" + encodeURIComponent(filterCat);
          return;
        }
        setCategory(filterCat);
      } else if (action === "see-more") {
        var moreKey = el.getAttribute("data-shelf");
        if (!moreKey) return;
        S.expandedShelves[moreKey] = !S.expandedShelves[moreKey];
        renderHomeShelves();
        var nextMore = $("see-" + moreKey);
        if (nextMore) nextMore.focus();
      } else if (action === "size") {
        updateProductSize(el.getAttribute("data-pid"), el.getAttribute("data-size"));
      } else if (action === "shop-more") {
        S.shopLimit += 24;
        renderProducts();
      } else if (action === "reset-shop") {
        S.search = "";
        S.shopLimit = 24;
        if (document.body.getAttribute("data-category-page") !== "1") S.category = "all";
        S.priceFilter = "all";
        S.sort = "featured";
        renderFilters();
        renderProductTools();
        renderAllProducts();
        var searchInput = $("productSearch");
        if (searchInput) searchInput.focus();
      } else if (action === "add") {
        var pid = el.getAttribute("data-pid");
        addPoster(pid, el.getAttribute("data-size") || S.sizeSel[pid] || S.defaultSize);
      } else if (action === "quick-view") {
        openQuickView(el.getAttribute("data-pid"));
      } else if (action === "close-quick") {
        closeQuickView();
      } else if (action === "qv-size") {
        var qpid = el.getAttribute("data-pid");
        S.quickSize = el.getAttribute("data-size");
        renderQuickView();
        var qbtn = document.querySelector('.qv-sizes [data-size="' + CSS.escape(S.quickSize) + '"]');
        if (qbtn) qbtn.focus();
      } else if (action === "qv-add") {
        var qaddPid = el.getAttribute("data-pid");
        addPoster(qaddPid, S.quickSize || selectedSizeFor(posterById(qaddPid) || {}));
        closeQuickView();
      } else if (action === "pick-size") {
        pickSize(el.getAttribute("data-size"));
      } else if (action === "add-custom") {
        addCustom();
      } else if (action === "confirm") {
        confirmOrder();
      } else if (action === "review") {
        reviewOrder();
      } else if (action === "back") {
        S.step = "cart";
        renderCart();
        var body = $("cartBody");
        if (body) body.scrollTop = 0;
      } else if (action === "clear") {
        S.cart = [];
        S.errors = {};
        S.orderId = "";
        S.step = "cart";
        saveCart();
        updateCartCount(true);
        renderCart();
        toast(t("toast.cleared"));
      } else if (action === "inc") {
        var incIndex = Number(el.getAttribute("data-i"));
        if (S.cart[incIndex]) {
          S.cart[incIndex].qty = Math.min(99, S.cart[incIndex].qty + 1);
          saveCart();
          updateCartCount();
          renderCart();
        }
      } else if (action === "dec") {
        var decIndex = Number(el.getAttribute("data-i"));
        if (S.cart[decIndex] && S.cart[decIndex].qty > 1) {
          S.cart[decIndex].qty -= 1;
          saveCart();
          updateCartCount();
          renderCart();
        }
      } else if (action === "remove") {
        var rmIndex = Number(el.getAttribute("data-i"));
        if (S.cart[rmIndex]) {
          S.cart.splice(rmIndex, 1);
          saveCart();
          updateCartCount(true);
          if (!S.cart.length) S.step = "cart";
          renderCart();
          toast(t("toast.removed"));
        }
      } else if (action === "browse") {
        closeCart();
        setTimeout(function () {
          var target = $("collection");
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 300);
      } else if (action === "copy-msg") {
        copyText(orderMessage(), t("toast.copied"));
      }
    });

    document.addEventListener("input", function (e) {
      var el = e.target;
      if (el.id === "productSearch") {
        S.search = el.value;
        S.shopLimit = 24;
        renderAllProducts();
      }
      if (el.matches('[data-bind="form"]')) {
        S.form[el.name] = el.value;
        clearError(el.name);
      }
    });

    document.addEventListener("change", function (e) {
      var el = e.target;
      if (el.id === "productSort") {
        S.sort = SORT_OPTS.indexOf(el.value) >= 0 ? el.value : "featured";
        S.shopLimit = 24;
        renderProducts();
        return;
      }
      if (el.matches("[data-studio]")) {
        var key = el.getAttribute("data-studio");
        if (key === "mat") S.studio.mat = el.checked;
        else S.studio[key] = el.value;
        renderStudio();
        return;
      }
      if (el.matches('[data-bind="form"]')) {
        S.form[el.name] = el.value;
        clearError(el.name);
        if ((el.name === "gov" || el.name === "payment") && S.step !== "ready") renderCart();
        return;
      }
      if (el.id === "studioFile") handleStudioFile(el);
    });

    document.addEventListener("submit", function (e) {
      if (e.target && e.target.id === "orderForm") {
        e.preventDefault();
        reviewOrder();
      }
    });

    document.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a, input, select, textarea")) {
        var qv = e.target.closest('[data-action="quick-view"]');
        if (qv) { e.preventDefault(); openQuickView(qv.getAttribute("data-pid")); return; }
      }
      if (e.key === "Escape") {
        if (S.quickId) {
          e.preventDefault();
          closeQuickView();
          return;
        }
        if (S.cartOpen) {
          e.preventDefault();
          closeCart();
          return;
        }
        if (S.menuOpen) {
          e.preventDefault();
          closeMenu();
          return;
        }
      }
      if (e.key !== "Tab") return;
      var container = S.quickId ? document.querySelector(".qv-panel") : (S.cartOpen ? document.querySelector(".cart-drawer") : (S.menuOpen ? $("mobileMenu") : null));
      if (!container) return;
      var focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container).filter(function (el) {
        return el.getClientRects().length > 0;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    $$("#mobileMenu a[href^='#']").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });

    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function onScroll() {
    var head = $("siteHead");
    if (head) head.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  function initSchema() {
    var sameAs = [];
    if (DATA.settings.tiktok) sameAs.push("https://www.tiktok.com/@" + DATA.settings.tiktok);
    if (DATA.settings.instagram) sameAs.push("https://www.instagram.com/" + DATA.settings.instagram);
    var schema = {
      "@context": "https://schema.org",
      "@type": "Store",
      name: "VYBE",
      description: "Framed posters, made with care in Cairo and delivered across Egypt.",
      telephone: "+" + waNumber(),
      priceRange: "200–330 EGP",
      currenciesAccepted: "EGP",
      paymentAccepted: "Deposit by Vodafone Cash, balance on delivery",
      areaServed: "EG",
      image: "images/barek.jpg",
      sameAs: sameAs
    };
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }

  function initTheme() {
    var saved = store("vybe-theme");
    if (saved === "dark" || saved === "light") applyTheme(saved);
    else {
      updateThemeButton();
      updateThemeMeta();
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var handler = function () {
        if (!document.documentElement.getAttribute("data-theme")) {
          updateThemeButton();
          updateThemeMeta();
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", handler);
      else if (mq.addListener) mq.addListener(handler);
    }
  }

  /* صفحة قسم واحدة (category.html): العنوان والوصف بيتبدلوا حسب القسم اللي في اللينك ?cat=
     القسم بييجي من الكتالوج، فأي ديكور جديد (أعلام...) له صفحة فورًا من غير ملف جديد */
  function renderCategoryPage() {
    if (!document.body || document.body.getAttribute("data-category-page") !== "1") return;
    var cat = DATA.categories.filter(function (c) { return c.id === S.category; })[0];
    /* القسم لسه ما اتضافش للكتالوج (زي الأعلام حاليًا): سيب عنوان الصفحة الثابت زي ما هو في الـ HTML */
    if (!cat) return;
    var titleEl = $("categoryPageTitle");
    var leadEl = $("categoryPageLead");
    var eyebrowEl = $("categoryPageEyebrow");
    var heading = catName(cat);
    if (titleEl) titleEl.textContent = heading;
    if (leadEl) leadEl.textContent = t("home.cats.lead");
    if (eyebrowEl) eyebrowEl.textContent = catName(cat);
    document.title = heading + " | VYBE";
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", heading + " — " + t("home.cats.lead"));
  }

  function initCategoryFromUrl() {
    try {
      var cat = new URLSearchParams(window.location.search).get("cat");
      var pageCat = document.body ? document.body.getAttribute("data-page-cat") : null;
      if (!cat) cat = pageCat;
      var known = DATA.categories.some(function (c) { return c.id === cat; });
      if (cat && (known || pageCat === cat)) S.category = cat;
    } catch (e) { /* old browsers: ignore */ }
  }

  function init() {
    var savedLang = store("vybe-lang");
    if (savedLang === "ar" || savedLang === "en") S.lang = savedLang;
    document.documentElement.classList.remove("no-js");
    loadCart();
    initTheme();
    initCategoryFromUrl();
    bindEvents();
    applyLanguage();
    updateCartCount();
    observeReveals();
    onScroll();
  }

  init();
})();
