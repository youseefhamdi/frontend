"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PatientDashboardData } from "./page";
import styles from "./motivation.module.css";

interface Props {
  data: PatientDashboardData;
  lang: "en" | "ar";
}

/* ================================================================
   DATA
   ================================================================ */

const QURAN = [
  {
    ar: "وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ",
    ref: "الشعراء ٢٦:٨٠",
    meaningAr: "وإذا مرضتُ فاللهُ يشفيني — فثِقْ بالشافي دائماً.",
    meaningEn: "And when I am ill, it is He who cures me.",
  },
  {
    ar: "وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ",
    ref: "الإسراء ١٧:٨٢",
    meaningAr: "القرآنُ شفاءٌ للقلوبِ والأبدانِ — فأحسِنْ تلاوتَهُ واستماعَهُ.",
    meaningEn: "And We send down of the Qur'an that which is healing and mercy for the believers.",
  },
  {
    ar: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    ref: "الرعد ١٣:٢٨",
    meaningAr: "بالذكرِ يهدأُ القلبُ ويستريحُ من همومِ الدنيا.",
    meaningEn: "By the remembrance of Allah hearts find rest.",
  },
  {
    ar: "وَأَمَّنْ خَافَ مَقَامَ رَبِّهِ وَنَهَى النَّفْسَ عَنِ الْهَوَىٰ فَإِنَّ الْجَنَّةَ هِيَ الْمَأْوَىٰ",
    ref: "النازعات ٧٩:٤٠-٤١",
    meaningAr: "مَن تَجرَّدَ للهِ وكَبَحَ نفسَهُ عنِ الهوى، فجنتُهُ ثباتُهُ ومرتَعُهُ.",
    meaningEn: "And the one who feared the standing before his Lord and prevented the soul from [unlawful] inclination, then indeed, Paradise will be [his] refuge.",
  },
  {
    ar: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ",
    ref: "الطلاق ٦٥:٣",
    meaningAr: "توكَّلْ على اللهِ حقَّ توكُّلهِ، فهوَ كافيكَ ومُعينُكَ.",
    meaningEn: "And whoever relies upon Allah — then He is sufficient for him.",
  },
  {
    ar: "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ",
    ref: "الزمر ٣٩:٥٣",
    meaningAr: "مهما بلغَ ذنبُكَ، فلا تيأسْ — فَبابُ اللهِ مفتوحٌ دائماً.",
    meaningEn: "Say, 'O My servants who have transgressed against themselves, do not despair of the mercy of Allah.'",
  },
  {
    ar: "لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا",
    ref: "التوبة ٩:٤٠",
    meaningAr: "لا تخفْ ولا تحزنْ، فأنتَ لستَ وحدكَ أبداً.",
    meaningEn: "Do not grieve; indeed, Allah is with us.",
  },
  {
    ar: "ادْخُلُوهَا بِسَلَامٍ آمِنِينَ وَنَزَعْنَا مَا فِي صُدُورِهِم مِّنْ غِلٍّ",
    ref: "الحجر ١٥:٤٦-٤٧",
    meaningAr: "الجنةُ دارُ السلامِ الأبديّ، حيثُ لا خوفٌ ولا قلقٌ ولا مرضٌ.",
    meaningEn: "Enter it in peace, safe. And We will remove whatever is in their breasts of resentment.",
  },
  {
    ar: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    ref: "الشرح ٩٤:٥",
    meaningAr: "مع كلِّ صعوبةٍ يأتي فرجٌ من اللهِ لا تُدركُهُ.",
    meaningEn: "For indeed, with hardship [will be] ease.",
  },
  {
    ar: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
    ref: "البقرة ٢:١٥٣",
    meaningAr: "الصبرُ مفتاحُ الفرجِ — ومعَهُ يكونُ اللهُ رفيقَكَ في كلِّ خطوةٍ.",
    meaningEn: "Indeed, Allah is with the patient.",
  },
  {
    ar: "وَبَشِّرِ الصَّابِرِينَ الَّذِينَ إِذَا أَصَابَتْهُم مُّصِيبَةٌ قَالُوا إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ",
    ref: "البقرة ٢:١٥٥",
    meaningAr: "البِشارةُ للصابرينَ الذينَ يلجأونَ إلى ربِّهم في الشدّةِ.",
    meaningEn:
      "Give glad tidings to the patient who, when afflicted, say: 'Indeed we belong to Allah, and indeed to Him we will return.'",
  },
  {
    ar: "أَمَّنْ يُجِيبُ الْمُضْطَرَّ إِذَا دَعَاهُ وَيَكْشِفُ السُّوءَ",
    ref: "النمل ٢٧:٦٢",
    meaningAr: "إذا ضاقَتْ بكَ الحالُ، فادعُ اللهَ — فهوَ يُجيبُ المضطرَّ إذا دعاهُ.",
    meaningEn: "Is He [not best] who responds to the desperate one when he calls upon Him and removes evil?",
  },
  {
    ar: "وَقُلْ رَبِّ أَنزِلْنِي مُنزَلًا مُّبَارَكًا وَأَنتَ خَيْرُ الْمُنزِلِينَ",
    ref: "المؤمنون ٢٣:٢٩",
    meaningAr: "كُلُّ حالٍ فيها ذكرُ اللهِ يُبارِكُها ويُحسِّنُها.",
    meaningEn: "And say, 'My Lord, let me land at a blessed landing place, and You are the best to accommodate [travelers].'",
  },
];

const HADITHS = [
  {
    ar: "مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ وَلَا وَصَبٍ... إِلَّا كَفَّرَ اللَّهُ بِهَا مِنْ خَطَايَاهُ",
    src: "البخاري ومسلم",
    meaningAr: "كلُّ ألمٍ يمحوُ سيئةً — فأجرُكَ عظيمٌ بإذن الله.",
    meaningEn:
      "No fatigue, illness, or anxiety befalls a Muslim except that Allah expiates some of his sins.",
  },
  {
    ar: "تَمَسَّكْ بِيَدِهِ وَقَالَ: كَيْفَ تَجِدُكَ؟ قَالَ: أَشْكُو إِلَى اللَّهِ ضَرِّي. قَالَ: إِنْ تَشْكُ إِلَيَّ ضَرَّكَ كَمَا تَشْكُوهُ لِلَّهِ تَعَالَى لأَكْفِنَّكَ ضَرَّكَ، وَلَكِنِّي أَنْصَحُكَ أَنْ تَقُولَ: اللَّهُمَّ اشْفِنِي، شِفَاءً لاَ يُغَادِرُ سَقَمًا",
    src: "الطبراني",
    meaningAr: "دعاءُ الشفاءِ هوَ سلاحُكَ الأول — اقرَأْهُ بيقينٍ وتوكُّلٍ.",
    meaningEn: "A healing supplication was taught: 'O Allah, heal me with a healing that leaves no ailment behind.'",
  },
  {
    ar: "عَجَبًا لأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ لَهُ خَيْرٌ",
    src: "مسلم",
    meaningAr: "مَن رضيَ بقضاءِ اللهِ، أعطاهُ اللهُ الخيرَ من كلِّ حدث.",
    meaningEn:
      "Wondrous is the affair of the believer. Every affair of his is good.",
  },
  {
    ar: "كَمَا تَدِينُ تُدَانُ، وَإِذَا شَكَرْتُمْ لأَزِيدَنَّكُمْ، وَإِذَا اسْتَغْفَرْتُمْ غَفَرْتُ لَكُمْ",
    src: "السنن الكبرى",
    meaningAr: "الشكرُ يزيدُ النعمَ، والاستغفارُ يمحوُ الزللَ — اجعلهما صاحبَكَ الدائمَ.",
    meaningEn: "If you are grateful, I will surely increase you; and if you seek forgiveness, I will forgive you.",
  },
  {
    ar: "تَدَاوَوْا فَإِنَّ اللَّهَ لَمْ يَضَعْ دَاءً إِلَّا وَضَعَ لَهُ دَوَاءً",
    src: "أبو داود",
    meaningAr: "الطبُّ سُنَّةٌ من سننِ اللهِ — فثِقْ بالعلاجِ والشفاء.",
    meaningEn:
      "Seek treatment, for Allah did not create a disease without creating a cure for it.",
  },
  {
    ar: "مَنْ أَصْبَحَ مِنْكُمْ بِآمِنٍ فِي سِكَنِهِ، بِصِحَّةٍ فِي جَسَدِهِ، عِنْدَهُ قُوتُ يَوْمِهِ، فَكَأَنَّمَا حِيزَتْ لَهُ الدُّنْيَا بِحَذَافِيرِهَا",
    src: "الترمذي",
    meaningAr: "الأمانُ والصحةُ والقُوتُ — نعمٌ لا تُقدَّرُ إلا بفقدانِها.",
    meaningEn: "Whoever among you wakes up secure in his dwelling, healthy in his body, and having his food for the day, it is as if the entire world has been gathered for him.",
  },
  {
    ar: "إِنَّ اللَّهَ إِذَا أَحَبَّ عَبْدًا ابْتَلَاهُ",
    src: "الترمذي",
    meaningAr: "ابتلاءُ المحبوبِ اختبارٌ يَرفعُ درجتَهُ عندَ ربِّه.",
    meaningEn:
      "When Allah loves a servant, He tests him. Whoever is pleased, for him is pleasure.",
  },
  {
    ar: "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُصِبْ مِنْهُ",
    src: "البخاري",
    meaningAr: "ما أصابَكَ من ضرٍّ فهوَ خيرٌ يُريدُهُ اللهُ لكَ.",
    meaningEn: "When Allah intends good for someone, He causes them to be afflicted.",
  },
];

const STORIES = [
  {
    name: "أيوب عليه السلام",
    role: "نبيُّ اللهِ الصَّابرُ",
    story:
      "ابتُلي أيوبُ عليه السلامُ بسنينٍ من الألمِ الجسديِّ، فصبرَ حتى نسِيَ الناسُ أنهُ كانَ رجلًا صالحًا. لم يتذمَّرْ على اللهِ قطُّ، بل قال: {إِنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ} — فردَّ اللهُ عليهِ: {ارْكُضْ بِرِجْلِكَ هَٰذَا مُغْتَسَلٌ بَارِدٌ وَشَرَابٌ} فشفاهُ اللهُ وأعادَ لهُ أضعافَ ما أُصيبَ. فأيُّ أملٍ أعظمُ من هذا؟",
    lesson:
      "تسليمٌ كاملٌ للهِ مهما طالَ البلاءُ — والشفاءُ يأتي بأمرِ اللهِ لا بقدرِ التكنولوجيا.",
    ecgColor: "gold" as const,
  },
  {
    name: "يعقوب عليه السلام",
    role: "نبيُّ اللهِ الحليمُ",
    story:
      "بكى يعقوبُ عليه السلامُ حتى ابيضَّتْ عيناهُ من الحُزنِ على يُوسفَ — ليسَ مرضًا جسديًّا فقطْ، بل ألمُ القلبِ الأشدُّ. قالوا: {تَاللَّهِ تَفْتَأُ تَذْكُرُ يُوسُفَ} فردَّ بكلامٍ خالدٍ: {إِنَّمَا أَشْكُو بَثِّي وَحُزْنِي إِلَى اللَّهِ} — ثمَّ أرسلَ اللهُ 필 قميصَ يُوسفَ فألبسَهُ يعقوبَ: {فَلَمَّا أَن جَاءَ الْبَشِيرُ أَلْقَاهُ عَلَىٰ وَجْهِهِ فَارْتَدَّ بَصِيرًا} فشُفيَ تمامًا بأمرِ اللهِ.",
    lesson:
      "لا يُغلقُ اللهُ بابًا إلا ليفتحَ عشرةً — حتى العمى لا يقفُ أمامَ قُدرةِ اللهِ.",
    ecgColor: "cyan" as const,
  },
  {
    name: "الفضيل بن عياض",
    role: "إمامُ التَّابِعينَ وزاهدُ خُراسانَ",
    story:
      "أُصيبَ الفضيلُ رحمهُ اللهُ بألمٍ شديدٍ كادَ يُفقِدُهُ صبرَهُ. فقالَ لهُ أحدُ تلاميذِهِ: يا سيدي، ألا تدعوُ اللهَ أنْ يُرفِعَ عنكَ؟ فأجابَ: {وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ} — ثمَّ تابعَ: إنِّي أُحِبُّ أنْ أرىَ اللهَ قدْ رضيَ عنيَ قبلَ أنْ يرانيَ في مرضي هذا. وماتَ رحمهُ اللهُ على تسليمٍ كاملٍ، فكانَ مِنهاجَ العلماءِ: العلمُ والتوبةُ والصبرُ.",
    lesson:
      "التسليمُ أعلى درجاتِ اليقينِ — العلمُ نافعٌ لكنَّ الشفاءَ بيدِ اللهِ وحدهُ.",
    ecgColor: "violet" as const,
  },
  {
    name: "الإمام أحمد بن حنبل",
    role: "إمامُ أهلِ السُّنَّةِ",
    story:
      "قُبِضَ على الإمامِ أحمدَ وسُجِنَ وضُرِبَ ضربًا مبرحًا حتى أُصيبَ بمرضٍ شديدٍ لم يُفارِقْهُ حتى وفاتِهِ. ومعَ ذلكَ، قالَ وهوَ يُجالَسُ الموتَ: {وَمَا مُحَمَّدٌ إِلَّا رَسُولٌ قَدْ خَلَتْ مِن قَبْلِهِ الرُّسُلُ} — لم يشكُّ لحظةً، ولم يتذمَّرْ. بل كانَ يُصلِّي قائمًا رغمَ الألمِ حتى آخرِ أيامِهِ. قالَ تعالى: {إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُم بِغَيْرِ حِسَابٍ}.",
    lesson:
      "القلبُ المُوَحِّدُ لا ينفَعُهُ الدواءُ وحدهُ — بل ينفَعُهُ أيضًا صِدقُ توكُّلِهِ على اللهِ.",
    ecgColor: "cyan" as const,
  },
  {
    name: "الإمام الشافعي",
    role: "إمامُ المذاهبِ المُتَّفَقِ عليه",
    story:
      "كانَ الشافعيُّ رحمهُ اللهُ يُعاني من مرضٍ مُزمنٍ طوالَ حياتِهِ، حتى قيلَ: لم يُمسِ ليلةً إلا وهوَ يتوجَّعُ. ومعَ ذلكَ، نظمَ الشعرَ وصنَّفَ الكتبَ وبنىَ مذهبًا يقرأُهُ المسلمونَ إلى يومِ القيامةِ. وفي لحظةِ ألَمٍ، قالَ: {شَكَوْتُ إِلَى وَكِيعٍ سُوءَ حِفْظِي... فأخبرني بتركِ المعاصي} — فإنَّ العلاجَ الأولَ للبدنِ هوَ تطهيرُ القلبِ.",
    lesson:
      "العلمُ والإبداعُ يُزهرانِ حتى في أشدِّ الأوجاعِ — فلا تُضيِّعْ وقتَكَ في الشكوى.",
    ecgColor: "gold" as const,
  },
];

const AFFIRMATIONS = [
  "أنا في أيدٍ أمينة، وكلُّ تفصيلٍ في رحلتي مُحْكَمٌ بإذن الله.",
  "جسدي مليءٌ بالحياة، وكلُّ خليّةٍ فيه تسعى نحوَ العافية.",
  "أثقُ بالفريقِ الطبّيّ، وأثقُ بالله الذي لا يُضِلُّ خَطَّهُ.",
  "كلُّ نَفَسٍ جديدٍ يملأُني طاقةً، وكلُّ لحظةٍ تُقَرِّبُني من الشفاء.",
  "أُطلِقُ كلَّ قلقٍ، وأستبدلُهُ بطمأنينةٍ تملأُ قلبي.",
  "هذا الإجراء ليسَ نهايةً، بل بابٌ جديدٌ يفتحُ على صحةٍ وعافية.",
];

const WELLNESS = [
  {
    ar: "نومٌ هادئ",
    da: "استرخِ قبل النوم، واستودعِ اللهَ نفسَك. النومُ عمادُ الصحة.",
    de: "Sleep early and rest deeply — sleep is the foundation of healing.",
  },
  {
    ar: "ذكرٌ طيب",
    da: "ردِّدْ بقلبٍ حاضر: 'حسبي الله ونعم الوكيل' — فإنّها تُذيبُ الهمومَ.",
    de: "Say 'Hasbunallahu wa ni'mal wakeel' with presence — it dissolves worry.",
  },
  {
    ar: "ترطيبٌ وعناية",
    da: "اشربْ الماءَ بنيّةِ الشفاء، واتَّبِعْ تعليماتِ فريقِكَ بثقة.",
    de: "Hydrate with intention, and follow your care team's guidance with trust.",
  },
  {
    ar: "شكرٌ وتفاؤل",
    da: "اكتبْ نعمةً واحدةً الآن. الشكرُ يفتحُ الأبوابَ المغلقة.",
    de: "Write down one blessing you have right now. Gratitude opens closed doors.",
  },
  {
    ar: "استعدادٌ ذكي",
    da: "دوِّنْ أسئلتَكَ للطبيب. المعرفةُ تُطفئُ شموعَ الخوف.",
    de: "Jot down questions for your doctor. Knowledge extinguishes the candles of fear.",
  },
  {
    ar: "ثقةٌ بالخطة",
    da: "تذكَّرْ: إجراؤكَ تمَّت مراجعتُهُ بعنايةٍ فائقة. أنتَ في أتمِّ حالةٍ ممكنة.",
    de: "Your procedure has been reviewed with utmost care. You are in the best possible hands.",
  },
];

const LABELS = {
  ar: {
    heroBadge: "رفيقُ رعايتك",
    heroSub:
      "كُلُّ تفصيلٍ في رحلتكَ مُحْكَمٌ بإذن الله. تنفَّسْ بعمق، وثِقْ بالفريقِ الطبّيّ، واستبشِرْ بالشفاء.",
    duaaLabel: "دعاءُ الشفاء",
    duaaTitle: "أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ",
    duaaCaption: "دعاءٌ ثابتٌ في السُّنّة عند عيادةِ المريض — رواه البخاري",
    quranLabel: "آياتُ الشفاء والاطمئنان",
    quranTitle: "نورٌ يملأُ القلبَ ثقةً",
    hadithLabel: "نورٌ من السُّنّة",
    hadithTitle: "حكمةٌ تُنيرُ الدربَ",
    storiesLabel: "قصصٌ من السِّيرة",
    storiesTitle: "أنبياءٌ وعلماءٌ ابتُلوا فشُفيوا بأمرِ اللهِ",
    storiesFooter:
      "كلُّ شيءٍ بأمرِ اللهِ — يقولُ للشيءِ كنْ فيكونُ. وما أمرُ الدنيا إلا جناحُ بعوضةٍ عندَ اللهِ. التسليمُ هوَ العلاجُ الأعظمُ، والعلمُ والطبُّ أدواتٌ في يدِ اللهِ لا غيرُ.",
    affirmLabel: "تأكيداتٌ إيجابية",
    affirmTitle: "أفكارٌ قويةٌ تبني الثقةَ",
    wellnessLabel: "خطواتٌ مباركة",
    wellnessTitle: "استعدادٌ مليءٌ بالأمل",
    closingText: "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    closingRef: "سورة الشرح",
  },
  en: {
    heroBadge: "Your Care Companion",
    heroSub:
      "Every detail of your journey is prepared with care. Breathe deeply, trust your medical team, and embrace healing with hope.",
    duaaLabel: "Prayer for Healing",
    duaaTitle: "Remove the harm, Lord of mankind",
    duaaCaption:
      "A sunnah supplication when visiting the sick — narrated by Al-Bukhari",
    quranLabel: "Verses of Healing & Tranquility",
    quranTitle: "Light that fills the heart with trust",
    hadithLabel: "Light from the Sunnah",
    hadithTitle: "Wisdom that illuminates the path",
    storiesLabel: "Stories from the Seerah",
    storiesTitle: "Prophets & Scholars Afflicted, Then Healed",
    storiesFooter:
      "Everything is by Allah's command — He says 'Be,' and it is. The affairs of this world are but the wing of a mosquito in His sight. Surrender is the greatest medicine; science and medicine are but tools in the hand of Allah alone.",
    affirmLabel: "Positive Affirmations",
    affirmTitle: "Powerful thoughts that build confidence",
    wellnessLabel: "Blessed Steps",
    wellnessTitle: "Preparation filled with hope",
    closingText: "For indeed, with hardship [will be] ease",
    closingRef: "Surah Ash-Sharh",
  },
};

/* ================================================================
   ICONS
   ================================================================ */

function IconMoon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
    </svg>
  );
}

function IconDrop() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z" />
    </svg>
  );
}

function IconStar() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function IconPen() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

const WELLNESS_ICONS = [IconMoon, IconBook, IconDrop, IconStar, IconPen, IconShield];

/* ================================================================
   CANVAS CONSTELLATION NETWORK
   ================================================================ */

function ConstellationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const PARTICLE_COUNT = 80;
    const CONNECTION_DIST = 140;
    const MOUSE_RADIUS = 180;

    interface P {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
    }

    const particles: P[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      size: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.4 + 0.2,
    }));

    const handleMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const handleLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };
    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseleave", handleLeave);
    window.addEventListener("resize", handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MOUSE_RADIUS && mx > 0) {
          const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
          p.vx += (dx / dist) * force * 0.15;
          p.vy += (dy / dist) * force * 0.15;
        }
        p.vx *= 0.99;
        p.vy *= 0.99;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(94, 234, 212, ${p.alpha})`;
        ctx.fill();
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_DIST) {
            const alpha = (1 - dist / CONNECTION_DIST) * 0.12;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(94, 234, 212, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
        if (mx > 0) {
          const dx = particles[i].x - mx;
          const dy = particles[i].y - my;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MOUSE_RADIUS) {
            const alpha = (1 - dist / MOUSE_RADIUS) * 0.15;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(mx, my);
            ctx.strokeStyle = `rgba(167, 139, 250, ${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={styles.constellationCanvas}
      aria-hidden="true"
    />
  );
}

/* ================================================================
   CUSTOM MAGNETIC CURSOR
   ================================================================ */

function MagneticCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const vel = useRef({ x: 0, y: 0 });
  const raf = useRef(0);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
    };

    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (
        t.closest(`.${styles.spotlightCard}`) ||
        t.closest("button") ||
        t.closest("a")
      ) {
        setHovering(true);
      }
    };

    const onOut = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (
        t.closest(`.${styles.spotlightCard}`) ||
        t.closest("button") ||
        t.closest("a")
      ) {
        setHovering(false);
      }
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);

    const spring = 0.12;
    const friction = 0.82;

    const animate = () => {
      const ax = (target.current.x - pos.current.x) * spring;
      const ay = (target.current.y - pos.current.y) * spring;

      vel.current.x += ax;
      vel.current.y += ay;
      vel.current.x *= friction;
      vel.current.y *= friction;

      pos.current.x += vel.current.x;
      pos.current.y += vel.current.y;

      if (dotRef.current) {
        const size = hovering ? 48 : 8;
        dotRef.current.style.transform = `translate(${pos.current.x - size / 2}px, ${pos.current.y - size / 2}px)`;
      }
      if (ringRef.current) {
        const size = hovering ? 64 : 40;
        ringRef.current.style.transform = `translate(${pos.current.x - size / 2}px, ${pos.current.y - size / 2}px)`;
      }

      raf.current = requestAnimationFrame(animate);
    };

    raf.current = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
    };
  }, [hovering]);

  return (
    <>
      <div
        ref={dotRef}
        className={`${styles.cursorDot} ${hovering ? styles.hovering : ""}`}
      />
      <div
        ref={ringRef}
        className={`${styles.cursorRing} ${hovering ? styles.hovering : ""}`}
      />
    </>
  );
}

/* ================================================================
   ECG HEARTBEAT BORDER TRACER
   Realistic sinus rhythm ~72 BPM (period 0.84s)
   ================================================================ */

function ECGBorderTracer({
  color = "cyan",
}: {
  color?: "cyan" | "gold" | "violet";
}) {
  const gradientId = `ecgGradient-${color}`;
  const colorMap = {
    cyan: ["rgba(94,234,212,0)", "rgba(94,234,212,0.6)", "rgba(94,234,212,0)"],
    gold: ["rgba(251,191,36,0)", "rgba(251,191,36,0.6)", "rgba(251,191,36,0)"],
    violet: ["rgba(167,139,250,0)", "rgba(167,139,250,0.6)", "rgba(167,139,250,0)"],
  };
  const colors = colorMap[color];
  const tracerClass =
    color === "gold"
      ? styles.ecgTracerGold
      : color === "violet"
        ? styles.ecgTracerViolet
        : "";

  return (
    <svg
      className={`${styles.ecgTracer} ${tracerClass}`}
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colors[0]} />
          <stop offset="50%" stopColor={colors[1]} />
          <stop offset="100%" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      <rect
        className={styles.ecgTracerRect}
        x="1"
        y="1"
        width="calc(100% - 2px)"
        height="calc(100% - 2px)"
        rx="31"
        ry="31"
        stroke={`url(#${gradientId})`}
      />
      <rect
        className={styles.ecgTracerFill}
        x="1"
        y="1"
        width="calc(100% - 2px)"
        height="calc(100% - 2px)"
        rx="31"
        ry="31"
      />
    </svg>
  );
}

/* ================================================================
   SPOTLIGHT BORDER + 3D TILT CARD
   ================================================================ */

function SpotlightCard({
  children,
  className = "",
  innerClassName = "",
  holo = false,
  ecg = false,
  ecgColor = "cyan",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  holo?: boolean;
  ecg?: boolean;
  ecgColor?: "cyan" | "gold" | "violet";
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rx = ((y - cy) / cy) * -6;
    const ry = ((x - cx) / cx) * 6;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
    card.style.setProperty("--tilt-x", `${rx}deg`);
    card.style.setProperty("--tilt-y", `${ry}deg`);
  }, []);

  const handleMouseLeave = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--mouse-x", "-9999px");
    card.style.setProperty("--mouse-y", "-9999px");
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
  }, []);

  const ecgClass = ecg
    ? ecgColor === "gold"
      ? styles.ecgCardGold
      : ecgColor === "violet"
        ? styles.ecgCardViolet
        : styles.ecgCard
    : "";

  return (
    <div
      ref={cardRef}
      className={`${styles.spotlightCard} ${holo ? styles.holoCard : ""} ${ecgClass} ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {ecg && <ECGBorderTracer color={ecgColor} />}
      <div className={`${styles.spotlightCardInner} ${styles.tiltEnabled} ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

/* ================================================================
   CHARACTER STAGGER REVEAL
   ================================================================ */

function CharacterReveal({
  text,
  visible,
  className = "",
  baseDelay = 0,
  rtl = true,
}: {
  text: string;
  visible: boolean;
  className?: string;
  baseDelay?: number;
  rtl?: boolean;
}) {
  return (
    <span className={className} dir={rtl ? "rtl" : "ltr"}>
      {text.split("").map((char, i) => (
        <span
          key={i}
          className={styles.heroChar}
          style={{
            animationDelay: visible
              ? `${baseDelay + i * 0.04}s`
              : "0s",
            animationPlayState: visible ? "running" : "paused",
            display: char === " " ? "inline" : "inline-block",
            width: char === " " ? "0.3em" : undefined,
          }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

/* ================================================================
   SCROLL REVEAL HOOK
   ================================================================ */

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.unobserve(el);
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -24px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, visible };
}

/* ================================================================
   REVEAL WRAPPER
   ================================================================ */

function Reveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${visible ? styles.revealVisible : ""}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ================================================================
   SECTION HEADER
   ================================================================ */

function SectionHeader({ label, title }: { label: string; title: string }) {
  return (
    <div className={styles.sectionHeader}>
      <span className={styles.sectionLabel}>{label}</span>
      <h2 className={styles.sectionTitle} dir="rtl">
        {title}
      </h2>
    </div>
  );
}

/* ================================================================
   MAIN COMPONENT
   ================================================================ */

export default function MotivationPage({ data, lang }: Props) {
  const name = data?.patient_name || "";
  const t = LABELS[lang];

  const heroLine = name
    ? lang === "ar"
      ? `أنتَ في أيدٍ أمينة، يا ${name}`
      : `You are in safe hands, ${name}`
    : lang === "ar"
      ? "أنتَ في أيدٍ أمينة، خطوةٌ بسيطةٌ نحوَ العافية"
      : "You are in safe hands — a gentle step toward wellness";

  const { ref: heroRef, visible: heroVisible } = useReveal<HTMLDivElement>();
  const { ref: closingRef, visible: closingVisible } = useReveal<HTMLDivElement>();

  return (
    <div className={styles.motivationRoot}>
      {/* Custom Cursor */}
      <MagneticCursor />

      {/* Canvas Constellation */}
      <ConstellationCanvas />

      {/* Mesh Gradient Background */}
      <div className={styles.meshBg} aria-hidden="true" />

      {/* Film Grain */}
      <div className={styles.grainOverlay} aria-hidden="true" />

      {/* Content */}
      <div className={styles.contentWrapper}>
        {/* ── HERO ── */}
        <section className={styles.heroSection}>
          <Reveal>
            <SpotlightCard innerClassName={styles.heroCard} holo ecg ecgColor="cyan">
              <span className={styles.heroEyebrow}>{t.heroBadge}</span>
              <h1 ref={heroRef} className={styles.heroTitle} dir={lang === "ar" ? "rtl" : "ltr"}>
                <CharacterReveal
                  text={heroLine}
                  visible={heroVisible}
                  baseDelay={0.3}
                  rtl={lang === "ar"}
                />
              </h1>
              <p className={styles.heroSub} dir={lang === "ar" ? "rtl" : "ltr"}>
                {t.heroSub}
              </p>
            </SpotlightCard>
          </Reveal>
        </section>

        {/* ── DUAA ── */}
        <section className={styles.section}>
          <SectionHeader label={t.duaaLabel} title={t.duaaTitle} />
          <Reveal delay={80}>
            <SpotlightCard innerClassName={styles.duaaCard} holo ecg ecgColor="gold">
              <p className={styles.duaaText} dir="rtl">
                أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ، وَاشْفِ أَنْتَ الشَّافِي،
                لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا
              </p>
              <span className={styles.duaaCaption}>{t.duaaCaption}</span>
            </SpotlightCard>
          </Reveal>
        </section>

        {/* ── QURAN ── */}
        <section className={styles.section}>
          <SectionHeader label={t.quranLabel} title={t.quranTitle} />
          <div className={styles.quranGrid}>
            {QURAN.map((q, i) => {
              const isFeature = i === 0;
              return (
                <Reveal key={i} delay={i * 100}>
                  <SpotlightCard
                    className={isFeature ? styles.quranFeature : ""}
                    innerClassName={styles.quranCard}
                    holo={isFeature}
                    ecg={isFeature}
                    ecgColor="cyan"
                  >
                    <p className={styles.quranText} dir="rtl">
                      {q.ar}
                    </p>
                    <span className={styles.quranRef}>{q.ref}</span>
                    <p className={styles.quranMean} dir="rtl">
                      {q.meaningAr}
                    </p>
                    {lang === "en" && q.meaningEn ? (
                      <p
                        style={{
                          marginTop: 12,
                          fontSize: 12,
                          color: "var(--text-3)",
                          lineHeight: 1.6,
                          borderTop: "1px solid var(--edge)",
                          paddingTop: 12,
                        }}
                      >
                        {q.meaningEn}
                      </p>
                    ) : null}
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ── HADITH ── */}
        <section className={styles.section}>
          <SectionHeader label={t.hadithLabel} title={t.hadithTitle} />
          <div className={styles.hadithStack}>
            {HADITHS.map((h, i) => (
              <Reveal key={i} delay={i * 100}>
                <SpotlightCard innerClassName={styles.hadithCard} holo ecg={i === 0} ecgColor="violet">
                  <span className={styles.hadithSource}>{h.src}</span>
                  <p className={styles.hadithText} dir="rtl">
                    {h.ar}
                  </p>
                  <p className={styles.hadithMean} dir="rtl">
                    {h.meaningAr}
                  </p>
                  {lang === "en" && h.meaningEn ? (
                    <p
                      style={{
                        marginTop: 12,
                        fontSize: 12,
                        color: "var(--text-3)",
                        lineHeight: 1.6,
                      }}
                    >
                      {h.meaningEn}
                    </p>
                  ) : null}
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── STORIES ── */}
        <section className={styles.section}>
          <SectionHeader label={t.storiesLabel} title={t.storiesTitle} />
          <div className={styles.storiesStack}>
            {STORIES.map((s, i) => (
              <Reveal key={i} delay={i * 100}>
                <SpotlightCard
                  innerClassName={styles.storyCard}
                  holo={i === 0}
                  ecg
                  ecgColor={s.ecgColor}
                >
                  <div className={styles.storyHeader}>
                    <span className={styles.storyName}>{s.name}</span>
                    <span className={styles.storyRole}>{s.role}</span>
                  </div>
                  <p className={styles.storyText} dir="rtl">
                    {s.story}
                  </p>
                  <div className={styles.storyLesson}>
                    <span className={styles.storyLessonLabel}>العبرة</span>
                    <p className={styles.storyLessonText} dir="rtl">
                      {s.lesson}
                    </p>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
          <Reveal delay={200}>
            <div className={styles.storiesFooter} dir="rtl">
              {t.storiesFooter}
            </div>
          </Reveal>
        </section>

        {/* ── AFFIRMATIONS ── */}
        <section className={styles.section}>
          <SectionHeader label={t.affirmLabel} title={t.affirmTitle} />
          <div className={styles.affirmGrid}>
            {AFFIRMATIONS.map((a, i) => (
              <Reveal key={i} delay={i * 90}>
                <SpotlightCard innerClassName={styles.affirmCard} ecg ecgColor="cyan">
                  <span className={styles.affirmNumber}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className={styles.affirmText} dir="rtl">
                    {a}
                  </p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── WELLNESS ── */}
        <section className={styles.section}>
          <SectionHeader label={t.wellnessLabel} title={t.wellnessTitle} />
          <div className={styles.wellnessGrid}>
            {WELLNESS.map((w, i) => {
              const Icon = WELLNESS_ICONS[i] || IconShield;
              return (
                <Reveal key={i} delay={i * 90}>
                  <SpotlightCard innerClassName={styles.wellnessCard} ecg ecgColor="cyan">
                    <div className={styles.wellnessIcon}>
                      <Icon />
                    </div>
                    <h3 className={styles.wellnessTitle} dir="rtl">
                      {w.ar}
                    </h3>
                    <p className={styles.wellnessDesc} dir={lang === "ar" ? "rtl" : "ltr"}>
                      {lang === "ar" ? w.da : w.de}
                    </p>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ── CLOSING ── */}
        <section className={styles.closingSection}>
          <Reveal>
            <SpotlightCard innerClassName={styles.closingCard} holo ecg ecgColor="violet">
              <h2 ref={closingRef} className={styles.closingText} dir={lang === "ar" ? "rtl" : "ltr"}>
                <CharacterReveal
                  text={t.closingText}
                  visible={closingVisible}
                  baseDelay={0.2}
                  rtl={lang === "ar"}
                />
              </h2>
              <span className={styles.closingRef}>{t.closingRef}</span>
            </SpotlightCard>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
