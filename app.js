"use strict";
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
(function () {
    if (!window.React || !window.ReactDOM) {
        var rootEl = document.getElementById("root");
        if (rootEl)
            rootEl.innerHTML = '<p class="boot">Bright Minds could not load. Check your internet connection, then open the page again.</p>';
        return;
    }
    const { useState, useEffect, useMemo, useRef, useContext, createContext } = React;
    /* ---------- helpers ---------- */
    const EVERYONE = "Everyone";
    const GUEST = { id: "guest", name: "Guest", group: EVERYONE };
    const DEFAULT_CLASSES = 8; // two classes a week
    const LOCALE = { en: "en-US", fr: "fr-FR" };
    const DAYS = {
        en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        fr: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
    };
    const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
    const pad = (n) => String(n).padStart(2, "0");
    const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
    const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
    const NEW_GROUP = "__new_group__";
    const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    const shiftMonth = (key, delta) => { const [y, m] = key.split("-").map(Number); return monthKey(new Date(y, m - 1 + delta, 1)); };
    const monthLabel = (key, lang = "en") => { const [y, m] = key.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString(LOCALE[lang], { month: "long", year: "numeric" }); };
    const parseISO = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
    const fmtDate = (iso, lang = "en") => (iso ? parseISO(iso).toLocaleDateString(LOCALE[lang], { weekday: "short", month: "short", day: "numeric" }) : "");
    const fmtShort = (iso, lang = "en") => (iso ? parseISO(iso).toLocaleDateString(LOCALE[lang], { month: "short", day: "numeric" }) : "");
    const num = (n) => Math.round(Number(n) || 0).toLocaleString("fr-FR");
    const fcfa = (n) => `${num(n)} FCFA`;
    const addMin = (hhmm, mins) => { const [h, m] = (hhmm || "00:00").split(":").map(Number); const t = h * 60 + m + (Number(mins) || 0); return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; };
    /* a homework that is only games isn't for students ticked Adult */
    const givenTo = (l, r) => forGroup(lessonGroups(l), r.group) && !(l.onlyPlay && r.rewards);
    const forGroup = (g, mine) => (Array.isArray(g) ? !g.length || g.includes(EVERYONE) || g.includes(mine) : !g || g === EVERYONE || g === mine);
    /* A lesson is for one group (group) or several (groups); group always holds the first, for older copies of the app. */
    const lessonGroups = (l) => (Array.isArray(l.groups) && l.groups.length ? l.groups : [l.group || EVERYONE]);
    const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    } return a; };
    const arr = (x) => (Array.isArray(x) ? x : []);
    const classWord = (n) => (n === 1 ? "class" : "classes");
    const isLink = (s) => /^https:\/\/\S+$/i.test(String(s || "").trim());
    const monthRange = (key) => { const [y, m] = key.split("-").map(Number); const last = new Date(y, m, 0).getDate(); return [key + "-01", key + "-" + pad(last)]; };
    const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const NBSP_RE = new RegExp("[" + String.fromCharCode(0x202f) + String.fromCharCode(0xa0) + "]", "g");
    const plainNum = (n, dec = 0) => Number(n || 0).toLocaleString("fr-FR", { maximumFractionDigits: dec }).replace(NBSP_RE, " ");
    const COMBINING_RE = new RegExp("[" + String.fromCharCode(0x300) + "-" + String.fromCharCode(0x36f) + "]", "g");
    const fileSafe = (s) => String(s).normalize("NFD").replace(COMBINING_RE, "").replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    const ONLINE_RE = /online|en ligne|zoom|meet|teams/i;
    const placeName = (s) => (s ? s.place || (s.link ? "Online" : "") : "");
    const placeKey = (p) => String(p || "").trim().toLowerCase();
    const LEVELS = [
        { id: "starter", en: "Starter", fr: "Découverte" }, { id: "beginner", en: "Beginner", fr: "Débutant" },
        { id: "elementary", en: "Elementary", fr: "Élémentaire" }, { id: "intermediate", en: "Intermediate", fr: "Intermédiaire" },
        { id: "upper", en: "Upper-intermediate", fr: "Intermédiaire avancé" }, { id: "advanced", en: "Advanced", fr: "Avancé" },
    ];
    const levelName = (id, lang = "en") => { const l = LEVELS.find((x) => x.id === id); return l ? l[lang] : ""; };
    const LEVEL_PIC = { "Little kids": "🧸", Kids: "🎨", Teens: "🎒", Adults: "✈️", Conversation: "💬" };
    const AUDIENCES = ["Little kids", "Kids", "Teens", "Adults", "Conversation"];
    const PDF_LIB = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";
    const scriptLoads = {};
    function loadScript(src, globalName) {
        if (window[globalName])
            return Promise.resolve(window[globalName]);
        if (!scriptLoads[src]) {
            scriptLoads[src] = new Promise((resolve, reject) => {
                const el = document.createElement("script");
                el.src = src;
                el.async = true;
                el.onload = () => (window[globalName] ? resolve(window[globalName]) : reject(new Error("load failed")));
                el.onerror = () => { delete scriptLoads[src]; reject(new Error("load failed")); };
                document.head.appendChild(el);
            });
        }
        return scriptLoads[src];
    }
    function makeStore(kind) {
        const s = () => window[kind];
        return {
            get(k, d = null) { try {
                const v = s().getItem(k);
                return v == null ? d : JSON.parse(v);
            }
            catch (e) {
                return d;
            } },
            set(k, v) { try {
                s().setItem(k, JSON.stringify(v));
            }
            catch (e) { /* storage unavailable */ } },
            del(k) { try {
                s().removeItem(k);
            }
            catch (e) { /* storage unavailable */ } },
        };
    }
    const ls = makeStore("localStorage");
    const ss = makeStore("sessionStorage");
    const hasSynth = "speechSynthesis" in window;
    const canSpeak = hasSynth || "Audio" in window;
    let enVoice = null;
    function pickVoice() {
        try {
            const vs = (window.speechSynthesis.getVoices() || []).filter((v) => /^en[-_]/i.test(v.lang));
            enVoice = vs.find((v) => /^en[-_]US/i.test(v.lang) && /samantha|google us|aaron|nicky|ava/i.test(v.name))
                || vs.find((v) => /^en[-_]US/i.test(v.lang)) || vs.find((v) => /^en[-_]GB/i.test(v.lang)) || vs[0] || null;
        }
        catch (e) {
            enVoice = null;
        }
    }
    if (hasSynth) {
        pickVoice();
        try {
            window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
        }
        catch (e) { /* older browser */ }
    }
    let lastSaid = { text: "", at: 0 };
    /* Recorded words: voice/voice.json maps what is said to a file in voice/. The Vocab lists all have one, because the phone's
       own speech goes silent next to the games' sounds on iPhones. One player is reused: iPhones let it play again later,
       without a tap, once a tap has started it. */
    let voiceFiles = {};
    let voiceLoad = null;
    let player = null;
    function loadWordVoice() {
        if (!voiceLoad) {
            voiceLoad = fetch("voice/voice.json", { cache: "no-cache" }).then((r) => { if (!r.ok)
                throw new Error("http " + r.status); return r.json(); })
                .then((m) => { voiceFiles = m || {}; }).catch(() => { voiceLoad = null; });
        }
        return voiceLoad;
    }
    setTimeout(loadWordVoice, 800); // ready before the first tap, on any page
    const voiceKey = (text) => String(text).replace(/_{2,}/g, "…").replace(/→/g, ",");
    const voiceUrl = (text) => { const f = voiceFiles[voiceKey(text)]; return f ? `voice/${f}.mp3` : null; };
    /* fetch a list's words ahead of the game */
    function warmVoice(texts) {
        loadWordVoice().then(() => texts.map(voiceUrl).filter(Boolean).forEach((u) => fetch(u).catch(() => { })));
    }
    /* Saying the same thing again within a few seconds says it slowly. */
    function speak(text) {
        if (!canSpeak || !text)
            return;
        const clean = voiceKey(text);
        const now = Date.now();
        const again = lastSaid.text === clean && now - lastSaid.at < 5000;
        lastSaid = { text: clean, at: now };
        const url = voiceUrl(clean);
        if (hasSynth) {
            try {
                window.speechSynthesis.cancel();
            }
            catch (e) { /* nothing playing */ }
        }
        if (!url || !("Audio" in window)) {
            if (player)
                player.pause();
            synthSay(clean, again);
            return;
        }
        try {
            if (navigator.audioSession)
                navigator.audioSession.type = "playback"; // heard with the iPhone's ring switch on silent too
        }
        catch (e) { /* older iPhone */ }
        if (!player)
            player = new Audio();
        player.src = url;
        player.playbackRate = again ? 0.75 : 1;
        const started = player.play();
        /* AbortError: a newer word took over. Anything else: say it with the phone's voice. */
        if (started)
            started.catch((e) => { if (e && e.name !== "AbortError" && lastSaid.at === now)
                synthSay(clean, again); });
    }
    /* before the microphone opens: stop any voice, and give iPhones back a sound mode that can record */
    function hushForMic() {
        try {
            if (hasSynth)
                window.speechSynthesis.cancel();
            if (player)
                player.pause();
        }
        catch (e) { /* nothing playing */ }
        try {
            if (navigator.audioSession)
                navigator.audioSession.type = "auto";
        }
        catch (e) { /* older iPhone */ }
    }
    function synthSay(clean, again) {
        if (!hasSynth)
            return;
        try {
            const u = new SpeechSynthesisUtterance(clean);
            u.lang = enVoice ? enVoice.lang : "en-US";
            if (enVoice)
                u.voice = enVoice;
            u.rate = again ? 0.6 : 0.85;
            window.speechSynthesis.speak(u);
        }
        catch (e) { /* no voice */ }
    }
    /* ---------- words on the student side, in English and French ---------- */
    const STR = {
        en: {
            tagline: "English words, homework and class times in one place.",
            enterCode: "Enter your code", codeHint: "Type the code your teacher sent you, for example K7M4QP.", yourCode: "Your code", open: "Open",
            codeShort: "Your code has 6 letters and numbers.", codeWrong: "That code doesn't match. If your teacher sent you a new one, use the newest.", noCode: "Try the app for free",
            switchUser: "Switch", otherLang: "Français", otherLangName: "Lire en français",
            tabWords: "Vocab", tabHomework: "Homework", tabClasses: "Classes", tabPay: "Pay",
            darkMode: "Dark mode", lightMode: "Light mode", words: "Vocabulary", noLists: "Your teacher hasn't added any word lists yet.", nWords: (n) => `${n} ${n === 1 ? "word" : "words"}`,
            games: "Games", learnGame: "Learn", learnSub: "See it, hear it, say it", listenSub: "Tap the right picture", memorySub: "Find the pairs", spellGame: "Spell", spellSub: "Put the letters in order", popGame: "Balloons", popSub: "Pop the right one", matchGame: "Match", matchSub: "Go with went", quizSub: "What does it mean?",
            popHow: "Hear a word, then pop the balloon with its picture.", popHowRead: "Read the word, then pop the balloon with its picture.", spellHow: "Tap the letters to write the word.", spellPast: (v) => `${v}: write the past`, matchHow: "Tap a verb, then its past.", hintLetter: "Help me",
            starsHere: (n, m) => `${n} of ${m} stars`, winMsgs: ["Good try!", "Well done!", "Amazing!"], balloonN: (n) => `Balloon ${n}`,
            picLists: "Words with pictures", verbLists: "Verbs", prepLists: "Prepositions", conjLists: "Conjunctions", gapGame: "Fill the gap", gapSub: "Find the missing word", gapHow: "Tap the word that's missing.", noneShown: "Your teacher hasn't opened any word lists for you yet.", nTopics: (n) => `${n} ${n === 1 ? "topic" : "topics"}`, nLists: (n) => `${n} ${n === 1 ? "list" : "lists"}`, printList: "Print this list",
            lessonPages: (n) => `Lesson pages (${n})`, lessonHandout: "Print the lesson handout", printPages: (n) => (n === 1 ? "Print this page" : `Print these ${n} pages`),
            allLists: "All lists", flashcards: "Flashcards", quiz: "Quiz", emptyList: "This list has no words yet.",
            tapMeaning: "Tap to see the meaning", ariaFront: (w) => `${w}. Tap to see the meaning.`, ariaBack: (w) => `${w}. Tap to see the English word.`,
            xOfY: (a, b) => `${a} of ${b}`, hearSentence: "Hear the sentence", hearWord: "Hear the word", back: "Back", mix: "Mix", next: "Next",
            quizMin: "A quiz needs at least 4 words in the list.",
            whatMeans: "What does this mean?", howSay: "How do you say this in English?",
            correctAnswer: "Correct answer", yourAnswer: "Your answer", notQuite: "Not quite. The answer is ",
            nextQ: "Next question", seeScore: "See my score", ptsN: (n) => `${n} pts`, ptsBest: (n) => `Your best: ${n} pts`, ptsNew: "New record!", nextGame: (g) => `Next: ${g}`, inRow: (n) => `${n} in a row!`,
            raceGame: "Race", raceSub: "Beat the hare", raceHow: "Answer fast! With 3 in a row, you go twice as far.", raceLevel: (n) => `Level ${n}`, raceGo: "Go!", raceWon: "You beat the hare!", raceLost: "The hare won this time", raceNext: (n) => `Level ${n}`, raceFaster: "Now the hare gets faster.",
            rewTitle: "Your homework money", rewWon: (x) => `You won ${x}!`, rewOwed: (x) => `Left to pay: ${x}`, rewNext: "Comes off your next payment",
            rewCoins: (n) => `${n} homework rewards won`, rewHow: "Do your homework well: 3 stars wins you 500 or 1,000 FCFA off your classes.", rewAll: (x) => `You've won ${x} in all.`, rewLine: (x) => `${x} off your classes.`,
            homework: "Homework", noLessons: "No lessons yet. Notes and homework from your classes will show up here.",
            due: (d) => `, due ${d}`, hpTitle: "Games to play", hpPlay: "Play", hpRule: "Get 2 stars or more to finish a game.", hpDone: "All done! Your tortoise got 3 leaves 🍃", hpLeft: (n) => (n === 1 ? "1 more game to finish your homework" : `${n} more games to finish your homework`), hpAgain: "Get 2 stars to finish this game. Try again!", hpBack: "Back to my homework", hpName: (l) => `Games: ${l}`,
            markDone: "Mark as done", done: "Done", pastDue: "Past due",
            myClasses: "My classes", nextClass: "Next class", now: "Happening now", todayAt: (t) => `Today at ${t}`, tomorrowAt: (t) => `Tomorrow at ${t}`,
            dayAt: (d, t) => `${d} at ${t}`, placeNotSet: "Place not set", noClasses: "No classes on the schedule yet.", todayDay: (d) => `Today, ${d}`,
            timeRange: (a, b) => `${a} to ${b}`, joinClass: "Join class", join: "Join", online: "Online",
            classesLeft: (l, t, m) => `${l} of ${t} classes left in ${m}`, extraClasses: (x, m) => `${x} extra ${x === 1 ? "class" : "classes"} in ${m}`,
            packLeft: (l, n) => `${l} of ${n} classes left`, packDone: (n) => `Your ${n} classes are done`,
            pack_paid: (n) => `These ${n} classes: paid`, pack_partial: (n) => `These ${n} classes: partly paid`, pack_unpaid: (n) => `These ${n} classes: not paid yet`,
            next_paid: (n) => `The next ${n} classes: paid`, next_partial: (n) => `Your ${n} classes are done. The next ${n}: partly paid`, next_unpaid: (n) => `Your ${n} classes are done. The next ${n} are to pay`,
            forClasses: (n) => `for ${n} classes`, nClasses: (n) => `${n} classes`, perPack: "for 8 classes",
            updatedOn: (d) => `Updated ${d}`,
            payTitle: "Pay for classes", yourFee: "Your class fee",
            noPayDetails: "Your teacher hasn't added payment details yet. Ask them how to pay.", sendTo: "Send your payment to",
            name: (n) => `Name: ${n}`, payWith: (k) => `Pay with ${k}`, copy: "Copy", copied: "Copied", holdCopy: "Press and hold to copy",
            afterPay: "After you pay, tell your teacher", yourName: "Your name", amount: "Amount (FCFA)", paidWith: "Paid with", cash: "Cash",
            payMsg: (n, a, m, w) => `Hello, this is ${n} from Bright Minds. I paid ${a} for ${m} by ${w}.`, aStudent: "a student", myFee: "my class fee",
            sendWa: "Send on WhatsApp", copyMsg: "Copy the message",
            waFallback: (n) => `If WhatsApp doesn't open, copy the message and send it to ${n} with a screenshot of your payment.`,
            screenshot: "After you pay, send your teacher a screenshot of the payment.",
            paid: (m) => `${cap(m)}: paid`, partial: (m) => `${cap(m)}: partly paid`, unpaid: (m) => `${cap(m)}: not paid yet`,
            announcement: "Announcement",
            codeOffline: "Your code couldn't be checked. Check your internet connection and try again.", teacherSignIn: "Teacher sign-in",
            installTitle: "Put Bright Minds on your Home Screen", installLead: "Then it opens in one tap, like an app. Nothing to download, no App Store.",
            installShow: "Show me how", installNotNow: "Not now", installNow: "Install Bright Minds", installOr: "Or follow the steps below.",
            installWhich: "Which phone do you have?", installIphone: "iPhone or iPad", installAndroid: "Android",
            iosSteps: (host) => [`Open **${host}** in **Safari**.`, "Tap the menu button beside the address at the bottom of the screen (**≡** or **⋯**), then tap **Share**. On an older iPhone, tap the Share button straight away: the square with an arrow pointing up.", "Tap **View More** (the **˅** arrow), then **Add to Home Screen**. On an older iPhone, scroll down the list to find it.", "If you see **Open as Web App**, leave it switched on. Then tap **Add**."],
            androidSteps: (host) => [`Open **${host}** in **Chrome**.`, "Tap **⋮** in the top right corner.", "Tap **Add to Home screen** or **Install app**.", "Tap **Install** (or **Add**)."],
            installAfter: "The Bright Minds icon is now on your Home Screen, next to your other apps. Open it from there. The first time, type your code once more.",
            installDone: "You're already using Bright Minds from your Home Screen.", installShare: "Send these steps to someone",
            installCopy: "Copy the link", installWa: "Send on WhatsApp", installWaText: (link) => `To put Bright Minds on your phone like an app, follow these steps: ${link}`,
            offline: "Bright Minds can't be reached right now. Check your internet connection, then open the page again.", opening: "Opening Bright Minds...",
            seeClasses: "New student? See classes and prices", haveCode: "I have a code",
            joinTagline: "English classes for children and adults, in person and online.", classesPrices: "Classes and prices",
            perMonth: "a month", perClass: "a class", perHour: "an hour", openGroups: "Groups open now",
            spotsLeft: (n) => `${n} ${n === 1 ? "spot" : "spots"} left`, full: "Full",
            bookTrial: "Book a free trial class", trialMsg: "Hello! I would like to book a free trial class with Bright Minds.",
            trialHint: "The teacher contacts you to choose the time.",
            yourLevel: (l) => `Your level: ${l}`, changesTitle: "Changes to classes", makeupLabel: "Make-up class",
            cancelledOn: (d, t) => `${d} at ${t}: cancelled`, makeupOn: (d, t) => `Make-up class on ${d} at ${t}`,
            trialBadge: "Free trial", trialBanner: "You're trying Bright Minds for free. Students get their own lessons, homework and progress.",
            tabDiscover: "Discover", tabSignup: "Sign up", trialTagline: "English classes that keep going at home.",
            discKicker: "English classes in Grand-Bassam", tortNames: ["Egg", "Baby", "Curious", "Scholar", "Queen"], tortNext: (n) => `${n} more ${n === 1 ? "leaf" : "leaves"} to grow`, tortTop: "Fully grown. Amazing!", tortToday: "Play a game to feed your tortoise", tortKeep: "Play today to keep your flame",
            tortPrize: "🎁 Become Queen this month and win 1 free class!", tortPrizeSoon: "🎁 From January, Queen wins 1 free class!", tortWon: (m) => `🎁 You won a free class in ${m}! Your teacher will plan it with you.`, tortMonthly: "A new tortoise starts on the 1st of each month. 2 new games count each day.", tortStreak: (n) => `${n} days in a row`, tortLeaves: (n) => `${n} leaves`, tortGrew: "Your tortoise grew!", tortNow: (n) => `It is now: ${n}. Well done!`, tortGo: "Continue",
            tortHow: { sent: "Finish your homework", stars: "Get 3 stars from the teacher", vocab: "Get 3 stars in a new game", day: "Practice every day" },
            notifTitle: "Get a notification for new homework", notifText: "Your phone tells you when the teacher adds homework or replies to you.", notifGo: "Turn on", notifWait: "Turning on...", notifOn: "Homework notifications are on.", notifStop: "Turn off",
            notifNo: "Your phone is blocking notifications for Bright Minds. Allow them in your phone's settings, then come back.", notifFail: "That didn't work. Check your connection and try again.",
            notifNew: (n) => `New homework for ${n}`, notifReply: (n) => `Your teacher replied to ${n}`, notifDue: (d) => `for ${d}`, schoolHome: "at school / at home", discTest: "Test your level", discWa: "Message the teacher",
            hl1: "American teacher, fluent in French", hl2: "Children from age 3, and adults", hl3: "Small groups or one to one", hl4: "The app is included",
            discTeacherH: "Your teacher",
            discTeacher: "Your teacher is American and speaks fluent French. Classes are in English, with explanations in French when needed, so everyone feels at ease from day one. Children from age 3, and adults of every level.",
            discClassesH: "The classes",
            audLittle: "Little ones (3 to 5)", audLittleTxt: "Songs, colors, animals and games.",
            audKids: "Children", audKidsTxt: "Speaking, new words and reading.",
            audAdults: "Adults", audAdultsTxt: "English for daily life, work and travel.",
            priceAsk: "Ask for the price",
            discHowH: "How it works",
            discHow1: "A free trial class, to meet and see the level.",
            discHow2: "Classes in small groups or one to one: conversation, games and songs.",
            discHow3: "After each class, the lesson, the words and the homework are in the app.",
            discHow4: "Parents follow the progress: homework, the teacher's replies and what the child can now do.",
            discProgH: "What students learn",
            discAppH: "The app, included", discTry: "Try it",
            appWords: "Words with pictures and sound", appGames: "Games: listen and tap, memory", appHw: "Homework, even by voice note",
            discReviewsH: "What families say", discFaqH: "Your questions", discMoreH: "Want to know more?",
            faq1q: "From what age?", faq1a: "From age 3 for the little ones, and adults of any age and level.",
            faq2q: "My child doesn't speak any English.", faq2a: "No problem: we start with the basics, with games, songs and pictures. The teacher explains in French when needed.",
            faq3q: "How many students in a class?", faq3a: "Small groups, so everyone speaks in every class. One-to-one classes are possible too.",
            faq4q: "Where are the classes?", faq4a: "In Grand-Bassam, at home or at school, and online too. Write to me for the details.",
            faq5q: "What if my child misses a class?", faq5a: "The lesson and the homework stay in the app, so they can catch up.",
            faq6q: "How do I pay?", faq6a: (m) => (m ? `By ${m}.` : "You get the payment details when you sign up."),
            faq7q: "Does the app cost extra?", faq7a: "No, it's included with the classes. What you see here is the free trial.",
            faq8q: "How do I follow the progress?", faq8a: "In the app: the homework, the teacher's replies and the \"What I can do\" page, updated after classes.",
            signupH: "Sign up", signupIntro: "Fill in these few lines. The teacher contacts you to book your free trial class.", suPhone: "Phone number (WhatsApp)", suNeedPhone: "Write your full phone number, so the teacher can reach you.", suPrivate: "Only the teacher sees this.", suWhere: "Where?", plSchool: "At the school", plHome: "At home", plOnline: "Online", tFrom: "From 3:30 pm", tWeekend: "Saturday and Sunday: mornings only, before 1 pm.", tBefore1: "before 1 pm", suGo: "Send", suGoing: "Sending...", sayListen: "Listen to your teacher", sayWait: "Opening...", suThanksH: "Thank you!", suThanks: (p) => `Your request is with the teacher, who will contact you soon on ${p}.`, suLastH: "One last tap", suLast: "Send this message to the teacher on WhatsApp to finish.", suAgain: "Sign up someone else", askMsg: "Your message", askName: "Your name", askThanks: (p) => `The teacher has your message and will reply on ${p}.`,
            suFor: "Who is it for?", suChild: "My child", suMe: "Me", suName: "First name", suAge: "Age", suLevel: "Level",
            lvl_starter: "Beginner", lvl_elem: "Elementary", lvl_inter: "Intermediate", lvl_unknown: "I don't know",
            suDays: "Best days", suTime: "Best time, Monday to Friday", tMorning: "Morning", tAfternoon: "Afternoon", tEvening: "Evening",
            suMsg: "Why do you want to learn English? (optional)", suMissing: (l) => `Please fill in: ${l}.`, suSend: "Send on WhatsApp",
            suNoContact: "Copy this message and send it to the teacher on WhatsApp.", suPreview: "Your message",
            waHello: "Hello! I found Bright Minds and I'd like a free trial class.", waStudent: "Student", waYears: (n) => `${n} years old`,
            waLevel: "Level", waFromTest: "(app test)", waWhen: "Best times", waChild: "my child", waMe: "me",
            testCardH: "Not sure of the level?", testCardTxt: "Take the 2-minute test in the app.", testStart: "Take the test", testAgain: "Take it again",
            testSaved: (l) => `Test result: ${l}`,
            testFor: "Who is the test for?", testQ: (n, all) => `Question ${n} of ${all}`, testTap: "Listen, then tap the right picture.", testChoose: "Choose the right answer.",
            testListen: "Listen again", testResultH: "Your result", testScore: (s, all) => `${s} right out of ${all}`,
            lvlTxt_starter: "A great place to start: we begin from the basics, with lots of games and speaking.",
            lvlTxt_elem: "The basics are there: we build sentences and confidence.",
            lvlTxt_inter: "A good level: we work on conversation, reading and grammar.",
            testUse: "Book a trial class at this level",
            testAnon: "Anonymous: only the result is counted, with no name or number.",
            trialBack: "Back to the app", trialPrices: "Classes and prices", trialWrite: "Message the teacher",
            trialWaMsg: "Hello! I tried the Bright Minds app and I'd like to know more about the English classes.",
            sampleTag: "Sample",
            trialReplyLabel: "Example of a reply from the teacher", trialReplyNote: "Very good! Say “red” with a strong r. See you on Saturday!",
            trialTryRecord: "Try recording your answer", trialVoiceHint: "Here you only hear yourself. Students send it to their teacher, who listens and replies with stars and advice.",
            trialClassesTitle: "Your classes", trialClasses: "Once you're enrolled, your class times, changes and classes left show here. Have a look at the classes and prices to choose a group.",
            trialLessonTitle: "Hello and colors",
            trialLessonNotes: "New words: red, blue, yellow, green\nKey sentences: \"What's your name?\" \"My name is Awa.\" \"It's red.\"",
            trialLessonHw: "Look around you and say the color of 3 things in English. Then record your answer.",
            tabProgress: "Progress", cardsShort: "Cards", listenGame: "Listen", memoryGame: "Memory",
            sayIt: "Say it", sayItAria: (w) => `Say "${w}"`, hearIt: (w) => `Hear "${w}"`, listening: "Listening... tap to stop", speakNow: "Say it now.",
            saidRight: (h) => `Great! I heard "${h}".`, saidWrong: (h) => (h ? `I heard "${h}". Listen and try again.` : "Listen and try again."),
            micBlocked: "The microphone is blocked. Allow it for this site in your phone's settings, then try again.", micNo: "The microphone doesn't work here on this phone.",
            micNothing: "I didn't hear anything. Try again a little louder.", recordMe: "Record myself", recordAgain: "Record again", playMine: "Play mine",
            hearModel: "Hear it", compareHint: "Listen to both and compare.",
            practiceTitle: (n) => `Practice saying these (${n})`, practiceHint: "Tap the speaker to listen, then the microphone to say it. Tap the speaker twice to hear it slowly.",
            practiceHintNoMic: "Tap the speaker to listen, then say it out loud. Tap twice to hear it slowly.",
            hearAgain: "Hear it again", tapPicture: "Tap the right picture",
            starsN: (n) => `${n} ${n === 1 ? "star" : "stars"}`, playAgain: "Play again",
            pictureN: (k) => `Picture ${k}`, cardN: (k) => `Card ${k}`,
            allPairs: (n) => `You found all the pairs in ${n} tries!`, memoryHow: "Find each picture and its word. Tap two cards.",
            writeAnswer: "Write my answer", writeAnother: "Write another answer", writeHint: "Type your answer in English. You can also tap the microphone and say it: your words are written for you.",
            writeLabel: "Your answer", sayToWrite: "Say it", writtenSent: (d) => `Written answer sent to your teacher, ${d}`,
            writtenFail: "It didn't send. Check your internet and try again. Your answer is kept on this phone.",
            writtenNotReady: "Written answers aren't switched on yet. Let your teacher know, then try again later. Your answer is kept on this phone.",
            trialWrittenSent: "In the real app, your answer goes to your teacher, who replies here with stars and advice.",
            recordAnswer: "Record my answer", recordAnother: "Record another answer", recordHint: "Say your homework out loud. You can listen before you send it. Up to 2 minutes.",
            startRec: "Start recording", stopRec: "Stop", sendTeacher: "Send to my teacher", sending: "Sending...", cancel: "Cancel",
            voiceSent: (d) => `Sent to your teacher, ${d}`, voiceFail: "It didn't send. Check your internet and try again.",
            voiceTooLong: "That recording is too long. Try one under 2 minutes.",
            voiceNotReady: "Voice notes aren't switched on yet. Let your teacher know, then try again later. Your recording is still here.",
            voiceSlow: "It's taking a long time. Check your internet, then tap Send again.", teacherReplied: "Your teacher's reply",
            progressTitle: "What I can do", skillsCount: (n) => (n === 1 ? "thing I can do in English" : "things I can do in English"),
            starsFromTeacher: (n) => `${n} ${n === 1 ? "star" : "stars"} from my teacher`, loadingProgress: "Opening your progress...",
            noSkillsYet: "After your classes, your teacher ticks off what you can do. It will show up here.", comingNext: "Coming next", canDoSince: (d) => `Since ${d}`,
        },
        fr: {
            tagline: "Vocabulaire, devoirs et horaires de cours d'anglais, au même endroit.",
            enterCode: "Entrez votre code", codeHint: "Tapez le code envoyé par votre professeur, par exemple K7M4QP.", yourCode: "Votre code", open: "Ouvrir",
            codeShort: "Le code a 6 lettres et chiffres.", codeWrong: "Ce code ne correspond pas. Si votre professeur vous en a envoyé un nouveau, prenez le plus récent.", noCode: "Essayer l'application gratuitement",
            switchUser: "Changer", otherLang: "English", otherLangName: "Read in English",
            tabWords: "Vocab", tabHomework: "Devoirs", tabClasses: "Cours", tabPay: "Payer",
            darkMode: "Mode sombre", lightMode: "Mode clair", words: "Vocabulaire", noLists: "Votre professeur n'a pas encore ajouté de liste de mots.", nWords: (n) => `${n} mot${n > 1 ? "s" : ""}`,
            games: "Jeux", learnGame: "Apprendre", learnSub: "Regarde, écoute, répète", listenSub: "Touche la bonne image", memorySub: "Trouve les paires", spellGame: "Épeler", spellSub: "Mets les lettres en ordre", popGame: "Ballons", popSub: "Éclate le bon ballon", matchGame: "Relier", matchSub: "Go avec went", quizSub: "Ça veut dire quoi ?",
            popHow: "Écoute le mot, puis éclate le ballon avec la bonne image.", popHowRead: "Lis le mot, puis éclate le ballon avec la bonne image.", spellHow: "Touche les lettres pour écrire le mot.", spellPast: (v) => `${v} : écris le passé`, matchHow: "Touche un verbe, puis son passé.", hintLetter: "Aide-moi",
            starsHere: (n, m) => `${n} étoile${n > 1 ? "s" : ""} sur ${m}`, winMsgs: ["Bien essayé !", "Bravo !", "Incroyable !"], balloonN: (n) => `Ballon ${n}`,
            picLists: "Mots en images", verbLists: "Verbes", prepLists: "Prépositions", conjLists: "Conjonctions", gapGame: "Phrase à trous", gapSub: "Trouve le mot qui manque", gapHow: "Touche le mot qui manque.", noneShown: "Votre professeur ne vous a pas encore ouvert de liste de mots.", nTopics: (n) => `${n} thème${n > 1 ? "s" : ""}`, nLists: (n) => `${n} liste${n > 1 ? "s" : ""}`, printList: "Imprimer cette liste",
            lessonPages: (n) => `Pages de la leçon (${n})`, lessonHandout: "Imprimer la fiche de la leçon", printPages: (n) => (n === 1 ? "Imprimer cette page" : `Imprimer ces ${n} pages`),
            allLists: "Toutes les listes", flashcards: "Cartes", quiz: "Quiz", emptyList: "Cette liste n'a pas encore de mots.",
            tapMeaning: "Touchez pour voir la traduction", ariaFront: (w) => `${w}. Touchez pour voir la traduction.`, ariaBack: (w) => `${w}. Touchez pour voir le mot anglais.`,
            xOfY: (a, b) => `${a} sur ${b}`, hearSentence: "Écouter la phrase", hearWord: "Écouter le mot", back: "Retour", mix: "Mélanger", next: "Suivant",
            quizMin: "Il faut au moins 4 mots dans la liste pour faire un quiz.",
            whatMeans: "Que veut dire ceci ?", howSay: "Comment dit-on ceci en anglais ?",
            correctAnswer: "Bonne réponse", yourAnswer: "Votre réponse", notQuite: "Pas tout à fait. La réponse est ",
            nextQ: "Question suivante", seeScore: "Voir mon score", ptsN: (n) => `${n} pts`, ptsBest: (n) => `Ton record : ${n} pts`, ptsNew: "Nouveau record !", nextGame: (g) => `Suite : ${g}`, inRow: (n) => `${n} de suite !`,
            raceGame: "Course", raceSub: "Bats le lièvre", raceHow: "Réponds vite ! Après 3 bonnes réponses de suite, tu avances deux fois plus.", raceLevel: (n) => `Niveau ${n}`, raceGo: "Partez !", raceWon: "Tu as battu le lièvre !", raceLost: "Le lièvre a gagné cette fois", raceNext: (n) => `Niveau ${n}`, raceFaster: "Maintenant, le lièvre va plus vite.",
            rewTitle: "Vos devoirs vous rapportent", rewWon: (x) => `Vous gagnez ${x} !`, rewOwed: (x) => `Reste à payer : ${x}`, rewNext: "En moins sur votre prochain paiement",
            rewCoins: (n) => `${n} récompenses gagnées`, rewHow: "Faites bien vos devoirs : 3 étoiles, c'est 500 ou 1 000 FCFA en moins sur vos cours.", rewAll: (x) => `Vous avez gagné ${x} en tout.`, rewLine: (x) => `${x} en moins sur vos cours.`,
            homework: "Devoirs", noLessons: "Pas encore de leçon. Les notes et les devoirs de vos cours apparaîtront ici.",
            due: (d) => `, pour le ${d}`, hpTitle: "Jeux à faire", hpPlay: "Jouer", hpRule: "Il faut au moins 2 étoiles pour finir un jeu.", hpDone: "Bravo, tout est fait ! Ta tortue a gagné 3 feuilles 🍃", hpLeft: (n) => (n === 1 ? "Encore 1 jeu pour finir tes devoirs" : `Encore ${n} jeux pour finir tes devoirs`), hpAgain: "Il faut 2 étoiles pour finir ce jeu. Réessaie !", hpBack: "Retour à mes devoirs", hpName: (l) => `Jeux : ${l}`,
            markDone: "Marquer comme fait", done: "Fait", pastDue: "En retard",
            myClasses: "Mes cours", nextClass: "Prochain cours", now: "En ce moment", todayAt: (t) => `Aujourd'hui à ${t}`, tomorrowAt: (t) => `Demain à ${t}`,
            dayAt: (d, t) => `${cap(d)} à ${t}`, placeNotSet: "Lieu non précisé", noClasses: "Aucun cours n'est encore prévu.", todayDay: (d) => `Aujourd'hui, ${d}`,
            timeRange: (a, b) => `${a} à ${b}`, joinClass: "Rejoindre le cours", join: "Rejoindre", online: "En ligne",
            classesLeft: (l, t, m) => `Il reste ${l} cours sur ${t} en ${m}`, extraClasses: (x, m) => `${x} cours en plus en ${m}`,
            packLeft: (l, n) => `Il reste ${l} cours sur ${n}`, packDone: (n) => `Vos ${n} cours sont terminés`,
            pack_paid: (n) => `Ces ${n} cours : payés`, pack_partial: (n) => `Ces ${n} cours : payés en partie`, pack_unpaid: (n) => `Ces ${n} cours : pas encore payés`,
            next_paid: (n) => `Les ${n} cours suivants : payés`, next_partial: (n) => `Vos ${n} cours sont terminés. Les ${n} suivants : payés en partie`, next_unpaid: (n) => `Vos ${n} cours sont terminés. Les ${n} suivants sont à payer`,
            forClasses: (n) => `pour ${n} cours`, nClasses: (n) => `${n} cours`, perPack: "les 8 cours",
            updatedOn: (d) => `Mis à jour le ${d}`,
            payTitle: "Payer les cours", yourFee: "Vos frais de cours",
            noPayDetails: "Votre professeur n'a pas encore ajouté ses informations de paiement. Demandez-lui comment payer.", sendTo: "Envoyez votre paiement à",
            name: (n) => `Nom : ${n}`, payWith: (k) => `Payer avec ${k}`, copy: "Copier", copied: "Copié", holdCopy: "Appuyez longuement pour copier",
            afterPay: "Après le paiement, prévenez votre professeur", yourName: "Votre nom", amount: "Montant (FCFA)", paidWith: "Payé avec", cash: "Espèces",
            payMsg: (n, a, m, w) => `Bonjour, c'est ${n} de Bright Minds. J'ai payé ${a} pour ${m} par ${w}.`, aStudent: "un élève", myFee: "mes frais de cours",
            sendWa: "Envoyer sur WhatsApp", copyMsg: "Copier le message",
            waFallback: (n) => `Si WhatsApp ne s'ouvre pas, copiez le message et envoyez-le au ${n} avec une capture d'écran du paiement.`,
            screenshot: "Après le paiement, envoyez une capture d'écran du paiement à votre professeur.",
            paid: (m) => `${cap(m)} : payé`, partial: (m) => `${cap(m)} : payé en partie`, unpaid: (m) => `${cap(m)} : pas encore payé`,
            announcement: "Annonce",
            codeOffline: "Le code n'a pas pu être vérifié. Vérifiez votre connexion internet et réessayez.", teacherSignIn: "Connexion professeur",
            installTitle: "Mettez Bright Minds sur votre écran d'accueil", installLead: "Elle s'ouvrira d'un seul geste, comme une application. Rien à télécharger, pas besoin de l'App Store.",
            installShow: "Montrez-moi comment", installNotNow: "Plus tard", installNow: "Installer Bright Minds", installOr: "Ou suivez les étapes ci-dessous.",
            installWhich: "Quel téléphone avez-vous ?", installIphone: "iPhone ou iPad", installAndroid: "Android",
            iosSteps: (host) => [`Ouvrez **${host}** dans **Safari**.`, "Touchez le bouton menu à côté de l'adresse, en bas de l'écran (**≡** ou **⋯**), puis **Partager**. Sur un iPhone plus ancien, touchez directement le bouton Partager : le carré avec une flèche vers le haut.", "Touchez la flèche **˅** pour afficher plus d'options, puis **Sur l'écran d'accueil**. Sur un iPhone plus ancien, faites défiler la liste pour le trouver.", "Si vous voyez l'option **app web**, laissez-la activée. Puis touchez **Ajouter**."],
            androidSteps: (host) => [`Ouvrez **${host}** dans **Chrome**.`, "Touchez **⋮** en haut à droite.", "Touchez **Ajouter à l'écran d'accueil** ou **Installer l'application**.", "Touchez **Installer** (ou **Ajouter**)."],
            installAfter: "L'icône Bright Minds est maintenant sur votre écran d'accueil, à côté de vos autres applications. Ouvrez-la depuis là. La première fois, tapez encore une fois votre code.",
            installDone: "Vous utilisez déjà Bright Minds depuis votre écran d'accueil.", installShare: "Envoyer ces étapes à quelqu'un",
            installCopy: "Copier le lien", installWa: "Envoyer sur WhatsApp", installWaText: (link) => `Pour mettre Bright Minds sur votre téléphone comme une application, suivez ces étapes : ${link}`,
            offline: "Bright Minds est inaccessible pour le moment. Vérifiez votre connexion internet, puis rouvrez la page.", opening: "Ouverture de Bright Minds...",
            seeClasses: "Nouvel élève ? Voir les cours et les prix", haveCode: "J'ai un code",
            joinTagline: "Cours d'anglais pour enfants et adultes, en présentiel et en ligne.", classesPrices: "Cours et prix",
            perMonth: "par mois", perClass: "par cours", perHour: "de l'heure", openGroups: "Groupes ouverts",
            spotsLeft: (n) => `${n} place${n > 1 ? "s" : ""} libre${n > 1 ? "s" : ""}`, full: "Complet",
            bookTrial: "Réserver un cours d'essai gratuit", trialMsg: "Bonjour ! Je voudrais réserver un cours d'essai gratuit avec Bright Minds.",
            trialHint: "Le professeur vous contacte pour choisir l'heure.",
            yourLevel: (l) => `Votre niveau : ${l}`, changesTitle: "Changements", makeupLabel: "Rattrapage",
            cancelledOn: (d, t) => `${cap(d)} à ${t} : annulé`, makeupOn: (d, t) => `Cours de rattrapage le ${d} à ${t}`,
            trialBadge: "Essai gratuit", trialBanner: "Vous essayez Bright Minds gratuitement. Les élèves ont leurs propres leçons, devoirs et progrès.",
            tabDiscover: "Découvrir", tabSignup: "S'inscrire", trialTagline: "Des cours d'anglais qui continuent à la maison.",
            discKicker: "Cours d'anglais à Grand-Bassam", tortNames: ["Œuf", "Bébé", "Curieuse", "Savante", "Reine"], tortNext: (n) => `Encore ${n} ${n === 1 ? "feuille" : "feuilles"} pour grandir`, tortTop: "Elle a fini de grandir. Bravo !", tortToday: "Jouez pour nourrir votre tortue", tortKeep: "Jouez aujourd'hui pour garder la flamme",
            tortPrize: "🎁 Devenez Reine ce mois-ci et gagnez 1 cours gratuit !", tortPrizeSoon: "🎁 Dès janvier, la Reine gagne 1 cours gratuit !", tortWon: (m) => `🎁 Vous avez gagné un cours gratuit en ${m} ! Votre professeur le planifie avec vous.`, tortMonthly: "Une nouvelle tortue commence le 1er de chaque mois. 2 nouveaux jeux comptent chaque jour.", tortStreak: (n) => `${n} jours de suite`, tortLeaves: (n) => `${n} feuilles`, tortGrew: "Votre tortue a grandi !", tortNow: (n) => `Nouvelle étape : ${n}. Bravo !`, tortGo: "Continuer",
            tortHow: { sent: "Finir un devoir", stars: "Recevoir 3 étoiles du professeur", vocab: "Avoir 3 étoiles à un nouveau jeu", day: "S'entraîner chaque jour" },
            notifTitle: "Recevoir une notification pour les devoirs", notifText: "Votre téléphone vous prévient quand le professeur ajoute un devoir ou vous répond.", notifGo: "Activer", notifWait: "Activation...", notifOn: "Notifications des devoirs activées.", notifStop: "Désactiver",
            notifNo: "Votre téléphone bloque les notifications de Bright Minds. Autorisez-les dans les réglages du téléphone, puis revenez.", notifFail: "Ça n'a pas marché. Vérifiez votre connexion et réessayez.",
            notifNew: (n) => `Nouveau devoir pour ${n}`, notifReply: (n) => `Votre professeur a répondu à ${n}`, notifDue: (d) => `pour le ${d}`, schoolHome: "à l'école / à domicile", discTest: "Tester votre niveau", discWa: "Écrire au professeur",
            hl1: "Professeur américain, bilingue français", hl2: "Enfants dès 3 ans, et adultes", hl3: "Petits groupes ou cours particuliers", hl4: "L'appli est incluse",
            discTeacherH: "Votre professeur",
            discTeacher: "Votre professeur est américain et parle couramment français. Les cours se font en anglais, avec des explications en français quand il le faut : chacun est à l'aise dès le premier jour. Enfants dès 3 ans, et adultes de tous niveaux.",
            discClassesH: "Les cours",
            audLittle: "Les petits (3 à 5 ans)", audLittleTxt: "Chansons, couleurs, animaux et jeux.",
            audKids: "Les enfants", audKidsTxt: "Parler, apprendre des mots et lire.",
            audAdults: "Les adultes", audAdultsTxt: "L'anglais du quotidien, du travail et des voyages.",
            priceAsk: "Prix sur demande",
            discHowH: "Comment ça marche",
            discHow1: "Un cours d'essai gratuit, pour se rencontrer et voir le niveau.",
            discHow2: "Des cours en petits groupes ou en particulier : conversation, jeux et chansons.",
            discHow3: "Après chaque cours, la leçon, les mots et les devoirs sont dans l'appli.",
            discHow4: "Les parents suivent les progrès : les devoirs, les réponses du professeur et ce que l'enfant sait faire.",
            discProgH: "Ce qu'on apprend",
            discAppH: "L'appli, incluse", discTry: "Essayer",
            appWords: "Des mots en images et en sons", appGames: "Des jeux : écoute et touche, mémoire", appHw: "Les devoirs, même par message vocal",
            discReviewsH: "L'avis des familles", discFaqH: "Vos questions", discMoreH: "En savoir plus",
            faq1q: "À partir de quel âge ?", faq1a: "Dès 3 ans pour les petits, et pour les adultes de tout âge et tout niveau.",
            faq2q: "Mon enfant ne parle pas du tout anglais.", faq2a: "Aucun problème : on commence par les bases, avec des jeux, des chansons et des images. Le professeur explique en français quand il le faut.",
            faq3q: "Combien d'élèves par cours ?", faq3a: "De petits groupes, pour que chacun parle à chaque cours. Les cours particuliers sont aussi possibles.",
            faq4q: "Où ont lieu les cours ?", faq4a: "À Grand-Bassam, à domicile ou à l'école, et aussi en ligne. Écrivez-moi pour les détails.",
            faq5q: "Et si mon enfant manque un cours ?", faq5a: "La leçon et les devoirs restent dans l'appli, pour rattraper sans prendre de retard.",
            faq6q: "Comment payer ?", faq6a: (m) => (m ? `Par ${m}.` : "Les moyens de paiement vous sont donnés à l'inscription."),
            faq7q: "L'appli est-elle payante ?", faq7a: "Non, elle est incluse dans les cours. Ce que vous voyez ici est la version d'essai.",
            faq8q: "Comment suivre les progrès ?", faq8a: "Dans l'appli : les devoirs, les réponses du professeur et la page « Ce que je sais faire », mise à jour après les cours.",
            signupH: "S'inscrire", signupIntro: "Remplissez ces quelques lignes. Le professeur vous contacte pour réserver votre cours d'essai gratuit.", suPhone: "Numéro de téléphone (WhatsApp)", suNeedPhone: "Écrivez votre numéro complet, pour que le professeur puisse vous joindre.", suPrivate: "Seul le professeur voit ces informations.", suWhere: "Où ?", plSchool: "À l'école", plHome: "À domicile", plOnline: "En ligne", tFrom: "À partir de 15 h 30", tWeekend: "Samedi et dimanche : le matin seulement, avant 13 h.", tBefore1: "avant 13 h", suGo: "Envoyer", suGoing: "Envoi...", sayListen: "Écouter le professeur", sayWait: "Ouverture...", suThanksH: "Merci !", suThanks: (p) => `Le professeur a bien reçu votre demande et vous contacte bientôt au ${p}.`, suLastH: "Un dernier geste", suLast: "Envoyez ce message au professeur sur WhatsApp pour terminer.", suAgain: "Inscrire une autre personne", askMsg: "Votre message", askName: "Votre nom", askThanks: (p) => `Le professeur a bien reçu votre message et vous répond au ${p}.`,
            suFor: "Pour qui ?", suChild: "Mon enfant", suMe: "Moi-même", suName: "Prénom", suAge: "Âge", suLevel: "Niveau",
            lvl_starter: "Débutant", lvl_elem: "Élémentaire", lvl_inter: "Intermédiaire", lvl_unknown: "Je ne sais pas",
            suDays: "Jours qui vous arrangent", suTime: "Moment, du lundi au vendredi", tMorning: "Matin", tAfternoon: "Après-midi", tEvening: "Soir",
            suMsg: "Pourquoi voulez-vous apprendre l'anglais ? (facultatif)", suMissing: (l) => `Il manque : ${l}.`, suSend: "Envoyer sur WhatsApp",
            suNoContact: "Copiez ce message et envoyez-le au professeur sur WhatsApp.", suPreview: "Votre message",
            waHello: "Bonjour ! J'ai découvert Bright Minds et je voudrais un cours d'essai gratuit.", waStudent: "Élève", waYears: (n) => `${n} ans`,
            waLevel: "Niveau", waFromTest: "(test de l'appli)", waWhen: "Disponibilités", waChild: "mon enfant", waMe: "moi-même",
            testCardH: "Pas sûr du niveau ?", testCardTxt: "Faites le test de 2 minutes dans l'appli.", testStart: "Faire le test", testAgain: "Refaire le test",
            testSaved: (l) => `Résultat du test : ${l}`,
            testFor: "Le test est pour qui ?", testQ: (n, all) => `Question ${n} sur ${all}`, testTap: "Écoute, puis touche la bonne image.", testChoose: "Choisis la bonne réponse.",
            testListen: "Réécouter", testResultH: "Votre résultat", testScore: (s, all) => `${s} bonnes réponses sur ${all}`,
            lvlTxt_starter: "Parfait pour commencer : on part des bases, avec beaucoup de jeux et de conversation.",
            lvlTxt_elem: "Les bases sont là : on construit des phrases et la confiance.",
            lvlTxt_inter: "Un bon niveau : on travaille la conversation, la lecture et la grammaire.",
            testUse: "Réserver un cours d'essai à ce niveau",
            testAnon: "Anonyme : seul le résultat est compté, sans nom ni numéro.",
            trialBack: "Retour à l'application", trialPrices: "Cours et prix", trialWrite: "Écrire au professeur",
            trialWaMsg: "Bonjour ! J'ai essayé l'application Bright Minds et je voudrais en savoir plus sur les cours d'anglais.",
            sampleTag: "Exemple",
            trialReplyLabel: "Exemple de réponse du professeur", trialReplyNote: "Très bien ! Prononce bien le r de « red ». À samedi !",
            trialTryRecord: "Essayer d'enregistrer ta réponse", trialVoiceHint: "Ici, tu t'écoutes seulement. Les élèves l'envoient à leur professeur, qui écoute et répond avec des étoiles et des conseils.",
            trialClassesTitle: "Vos cours", trialClasses: "Une fois inscrit, vos horaires, les changements et les cours qu'il vous reste s'affichent ici. Regardez les cours et les prix pour choisir un groupe.",
            trialLessonTitle: "Bonjour et les couleurs",
            trialLessonNotes: "Nouveaux mots : red, blue, yellow, green\nPhrases clés : \"What's your name?\" \"My name is Awa.\" \"It's red.\"",
            trialLessonHw: "Regarde autour de toi et dis en anglais la couleur de 3 objets. Puis enregistre ta réponse.",
            tabProgress: "Progrès", cardsShort: "Cartes", listenGame: "Écouter", memoryGame: "Mémoire",
            sayIt: "Dites-le", sayItAria: (w) => `Dire « ${w} »`, hearIt: (w) => `Écouter « ${w} »`, listening: "J'écoute... touchez pour arrêter", speakNow: "Dites-le maintenant.",
            saidRight: (h) => `Bravo ! J'ai entendu « ${h} ».`, saidWrong: (h) => (h ? `J'ai entendu « ${h} ». Écoutez et réessayez.` : "Écoutez et réessayez."),
            micBlocked: "Le micro est bloqué. Autorisez-le pour ce site dans les réglages du téléphone, puis réessayez.", micNo: "Le micro ne marche pas ici sur ce téléphone.",
            micNothing: "Je n'ai rien entendu. Réessayez un peu plus fort.", recordMe: "M'enregistrer", recordAgain: "Recommencer", playMine: "Écouter le mien",
            hearModel: "Écouter le modèle", compareHint: "Écoutez les deux et comparez.",
            practiceTitle: (n) => `S'entraîner à les dire (${n})`, practiceHint: "Touchez le haut-parleur pour écouter, puis le micro pour le dire. Touchez deux fois pour écouter lentement.",
            practiceHintNoMic: "Touchez le haut-parleur pour écouter, puis dites-le à voix haute. Touchez deux fois pour écouter lentement.",
            hearAgain: "Réécouter", tapPicture: "Touche la bonne image",
            starsN: (n) => `${n} étoile${n > 1 ? "s" : ""}`, playAgain: "Rejouer",
            pictureN: (k) => `Image ${k}`, cardN: (k) => `Carte ${k}`,
            allPairs: (n) => `Tu as trouvé toutes les paires en ${n} essais !`, memoryHow: "Trouve chaque image et son mot. Touche deux cartes.",
            writeAnswer: "Écrire ma réponse", writeAnother: "Écrire une autre réponse", writeHint: "Écrivez votre réponse en anglais. Vous pouvez aussi toucher le micro et la dire : vos mots s'écrivent tout seuls.",
            writeLabel: "Votre réponse", sayToWrite: "La dire", writtenSent: (d) => `Réponse écrite envoyée au professeur, ${d}`,
            writtenFail: "L'envoi n'a pas marché. Vérifiez votre connexion et réessayez. Votre réponse est gardée sur ce téléphone.",
            writtenNotReady: "Les réponses écrites ne sont pas encore activées. Prévenez votre professeur, puis réessayez plus tard. Votre réponse est gardée sur ce téléphone.",
            trialWrittenSent: "Dans la vraie application, votre réponse part chez le professeur, qui répond ici avec des étoiles et des conseils.",
            recordAnswer: "Enregistrer ma réponse", recordAnother: "Enregistrer une autre réponse", recordHint: "Dites vos devoirs à voix haute. Vous pourrez écouter avant d'envoyer. 2 minutes au maximum.",
            startRec: "Commencer l'enregistrement", stopRec: "Arrêter", sendTeacher: "Envoyer au professeur", sending: "Envoi...", cancel: "Annuler",
            voiceSent: (d) => `Envoyé au professeur, ${d}`, voiceFail: "L'envoi n'a pas marché. Vérifiez votre connexion et réessayez.",
            voiceTooLong: "Cet enregistrement est trop long. Essayez en moins de 2 minutes.",
            voiceNotReady: "Les messages vocaux ne sont pas encore activés. Prévenez votre professeur, puis réessayez plus tard. Votre enregistrement est toujours là.",
            voiceSlow: "Ça prend du temps. Vérifiez votre connexion, puis touchez Envoyer à nouveau.", teacherReplied: "La réponse de votre professeur",
            progressTitle: "Ce que je sais faire", skillsCount: (n) => (n > 1 ? "choses que je sais faire en anglais" : "chose que je sais faire en anglais"),
            starsFromTeacher: (n) => `${n} étoile${n > 1 ? "s" : ""} de mon professeur`, loadingProgress: "Ouverture de vos progrès...",
            noSkillsYet: "Après les cours, votre professeur coche ce que vous savez faire. Ça s'affichera ici.", comingNext: "Bientôt", canDoSince: (d) => `Depuis le ${d}`,
        },
    };
    const LangCtx = createContext("en");
    function useT() {
        const lang = useContext(LangCtx);
        const t = (k, ...args) => { const table = STR[lang] || STR.en; const v = k in table ? table[k] : STR.en[k]; return typeof v === "function" ? v(...args) : v; };
        return { lang, t };
    }
    /* ---------- page data ---------- */
    function normalize(d) {
        d = d || {};
        return { updated: d.updated || null, decks: arr(d.decks), lessons: arr(d.lessons), schedule: arr(d.schedule), pay: normPay(d.pay), notices: arr(d.notices), settings: normSettings(d.settings), changes: arr(d.changes), join: normJoin(d.join),
            groupCounts: d.groupCounts && typeof d.groupCounts === "object" ? d.groupCounts : {} };
    }
    /* The teacher's class prices as saved before 24 Dec 2026 had French only and one price. Until they save the Join page again,
       their English texts, and the higher price for one-to-one classes at the student's home, come from here. */
    const OFFER_EXTRA = {
        "Cours particuliers": { titleEn: "One-to-one classes", note: "2 cours par semaine, 1 heure", noteEn: "2 classes a week, 1 hour", priceHome: 65000 },
        "Cours individuel en ligne": { titleEn: "Online one-to-one", noteEn: "2 classes a week" },
        "Groupe en personne": { titleEn: "In-person group", noteEn: "2 classes during the week" },
    };
    /* the online group: the teacher had it taken off on 24 Dec 2026; their next save of the Join page drops it for good */
    const OFFERS_OFF = ["v0zex9h4h2"];
    const fullOffer = (o) => (o && o.titleEn === undefined ? Object.assign(Object.assign({}, o), (OFFER_EXTRA[String(o.title || "").trim()] || {})) : o);
    function normJoin(j) {
        j = j && typeof j === "object" ? j : {};
        return { intro: String(j.intro || ""), contact: ownNumber(j.contact), offers: arr(j.offers).filter((o) => o && !OFFERS_OFF.includes(o.id)).map(fullOffer), groups: arr(j.groups),
            about: String(j.about || ""), place: String(j.place || ""),
            highlights: arr(j.highlights).map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4),
            reviews: arr(j.reviews).filter((r) => r && String(r.text || "").trim()) };
    }
    /* The teacher's own number was once saved with its last digits swapped (payments) and with 255 for 225 (trial bookings),
       so messages went to someone else.
       Read it right wherever it is loaded; the next save of the payment details stores it right. */
    const ownNumber = (n) => String(n || "").replace(/^(\+|00)?255(?=[ .-]?0)/, "$1225").replace(/27[ .-]?04[ .-]?18$/, "240718");
    function normPay(p) {
        p = p && typeof p === "object" ? p : {};
        return { whatsapp: ownNumber(p.whatsapp), accountName: String(p.accountName || ""), note: String(p.note || ""), methods: arr(p.methods) };
    }
    function normSettings(s) {
        s = s && typeof s === "object" ? s : {};
        return { showStatus: s.showStatus !== false, push: s.push === true, vocabOff: arr(s.vocabOff).filter((x) => typeof x === "string") };
    }
    /* WhatsApp wants the full international number as digits; Ivorian numbers are 10 digits locally. */
    function waDigits(raw) {
        let d = String(raw || "").replace(/\D/g, "");
        if (d.startsWith("00"))
            d = d.slice(2);
        if (d.length === 10)
            d = "225" + d;
        if (/^2550\d{9}$/.test(d))
            d = "225" + d.slice(3); /* 255 typed for 225: no Tanzanian number looks like this */
        return d.length >= 8 ? d : "";
    }
    const waLink = (phone, text) => `https://wa.me/${waDigits(phone)}?text=${encodeURIComponent(text)}`;
    /* Student codes: 6 letters and numbers, unique within the class list. Anyone can look up a single code, so they must be
       too many to guess. No vowels (no accidental words) and nothing that looks alike (0/O, 1/I/L). The first codes were
       4 numbers: they still open the app until the teacher changes them (ShortCodes). */
    const CODE_CHARS = "BCDFGHJKMNPQRSTVWXYZ23456789";
    const CODE_LEN = 6;
    const isShortCode = (c) => String(c || "").length < CODE_LEN;
    const cleanCode = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LEN);
    function newCode(roster, exceptId) {
        const used = new Set(roster.filter((r) => r.id !== exceptId).map((r) => r.code));
        for (;;) {
            let c = "";
            while (c.length < CODE_LEN) {
                const b = crypto.getRandomValues(new Uint8Array(1))[0];
                if (b < 252)
                    c += CODE_CHARS[b % CODE_CHARS.length]; // 252 = 9 x 28, so every character is as likely
            }
            if (/\D/.test(c) && !used.has(c))
                return c;
        }
    }
    /* ---------- the site's settings and Firebase (sign-in and database) ---------- */
    const CONFIG = window.BM_CONFIG || {};
    // The teacher is named in config.js by a SHA-256 fingerprint of their Google address (teacherKeys),
    // so the address itself never appears on the public site. Plain teacherEmails still work too.
    const TEACHERS = arr(CONFIG.teacherEmails).map((e) => String(e).trim().toLowerCase()).filter(Boolean);
    const TEACHER_KEYS = arr(CONFIG.teacherKeys).map((k) => String(k).trim().toLowerCase()).filter(Boolean);
    const CONFIGURED = !!(CONFIG.firebase && CONFIG.firebase.apiKey && CONFIG.firebase.projectId);
    function startFirebase() {
        if (!CONFIGURED || !window.firebase)
            return null;
        try {
            const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(CONFIG.firebase);
            const db = app.firestore();
            try {
                db.settings({ ignoreUndefinedProperties: true, merge: true });
            }
            catch (e) { /* already set */ }
            try {
                db.enablePersistence({ synchronizeTabs: true }).catch(() => { });
            }
            catch (e) { /* no offline copy in this browser */ }
            return { auth: app.auth(), db };
        }
        catch (e) {
            return null;
        }
    }
    const FB = startFirebase();
    const teacherSeen = {};
    async function emailKey(email) {
        const bytes = new TextEncoder().encode(String(email || "").trim().toLowerCase());
        const hash = await crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    /* Works out once per account whether it is the teacher; isTeacherUser then answers from that. */
    async function checkTeacher(u) {
        if (!u)
            return false;
        if (!(u.uid in teacherSeen)) {
            const email = String(u.email || "").trim().toLowerCase();
            let ok = !!email && TEACHERS.includes(email);
            if (!ok && email && TEACHER_KEYS.length) {
                try {
                    ok = TEACHER_KEYS.includes(await emailKey(email));
                }
                catch (e) {
                    ok = false;
                }
            }
            teacherSeen[u.uid] = ok;
        }
        return teacherSeen[u.uid];
    }
    const isTeacherUser = (u) => !!u && teacherSeen[u.uid] === true;
    async function teacherSignIn() {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        try {
            await FB.auth.signInWithPopup(provider);
        }
        catch (e) {
            const code = e && e.code;
            if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
                await FB.auth.signInWithRedirect(provider);
                return;
            }
            if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
                return;
            throw e;
        }
    }
    /* Files the teacher saves (invoices, certificates): an ordinary browser download. */
    const downloads = {
        async save({ filename, data }) {
            const blob = data instanceof Blob ? data : new Blob([data]);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = filename;
            link.rel = "noopener";
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            return { status: "saved" };
        },
    };
    /* Compare values the same way whatever order the database returns their keys in. */
    function stable(v) {
        if (Array.isArray(v))
            return "[" + v.map(stable).join(",") + "]";
        if (v && typeof v === "object")
            return "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
        return JSON.stringify(v === undefined ? null : v);
    }
    /* A student's own record: what they see after typing their code. The record's id is the code. */
    function studentDoc(r) {
        const d = { id: r.id, name: r.name, group: r.group };
        if (r.level)
            d.level = r.level;
        if (r.solo)
            d.solo = true;
        if (r.rewards)
            d.rewards = true;
        if (Array.isArray(r.hide))
            d.hide = r.hide;
        if (r.due)
            d.due = r.due;
        if (r.due && r.per)
            d.per = r.per;
        if (r.st)
            d.st = r.st;
        if (r.mine)
            d.mine = r.mine;
        return d;
    }
    /* One-to-one students are each their own "group", named after them (the default when Group is left empty).
       They are kept apart from real groups: never offered as a group with open spots, never counted in the public
       site content, and listed under "One to one" wherever the teacher picks who something is for. */
    const lowName = (x) => String(x || "").trim().toLowerCase();
    const isSolo = (r) => !!r && !!r.group && (r.solo === true || lowName(r.group) === lowName(r.name));
    const soloGroupsOf = (roster) => new Set(roster.filter(isSolo).map((r) => r.group));
    /* also any group named after a student, such as the old class times of a student who moved into a group */
    const soloSet = (roster, groups = []) => {
        const names = new Set(roster.map((r) => lowName(r.name)));
        const set = soloGroupsOf(roster);
        groups.forEach((g) => { if (names.has(lowName(g)))
            set.add(g); });
        return set;
    };
    const SoloCtx = createContext(new Set());
    const groupCountsOf = (roster) => {
        const solo = soloGroupsOf(roster);
        const c = {};
        roster.forEach((r) => { if (r.group && !solo.has(r.group))
            c[r.group] = (c[r.group] || 0) + 1; });
        return c;
    };
    /* <option>s for a group <select>: real groups first, then one-to-one students under their own heading */
    function GroupOptions({ groups, extra = null }) {
        const solo = useContext(SoloCtx);
        const list = extra && !groups.includes(extra) ? [...groups, extra] : groups;
        const opt = (g) => React.createElement("option", { key: g, value: g }, g);
        const one = list.filter((g) => solo.has(g));
        if (!one.length)
            return list.map(opt);
        return React.createElement(React.Fragment, null,
            React.createElement("optgroup", { label: "Groups" }, list.filter((g) => !solo.has(g)).map(opt)),
            React.createElement("optgroup", { label: "One to one" }, one.map(opt)));
    }
    /* ---------- what visitors can read, and what only one student can ----------
       site/content is public, so nothing in it may name a one-to-one student (their group is their name). The teacher's
       full lists live in the private data/users/{uid}/site. From there the app writes the parts for Everyone and for real
       groups to site/content, and each one-to-one student's own part to "mine" in their student record. */
    const SPLIT_KEYS = ["decks", "lessons", "schedule", "changes", "notices"];
    const pickSplit = (c) => Object.fromEntries(SPLIT_KEYS.map((k) => [k, arr(c && c[k])]));
    const itemGroups = (x) => { const g = arr(x.groups).length ? x.groups : [x.group]; return g.map((y) => y || EVERYONE); };
    /* only groups known to be real are public; any other name is treated as private */
    function publicGroupsOf(roster, join) {
        const solo = soloSet(roster, roster.map((r) => r.group));
        const real = [...roster.map((r) => r.group), ...arr(join && join.groups).map((g) => g && g.group)];
        const names = soloSet(roster, real.filter(Boolean));
        return new Set([EVERYONE, ...real.filter((g) => g && !solo.has(g) && !names.has(g))]);
    }
    function partFor(full, ok) {
        const only = (list) => list.map((x) => {
            const keep = itemGroups(x).filter(ok);
            if (!keep.length)
                return null;
            const y = Object.assign(Object.assign({}, x), { group: keep[0] });
            if (arr(x.groups).length)
                y.groups = keep;
            return y;
        }).filter(Boolean);
        const f = pickSplit(full);
        const schedule = only(f.schedule);
        const slots = new Set(schedule.map((x) => x.id));
        return { decks: only(f.decks), lessons: only(f.lessons), schedule, changes: f.changes.filter((c) => slots.has(c.slot)), notices: only(f.notices) };
    }
    const publicPart = (full, groups) => partFor(full, (g) => groups.has(g));
    function minePart(full, groups, r) {
        if (!r.group || groups.has(r.group))
            return null;
        const m = partFor(full, (g) => g === r.group);
        return SPLIT_KEYS.some((k) => m[k].length) ? m : null;
    }
    /* what one student sees: the public lists plus their own */
    function withMine(content, mine) {
        if (!content || !mine)
            return content;
        const out = Object.assign({}, content);
        SPLIT_KEYS.forEach((k) => {
            const own = arr(mine[k]);
            const ids = new Set(own.map((x) => x.id));
            out[k] = [...own, ...content[k].filter((x) => !ids.has(x.id))];
        });
        return out;
    }
    function saveRosterDocs(prev, next) {
        const db = FB.db;
        const batch = db.batch();
        const byId = new Map(prev.map((r) => [r.id, r]));
        const keep = new Set(next.map((r) => r.id));
        prev.forEach((r) => { if (!keep.has(r.id))
            batch.delete(db.doc("students/" + r.code)); });
        next.forEach((r) => {
            const old = byId.get(r.id);
            if (old && old.code !== r.code)
                batch.delete(db.doc("students/" + old.code));
            if (!old || old.code !== r.code || stable(studentDoc(old)) !== stable(studentDoc(r)))
                batch.set(db.doc("students/" + r.code), studentDoc(r));
        });
        batch.set(db.doc("site/content"), { groupCounts: groupCountsOf(next), updated: new Date().toISOString() }, { mergeFields: ["groupCounts", "updated"] });
        /* the tortoise is kept under the code, so it moves with a new one and goes with a removed student */
        const moves = prev.map((r) => [r, next.find((x) => x.id === r.id)]).filter(([r, x]) => !x || x.code !== r.code);
        return batch.commit().then(() => { moves.forEach(([r, x]) => moveTort(r, x).catch(() => { })); });
    }
    async function moveTort(r, to) {
        const ref = FB.db.doc("tort/" + r.code);
        const s = await ref.get();
        if (!s.exists)
            return;
        if (to)
            await FB.db.doc("tort/" + to.code).set(s.data(), { merge: true });
        await ref.delete();
    }
    /* Moving in: the backup file made from the Claude version. Running it twice is safe. */
    const CONTENT_KEYS = ["decks", "lessons", "schedule", "pay", "notices", "settings", "changes", "join"];
    const REL_PATH_RE = /^[A-Za-z0-9_.~-]+(\/[A-Za-z0-9_.~-]+\/[A-Za-z0-9_.~-]+)*$/;
    async function importBackup(data, uid) {
        const db = FB.db;
        const writes = [];
        const content = { updated: new Date().toISOString(), groupCounts: groupCountsOf(arr(data.roster)) };
        CONTENT_KEYS.forEach((k) => { if (data.content && data.content[k] !== undefined)
            content[k] = data.content[k]; });
        const full = pickSplit(content);
        Object.assign(content, publicPart(full, publicGroupsOf(arr(data.roster), content.join)));
        writes.push([db.doc("data/users/" + uid + "/site"), full]);
        writes.push([db.doc("site/content"), content]);
        arr(data.roster).forEach((r) => { if (r && r.code && r.id)
            writes.push([db.doc("students/" + r.code), studentDoc(r)]); });
        Object.keys(data.private || {}).forEach((rel) => {
            if (REL_PATH_RE.test(rel) && data.private[rel] && typeof data.private[rel] === "object")
                writes.push([db.doc("data/users/" + uid + "/" + rel), data.private[rel]]);
        });
        for (let i = 0; i < writes.length; i += 400) {
            const b = db.batch();
            writes.slice(i, i + 400).forEach(([ref, body]) => b.set(ref, body));
            await b.commit();
        }
        return writes.length;
    }
    function ImportBackup() {
        const [file, setFile] = useState(null);
        const [state, setState] = useState("");
        const [busy, setBusy] = useState(false);
        const pick = async (e) => {
            const f = e.target.files && e.target.files[0];
            setState("");
            setFile(null);
            if (!f)
                return;
            try {
                const data = JSON.parse(await f.text());
                if (!data || data.kind !== "bright-minds-backup")
                    throw new Error("bad");
                setFile(data);
            }
            catch (err) {
                setState("That file isn't a Bright Minds backup. Choose the file Claude sent you.");
            }
        };
        const run = async () => {
            const u = FB && FB.auth.currentUser;
            if (!file || !u)
                return;
            setBusy(true);
            setState("Moving your data in...");
            try {
                await importBackup(file, u.uid);
                setState(`Done. ${arr(file.roster).length} students and all your records are here now.`);
                setFile(null);
            }
            catch (e) {
                setState("The move didn't finish. Check your connection and try again. Running it again is safe.");
            }
            setBusy(false);
        };
        return (React.createElement("div", { className: "pay-settings" },
            React.createElement("p", { className: "sub-h" }, "Move in from the Claude version"),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Choose the backup file Claude sent you. It brings in your students and their codes, classes, lessons, word lists, payments, class counts and schools. It replaces what's in the app now."),
            React.createElement("input", { id: "import-file", className: "inp", type: "file", accept: ".json,application/json", "aria-label": "Backup file", onChange: pick }),
            file && React.createElement("p", { className: "hint", style: { margin: "8px 0 0" } }, `Backup from ${file.made ? fmtDate(String(file.made).slice(0, 10)) : "the Claude version"}, with ${arr(file.roster).length} students.`),
            React.createElement("div", { className: "form-actions", style: { marginTop: 10 } },
                React.createElement("button", { className: "btn", onClick: run, disabled: !file || busy }, busy ? "Moving..." : "Move my data in")),
            state && React.createElement("p", { className: "hint", role: "status", style: { margin: "10px 0 0" } }, state)));
    }
    function makeQuiz(cards) {
        return shuffle(cards).slice(0, Math.min(10, cards.length)).map((c) => {
            const dir = Math.random() < 0.5 ? "en" : "fr";
            const answer = dir === "en" ? c.fr : c.en;
            const pool = [...new Set(cards.filter((x) => x.id !== c.id).map((x) => (dir === "en" ? x.fr : x.en)).filter((t) => t !== answer))];
            return { id: c.id, dir, en: c.en, pic: c.pic || "", prompt: dir === "en" ? c.en : c.fr, answer, options: shuffle([answer, ...shuffle(pool).slice(0, 3)]) };
        });
    }
    function whenLabel(at, t, lang) {
        const now = new Date();
        if (at <= now)
            return t("now");
        const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const d1 = new Date(at.getFullYear(), at.getMonth(), at.getDate());
        const diff = Math.round((d1 - d0) / 86400000);
        const time = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
        if (diff === 0)
            return t("todayAt", time);
        if (diff === 1)
            return t("tomorrowAt", time);
        return t("dayAt", DAYS[lang][(at.getDay() + 6) % 7], time);
    }
    /* ---------- private records (teacher only) ---------- */
    const writeChains = {};
    function queuedSet(ref, body) {
        const run = (writeChains[ref.path] || Promise.resolve()).then(() => ref.set(body));
        writeChains[ref.path] = run.catch(() => { });
        return run;
    }
    function useMoney(db, userId, month) {
        const enabled = !!(db && userId);
        const [fees, setFees] = useState({});
        const [pays, setPays] = useState([]);
        const [feesOk, setFeesOk] = useState(false);
        const [paysOk, setPaysOk] = useState(false);
        const [slow, setSlow] = useState(false);
        const [failed, setFailed] = useState(false);
        const feesPath = enabled ? "data/users/" + userId + "/money" : "";
        const monthPath = enabled ? feesPath + "/months/" + month : "";
        useEffect(() => {
            if (!feesPath)
                return undefined;
            let un = () => { };
            const timer = setTimeout(() => setSlow(true), 10000);
            try {
                un = db.doc(feesPath).onSnapshot((s) => {
                    const d = s.exists ? s.data() : null;
                    setFees(d && d.fees && typeof d.fees === "object" ? d.fees : {});
                    setFeesOk(true);
                    if (!s.metadata.fromCache) {
                        clearTimeout(timer);
                        setSlow(false);
                    }
                }, () => { clearTimeout(timer); setFailed(true); });
            }
            catch (e) {
                clearTimeout(timer);
                setFailed(true);
            }
            return () => { clearTimeout(timer); un(); };
        }, [feesPath]);
        useEffect(() => {
            if (!monthPath)
                return undefined;
            setPaysOk(false);
            setPays([]);
            let un = () => { };
            try {
                un = db.doc(monthPath).onSnapshot((s) => {
                    const d = s.exists ? s.data() : null;
                    setPays(d && Array.isArray(d.payments) ? d.payments : []);
                    setPaysOk(true);
                }, () => setFailed(true));
            }
            catch (e) {
                setFailed(true);
            }
            return () => un();
        }, [monthPath]);
        const saveFees = (next) => { setFees(next); return queuedSet(db.doc(feesPath), { fees: next }); };
        const savePays = (next) => { setPays(next); return queuedSet(db.doc(monthPath), { payments: next }); };
        return { enabled, fees, pays, ready: feesOk && paysOk, slow, failed, saveFees, savePays };
    }
    /* Classes and payments, one private document per month each, all loaded at once so a pack of classes can run across months.
       attendance/{YYYY-MM}: { taken: [{ id, studentId, date, slot?, place?, note?, own? }], absent: [{ id, studentId, date, slot?, place? }] }
       months/{YYYY-MM}: { payments: [{ id, studentId, amount, date }] }
       A note is the teacher's own record of that class. Absences don't count as classes taken.
       forMonth(m) gives one month with save(taken, absent), which replaces that month's document. */
    const NONE = [];
    function useRecords(db, userId) {
        const base = db && userId ? "data/users/" + userId + "/money" : "";
        const [att, setAtt] = useState({});
        const [pays, setPays] = useState({});
        const [ok, setOk] = useState({ att: false, pays: false });
        const cur = useRef({ att: {}, pays: {} });
        useEffect(() => {
            if (!base)
                return undefined;
            setAtt({});
            setPays({});
            setOk({ att: false, pays: false });
            cur.current = { att: {}, pays: {} };
            let un1 = () => { }, un2 = () => { };
            try {
                un1 = db.collection(base + "/attendance").onSnapshot((q) => {
                    const m = {};
                    q.docs.forEach((d) => { const x = d.data() || {}; m[d.id] = { taken: arr(x.taken), absent: arr(x.absent) }; });
                    cur.current.att = m;
                    setAtt(m);
                    setOk((o) => (Object.assign(Object.assign({}, o), { att: true })));
                }, () => setOk((o) => (Object.assign(Object.assign({}, o), { att: true }))));
                un2 = db.collection(base + "/months").onSnapshot((q) => {
                    const m = {};
                    q.docs.forEach((d) => { const x = d.data() || {}; m[d.id] = arr(x.payments); });
                    cur.current.pays = m;
                    setPays(m);
                    setOk((o) => (Object.assign(Object.assign({}, o), { pays: true })));
                }, () => setOk((o) => (Object.assign(Object.assign({}, o), { pays: true }))));
            }
            catch (e) {
                setOk({ att: true, pays: true });
            }
            return () => { un1(); un2(); };
        }, [base]);
        const saveAtt = (month, next, nextAbsent) => {
            const was = cur.current.att[month] || { taken: [], absent: [] };
            const ab = nextAbsent === undefined ? was.absent : nextAbsent;
            cur.current.att = Object.assign(Object.assign({}, cur.current.att), { [month]: { taken: next, absent: ab } });
            setAtt(cur.current.att);
            return queuedSet(db.doc(base + "/attendance/" + month), { taken: next, absent: ab });
        };
        const savePays = (month, next) => {
            cur.current.pays = Object.assign(Object.assign({}, cur.current.pays), { [month]: next });
            setPays(cur.current.pays);
            return queuedSet(db.doc(base + "/months/" + month), { payments: next });
        };
        const monthOf = (date) => (ISO_DAY.test(date || "") ? date.slice(0, 7) : monthKey(new Date()));
        const findIn = (map, pick, id) => Object.keys(map).find((m) => pick(map[m]).some((x) => x.id === id));
        const taken = useMemo(() => Object.values(att).flatMap((x) => x.taken), [att]);
        const absent = useMemo(() => Object.values(att).flatMap((x) => x.absent), [att]);
        const payments = useMemo(() => Object.values(pays).flat(), [pays]);
        return {
            on: !!base, ready: ok.att && ok.pays, taken, absent, payments,
            paysIn: (month) => pays[month] || NONE,
            forMonth: (month) => {
                const rec = att[month];
                return { on: !!base, ready: ok.att, month, taken: rec ? rec.taken : NONE, absent: rec ? rec.absent : NONE, save: (next, nextAbsent) => saveAtt(month, next, nextAbsent) };
            },
            addClass: (x) => { const m = monthOf(x.date); const was = cur.current.att[m] || { taken: [], absent: [] }; return saveAtt(m, [...was.taken, x], was.absent); },
            removeClass: (id) => {
                const m = findIn(cur.current.att, (x) => x.taken, id);
                return m ? saveAtt(m, cur.current.att[m].taken.filter((x) => x.id !== id), cur.current.att[m].absent) : Promise.resolve();
            },
            addPayment: (p) => { const m = monthOf(p.date); return savePays(m, [...(cur.current.pays[m] || []), p]); },
            removePayment: (id) => {
                const m = findIn(cur.current.pays, (x) => x, id);
                return m ? savePays(m, cur.current.pays[m].filter((x) => x.id !== id)) : Promise.resolve();
            },
        };
    }
    /* Where a class happened, and how much of the fee goes to that place. */
    function placeOfTaken(x, schedule, changes) {
        if (typeof x.place === "string")
            return x.place;
        let s = schedule.find((y) => y.id === x.slot);
        if (!s) {
            const c = changes.find((y) => y.id === x.slot);
            if (c)
                s = schedule.find((y) => y.id === c.slot);
        }
        return placeName(s);
    }
    function shareSplit(r, takenList, ctx) {
        const map = {};
        arr(ctx && ctx.places).forEach((p) => { map[placeKey(p.name)] = Number(p.pct) || 0; });
        const schedule = arr(ctx && ctx.schedule), changes = arr(ctx && ctx.changes);
        const out = {};
        const add = (p, w) => { const v = ((map[placeKey(p)] || 0) * w) / 100; if (v > 0)
            out[p] = (out[p] || 0) + v; };
        if (takenList.length)
            takenList.forEach((x) => add(placeOfTaken(x, schedule, changes), 1 / takenList.length));
        else {
            const slots = schedule.filter((s) => s.group === r.group);
            slots.forEach((s) => add(placeName(s), 1 / slots.length));
        }
        return out;
    }
    function isOnline(r, schedule) {
        const slots = schedule.filter((s) => s.group === r.group);
        return slots.length > 0 && slots.every((s) => s.link || ONLINE_RE.test(s.place || ""));
    }
    /* One student's month: fee, payments, classes, shares. Used by the Students tab, income and what students see. */
    function studentMonth(r, fees, pays, taken, ctx) {
        const f = fees[r.id] || {};
        const fee = Number(f.fee) || 0;
        const legacyShare = Number(f.share) || 0;
        const myPays = pays.filter((p) => p.studentId === r.id).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        const paid = myPays.reduce((a, p) => a + (Number(p.amount) || 0), 0);
        const status = fee > 0 ? (paid >= fee ? "paid" : paid > 0 ? "partial" : "unpaid") : paid > 0 ? "paid" : "none";
        const classesCustom = f.classes !== undefined && f.classes !== null && f.classes !== "";
        const classes = classesCustom ? Number(f.classes) || 0 : DEFAULT_CLASSES;
        const takenList = taken.filter((t) => t.studentId === r.id).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        const split = shareSplit(r, takenList, ctx);
        if (!Object.keys(split).length && legacyShare)
            split.Venue = legacyShare / 100;
        const cutByPlace = {};
        let cut = 0;
        Object.keys(split).forEach((p) => { cutByPlace[p] = paid * split[p]; cut += cutByPlace[p]; });
        return { fee, share: legacyShare, pays: myPays, paid, status, classes, classesCustom, takenList, used: takenList.length, left: classes - takenList.length,
            phone: f.phone || "", lang: f.lang === "fr" ? "fr" : "en", cut, cutByPlace, online: isOnline(r, arr(ctx && ctx.schedule)) };
    }
    /* Classes come in packs (8 by default, set per student) that run across months: the 9th class logged starts the
       next pack. Classes and payments count from the day the teacher set as the start (fees[id].start), or from the
       first record when none is set. A finished pack shows as finished until the next one is paid or a class is logged. */
    const byDate = (a, b) => String(a.date || "").localeCompare(String(b.date || ""));
    /* Homework rewards, for students the teacher marked as adults (students/{code}.rewards): a reply with 3 stars can carry
       `off`, FCFA taken off what they owe. One reward per homework, even if they sent both a text and a recording. */
    const REWARDS = [500, 1000];
    function rewardsOf(prog) {
        const seen = new Set();
        return Object.entries((prog && prog.replies) || {})
            .filter(([, x]) => x && x.stars === 3 && Number(x.off) > 0)
            .map(([vid, x]) => ({ vid, lessonId: x.lessonId || vid, title: x.title || "", date: x.offAt || x.at || "", amount: Number(x.off) }))
            .sort(byDate)
            .filter((x) => !seen.has(x.lessonId) && seen.add(x.lessonId));
    }
    function studentPack(r, fees, payments, taken, absent = [], rewards = []) {
        const f = fees[r.id] || {};
        const fee = Number(f.fee) || 0;
        const classesCustom = f.classes !== undefined && f.classes !== null && f.classes !== "";
        const size = classesCustom ? Math.max(0, Math.round(Number(f.classes) || 0)) : DEFAULT_CLASSES;
        const start = ISO_DAY.test(f.start || "") ? f.start : "";
        const counts = (x) => x.studentId === r.id && (!start || String(x.date || "") >= start);
        const all = taken.filter(counts).sort(byDate);
        const pays = payments.filter(counts).sort(byDate);
        const paid = pays.reduce((a, p) => a + (Number(p.amount) || 0), 0);
        const off = fee > 0 ? rewards.filter((x) => !start || String(x.date || "") >= start).reduce((a, x) => a + x.amount, 0) : 0;
        const credit = paid + off;
        const n = all.length;
        let pack = 1, inPack = all, finished = false;
        if (size > 0) {
            const done = Math.floor(n / size);
            finished = n > 0 && n % size === 0 && !(fee > 0 && credit >= (done + 1) * fee);
            pack = finished ? done : done + 1;
            inPack = all.slice((pack - 1) * size, pack * size);
        }
        const earlier = size > 0 ? all.slice(0, (pack - 1) * size) : [];
        const used = inPack.length;
        const payFor = size > 0 && finished ? pack + 1 : pack;
        const due = fee * payFor;
        const owed = Math.max(0, due - credit);
        /* rewards that count now: what lowers this pack's price, or once it's paid, what is left over for the next one */
        const offNow = credit >= due ? Math.min(off, credit - due) : Math.min(fee, Math.max(0, off - Math.max(0, due - fee - paid)));
        const status = fee > 0 ? (credit >= due ? "paid" : credit - offNow > due - fee ? "partial" : "unpaid") : paid > 0 ? "paid" : "none";
        const packStart = inPack.length ? inPack[0].date : pack === 1 ? start : "";
        const absentList = absent.filter((x) => counts(x) && (!packStart || String(x.date || "") >= packStart)).sort(byDate);
        return { fee, size, classes: size, classesCustom, start, pack, payFor, inPack, earlier, used, left: size - used, finished,
            pays, paid, off, offNow, owed, ahead: Math.max(0, credit - due), status, packStart, absentList,
            phone: f.phone || "", lang: f.lang === "fr" ? "fr" : "en" };
    }
    function computeStatuses(roster, fees, payments, taken, rewardsBy = {}) {
        const out = {};
        roster.forEach((r) => {
            const s = studentPack(r, fees, payments, taken, [], rewardsBy[r.id]);
            out[r.id] = { k: "pack", left: s.left, total: s.size, pay: s.fee > 0 ? s.status : "none", fin: s.finished };
            /* what the reward card shows; the amount to pay only if this student may see their price */
            if (r.rewards && s.fee > 0) {
                out[r.id].off = s.offNow;
                if (r.due)
                    out[r.id].owed = s.owed;
            }
        });
        return out;
    }
    /* "Pack 2, started 28 Nov" for the teacher */
    const packLabel = (r) => (r.size > 0 ? `Pack ${r.pack}${r.packStart ? `, from ${fmtShort(r.packStart)}` : ""}` : "Classes");
    const leftText = (r) => (r.size <= 0 ? `${r.used} ${classWord(r.used)} taken` : r.finished ? `All ${r.size} done, next pack to pay` : `${r.left} of ${r.size} ${classWord(r.size)} left`);
    const owedText = (r) => (r.finished ? `Next ${r.size} classes: ${fcfa(r.owed)}` : `${fcfa(r.owed)} left to pay`);
    /* Messages the teacher sends on WhatsApp, in each family's language. */
    const SITE_URL = (() => { try {
        return window.location.origin + window.location.pathname.replace(/index\.html$/, "");
    }
    catch (e) {
        return "";
    } })();
    const SITE_HOST = (() => { try {
        return window.location.host || "brightmindsci.github.io";
    }
    catch (e) {
        return "brightmindsci.github.io";
    } })();
    /* kept to the code and the link: the teacher found the longer one, with how to install the app, too long (24 Dec 2026) */
    const codeText = (r, lang) => (lang === "fr"
        ? `Bonjour ${r.name} ! Votre code Bright Minds : ${r.code}\n${SITE_URL}`
        : `Hi ${r.name}! Your Bright Minds code: ${r.code}\n${SITE_URL}`);
    const newCodeText = (r, lang) => (lang === "fr"
        ? `Bonjour ${r.name} ! Votre nouveau code Bright Minds : ${r.code}\nL'ancien ne marche plus.\n${SITE_URL}`
        : `Hi ${r.name}! Your new Bright Minds code: ${r.code}\nThe old one no longer works.\n${SITE_URL}`);
    function reminderText(r, pay) {
        const fr = r.lang === "fr";
        const n = r.size || DEFAULT_CLASSES;
        const part = r.owed !== r.fee;
        const kinds = pay.methods.filter((x) => x.number || x.link).map((x) => x.kind);
        if (fr) {
            const how = kinds.length ? ` Vous pouvez payer par ${kinds.join(", ")}, les détails sont dans l'application, onglet Payer.` : "";
            const what = r.finished
                ? `les ${n} cours sont terminés. Les ${n} cours suivants sont à ${fcfa(r.fee)}${r.offNow > 0 ? `, moins ${fcfa(r.offNow)} gagnés avec les devoirs` : ""}${part ? `, et il reste ${fcfa(r.owed)} à payer` : ""}`
                : `les frais pour ces ${n} cours sont de ${fcfa(r.fee)}${r.offNow > 0 ? `, moins ${fcfa(r.offNow)} gagnés avec les devoirs` : ""}${part ? `, et il reste ${fcfa(r.owed)} à payer` : ""}`;
            return `Bonjour ${r.name}, petit rappel de Bright Minds : ${what}.${how} Merci !`;
        }
        const how = kinds.length ? ` You can pay by ${kinds.join(", ")}. The details are in the class app, under Pay.` : "";
        const what = r.finished
            ? `the ${n} classes are done. The next ${n} classes are ${fcfa(r.fee)}${r.offNow > 0 ? `, minus ${fcfa(r.offNow)} won with homework` : ""}${part ? `, and ${fcfa(r.owed)} is still to pay` : ""}`
            : `the fee for these ${n} classes is ${fcfa(r.fee)}${r.offNow > 0 ? `, minus ${fcfa(r.offNow)} won with homework` : ""}${part ? `, and ${fcfa(r.owed)} is still to pay` : ""}`;
        return `Hello ${r.name}, a friendly reminder from Bright Minds: ${what}.${how} Thank you!`;
    }
    function reportText(r, lessons, decks, comment) {
        const fr = r.lang === "fr";
        const lang = fr ? "fr" : "en";
        const from = r.packStart || (r.inPack[0] && r.inPack[0].date) || "";
        const to = r.inPack.length ? r.inPack[r.inPack.length - 1].date : todayISO();
        const dates = r.inPack.map((x) => fmtShort(x.date, lang));
        const mine = lessons.filter((l) => l.date && (!from || l.date >= from) && l.date <= to && givenTo(l, r)).sort(byDate);
        const hw = mine.filter((l) => l.homework).length;
        const lists = decks.filter((d) => forGroup(d.group, r.group) && d.cards.length);
        const span = from && to && from !== to ? (fr ? ` (du ${fmtShort(from, lang)} au ${fmtShort(to, lang)})` : ` (${fmtShort(from, lang)} to ${fmtShort(to, lang)})`) : "";
        const lines = [(fr ? `Bright Minds : bilan de ${r.name}` : `Bright Minds: report for ${r.name}`) + span, ""];
        const count = r.size ? (fr ? `${r.used} sur ${r.size}` : `${r.used} of ${r.size}`) : String(r.used);
        lines.push((fr ? "Cours suivis : " : "Classes attended: ") + count + (dates.length ? ` (${dates.join(", ")})` : ""));
        if (mine.length)
            lines.push((fr ? "Leçons : " : "Lessons: ") + mine.map((l) => l.title).join("; "));
        if (hw)
            lines.push((fr ? "Devoirs donnés : " : "Homework given: ") + hw);
        if (lists.length)
            lines.push((fr ? "Vocabulaire à réviser dans l'application : " : "Words to practice in the app: ") + lists.map((d) => `${d.title} (${d.cards.length})`).join(", "));
        if (comment.trim())
            lines.push("", comment.trim());
        lines.push("", fr ? "Merci pour votre confiance !" : "Thank you for your trust!");
        return lines.join("\n");
    }
    /* ---------- icons ---------- */
    const ICONS = {
        print: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M7 9V3h10v6" }),
            React.createElement("path", { d: "M7 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3" }),
            React.createElement("path", { d: "M7 14h10v7H7z" })),
        book: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" }),
            React.createElement("path", { d: "M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" })),
        clipboard: React.createElement(React.Fragment, null,
            React.createElement("rect", { width: "8", height: "4", x: "8", y: "2", rx: "1" }),
            React.createElement("path", { d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" }),
            React.createElement("path", { d: "m9 14 2 2 4-4" })),
        calendar: React.createElement(React.Fragment, null,
            React.createElement("rect", { width: "18", height: "18", x: "3", y: "4", rx: "2" }),
            React.createElement("path", { d: "M16 2v4" }),
            React.createElement("path", { d: "M8 2v4" }),
            React.createElement("path", { d: "M3 10h18" }),
            React.createElement("path", { d: "M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" })),
        users: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }),
            React.createElement("circle", { cx: "9", cy: "7", r: "4" }),
            React.createElement("path", { d: "M22 21v-2a4 4 0 0 0-3-3.87" }),
            React.createElement("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" })),
        volume: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M11 5 6 9H2v6h4l5 4z" }),
            React.createElement("path", { d: "M15.54 8.46a5 5 0 0 1 0 7.07" }),
            React.createElement("path", { d: "M19.07 4.93a10 10 0 0 1 0 14.14" })),
        shuffle: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" }),
            React.createElement("path", { d: "m18 2 4 4-4 4" }),
            React.createElement("path", { d: "M2 6h1.9c1.5 0 2.9.9 3.6 2.2" }),
            React.createElement("path", { d: "M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" }),
            React.createElement("path", { d: "m18 14 4 4-4 4" })),
        left: React.createElement("path", { d: "m15 18-6-6 6-6" }),
        right: React.createElement("path", { d: "m9 18 6-6-6-6" }),
        plus: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M5 12h14" }),
            React.createElement("path", { d: "M12 5v14" })),
        trash: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M3 6h18" }),
            React.createElement("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }),
            React.createElement("path", { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }),
            React.createElement("path", { d: "M10 11v6M14 11v6" })),
        check: React.createElement("path", { d: "M20 6 9 17l-5-5" }),
        x: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M18 6 6 18" }),
            React.createElement("path", { d: "m6 6 12 12" })),
        again: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
            React.createElement("path", { d: "M3 3v5h5" })),
        wallet: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" }),
            React.createElement("path", { d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" })),
        pencil: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" }),
            React.createElement("path", { d: "m15 5 4 4" })),
        megaphone: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "m3 11 18-5v12L3 14v-3z" }),
            React.createElement("path", { d: "M11.6 16.8a3 3 0 1 1-5.8-1.6" })),
        video: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 10.5" }),
            React.createElement("rect", { x: "2", y: "6", width: "14", height: "12", rx: "2" })),
        chat: React.createElement("path", { d: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z" }),
        spark: React.createElement("path", { d: "M9.9 15.5A2 2 0 0 0 8.5 14.1l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z" }),
        briefcase: React.createElement(React.Fragment, null,
            React.createElement("rect", { width: "20", height: "14", x: "2", y: "7", rx: "2" }),
            React.createElement("path", { d: "M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" })),
        mic: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" }),
            React.createElement("path", { d: "M19 10v2a7 7 0 0 1-14 0v-2" }),
            React.createElement("path", { d: "M12 19v3" })),
        star: React.createElement("path", { d: "M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96z" }),
        stop: React.createElement("rect", { width: "12", height: "12", x: "6", y: "6", rx: "2" }),
        play: React.createElement("path", { d: "M7 4.5v15l12-7.5z" }),
        award: React.createElement(React.Fragment, null,
            React.createElement("circle", { cx: "12", cy: "8", r: "6" }),
            React.createElement("path", { d: "M15.5 12.9 17 22l-5-3-5 3 1.5-9.1" })),
        home: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M3 10.5 12 3l9 7.5" }),
            React.createElement("path", { d: "M5 9.5V21h14V9.5" }),
            React.createElement("path", { d: "M10 21v-6h4v6" })),
        more: React.createElement(React.Fragment, null,
            React.createElement("circle", { cx: "5", cy: "12", r: "1" }),
            React.createElement("circle", { cx: "12", cy: "12", r: "1" }),
            React.createElement("circle", { cx: "19", cy: "12", r: "1" })),
        moon: React.createElement("path", { d: "M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" }),
        sun: React.createElement(React.Fragment, null,
            React.createElement("circle", { cx: "12", cy: "12", r: "4" }),
            React.createElement("path", { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" })),
        report: React.createElement(React.Fragment, null,
            React.createElement("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" }),
            React.createElement("path", { d: "M14 2v4a2 2 0 0 0 2 2h4" }),
            React.createElement("path", { d: "M10 9H8M16 13H8M16 17H8" })),
    };
    function Icon({ name, size = 18, label }) {
        return (React.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": label ? undefined : "true", role: label ? "img" : undefined, "aria-label": label, focusable: "false" }, ICONS[name]));
    }
    /* ---------- small pieces ---------- */
    function Field({ label, children }) {
        return React.createElement("label", { className: "field" },
            React.createElement("span", null, label),
            children);
    }
    function Empty({ text, children }) {
        return React.createElement("div", { className: "empty" },
            React.createElement("p", null, text),
            children);
    }
    function ConfirmButton({ onConfirm, label = "Delete", iconOnly = false }) {
        const [armed, setArmed] = useState(false);
        useEffect(() => { if (!armed)
            return undefined; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
        return (React.createElement("button", { type: "button", className: "btn ghost sm danger" + (armed ? " armed" : ""), "aria-label": iconOnly && !armed ? label : undefined, onClick: () => { if (armed) {
                setArmed(false);
                onConfirm();
            }
            else
                setArmed(true); } }, armed ? (iconOnly ? "Delete?" : "Tap again to delete") : React.createElement(React.Fragment, null,
            React.createElement(Icon, { name: "trash", size: 15 }),
            !iconOnly && label)));
    }
    function CopyButton({ text, label, caption }) {
        const { t } = useT();
        const [state, setState] = useState("");
        const copy = () => {
            const show = (s) => { setState(s); setTimeout(() => setState(""), 2500); };
            try {
                navigator.clipboard.writeText(text).then(() => show(t("copied")), () => show(t("holdCopy")));
            }
            catch (e) {
                show(t("holdCopy"));
            }
        };
        return React.createElement("button", { type: "button", className: "btn ghost sm", onClick: copy, "aria-label": label }, state || caption || t("copy"));
    }
    function WaButton({ phone, text, children, ghost = false, onClick }) {
        return (React.createElement("a", { className: "btn sm" + (ghost ? " ghost" : ""), href: waLink(phone, text), target: "_blank", rel: "noopener noreferrer", onClick: onClick },
            React.createElement(Icon, { name: "chat", size: 16 }),
            children));
    }
    /* ---------- welcome ---------- */
    /* ---------- putting the site on the Home Screen, like an app ---------- */
    const deviceKind = () => {
        const ua = navigator.userAgent || "";
        if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))
            return "ios";
        return /Android/i.test(ua) ? "android" : "other";
    };
    const isHomeScreenApp = () => {
        try {
            return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
        }
        catch (e) {
            return false;
        }
    };
    let installEvt = null; // Chrome on Android offers its own install prompt; keep it for our button
    const installSubs = new Set();
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; installSubs.forEach((f) => f()); });
    window.addEventListener("appinstalled", () => { installEvt = null; installSubs.forEach((f) => f()); });
    function useInstallPrompt() {
        const [, bump] = useState(0);
        useEffect(() => { const f = () => bump((n) => n + 1); installSubs.add(f); return () => { installSubs.delete(f); }; }, []);
        const run = async () => {
            const e = installEvt;
            if (!e)
                return;
            installEvt = null;
            try {
                await e.prompt();
                await e.userChoice;
            }
            catch (err) { /* the phone shows its own message */ }
            installSubs.forEach((f) => f());
        };
        return { can: !!installEvt, run };
    }
    /* ---------- homework notifications ----------
       A student's phone turns them on and leaves its address in push/{id}. When the teacher saves new homework, the teacher's
       own phone sends the notification through Firebase Cloud Messaging: there is no server. The sending key is a Firebase
       service account key that the teacher picks once; it lives only in the private data/users/{uid}/push. */
    const DB_RULES = "rules_version = '2';\n// Reference copy. The live rules are in the Firebase console (Firestore, Rules), with the teacher's real\n// Google address in place of TEACHER_GOOGLE_ADDRESS. Never commit the real address: this repository is public.\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    function isTeacher() {\n      return request.auth != null\n        && request.auth.token.email_verified == true\n        && request.auth.token.email.lower() in ['TEACHER_GOOGLE_ADDRESS'];\n    }\n    // A student's voice note: only for a real student code, and only these fields.\n    function validVoice(d) {\n      return d.keys().hasOnly(['sid', 'code', 'name', 'group', 'title', 'lessonId', 'mime', 'secs', 'parts', 'at'])\n        && d.code is string && d.code.size() <= 10\n        && exists(/databases/$(database)/documents/students/$(d.code))\n        && get(/databases/$(database)/documents/students/$(d.code)).data.id == d.sid\n        && d.parts is int && d.parts >= 1 && d.parts <= 6\n        && d.secs is number && d.secs <= 180\n        && d.title is string && d.title.size() <= 200\n        && d.name is string && d.name.size() <= 120\n        && d.mime is string && d.mime.size() <= 40\n        && d.at is string && d.at.size() <= 40;\n    }\n    // A student's written homework answer: only for a real student code, and only these fields.\n    function validAnswer(d) {\n      return d.keys().hasOnly(['sid', 'code', 'name', 'group', 'title', 'lessonId', 'text', 'at'])\n        && d.code is string && d.code.size() <= 10\n        && exists(/databases/$(database)/documents/students/$(d.code))\n        && get(/databases/$(database)/documents/students/$(d.code)).data.id == d.sid\n        && d.text is string && d.text.size() > 0 && d.text.size() <= 2000\n        && d.title is string && d.title.size() <= 200\n        && d.lessonId is string && d.lessonId.size() <= 60\n        && d.name is string && d.name.size() <= 120\n        && d.group is string && d.group.size() <= 120\n        && d.at is string && d.at.size() <= 40;\n    }\n    function validPush(d) {\n      return d.keys().hasOnly(['sid', 'code', 'token', 'lang', 'at'])\n        && d.code is string && d.code.size() <= 10\n        && exists(/databases/$(database)/documents/students/$(d.code))\n        && get(/databases/$(database)/documents/students/$(d.code)).data.id == d.sid\n        && d.token is string && d.token.size() > 20 && d.token.size() <= 1000\n        && d.lang in ['en', 'fr']\n        && d.at is string && d.at.size() <= 40;\n    }\n    function validSignup(d) {\n      return d.keys().hasOnly(['who', 'name', 'age', 'phone', 'level', 'tested', 'where', 'days', 'time', 'msg', 'lang', 'at'])\n        && d.who in ['child', 'adult']\n        && d.name is string && d.name.size() > 0 && d.name.size() <= 80\n        && d.age is string && d.age.size() <= 3\n        && d.phone is string && d.phone.size() >= 8 && d.phone.size() <= 30\n        && d.level in ['', 'starter', 'elem', 'inter']\n        && d.tested is bool\n        && d.where in ['school', 'home', 'online']\n        && d.days is list && d.days.size() <= 7 && d.days.hasOnly([0, 1, 2, 3, 4, 5, 6])\n        && d.time is list && d.time.size() <= 3 && d.time.hasOnly(['m', 'a', 'e'])\n        && d.msg is string && d.msg.size() <= 600\n        && d.lang in ['en', 'fr']\n        && d.at is string && d.at.size() <= 40;\n    }\n    function validTort(code, d) {\n      return code.size() <= 10\n        && exists(/databases/$(database)/documents/students/$(code))\n        && get(/databases/$(database)/documents/students/$(code)).data.id == d.sid\n        && d.keys().hasOnly(['sid', 'days', 'sent', 'vocab', 'seen', 'at'])\n        && d.get('days', []) is list && d.get('days', []).size() <= 2000\n        && d.get('sent', []) is list && d.get('sent', []).size() <= 1000\n        && d.get('vocab', []) is list && d.get('vocab', []).size() <= 500\n        && d.get('seen', 0) is int && d.get('seen', 0) >= 0 && d.get('seen', 0) <= 10\n        && d.at is string && d.at.size() <= 40;\n    }\n    match /site/content {\n      allow read: if true;\n      allow write: if isTeacher();\n    }\n    match /students/{code} {\n      allow get: if true;\n      allow list, write: if isTeacher();\n    }\n    match /progress/{sid} {\n      allow get: if true;\n      allow list, write: if isTeacher();\n    }\n    match /voice/{vid} {\n      allow create: if isTeacher() || validVoice(request.resource.data);\n      allow read, update, delete: if isTeacher();\n      match /parts/{n} {\n        allow create: if n in ['0', '1', '2', '3', '4', '5']\n          && existsAfter(/databases/$(database)/documents/voice/$(vid))\n          && request.resource.data.keys().hasOnly(['d'])\n          && request.resource.data.d is string\n          && request.resource.data.d.size() <= 700000;\n        allow read, delete: if isTeacher();\n      }\n    }\n    match /answers/{aid} {\n      allow create: if isTeacher() || validAnswer(request.resource.data);\n      allow read, update, delete: if isTeacher();\n    }\n    // Someone signing up from the free trial. Anyone can send one, only the teacher can read them.\n    match /signups/{id} {\n      allow create: if validSignup(request.resource.data);\n      allow read, update, delete: if isTeacher();\n    }\n    // An anonymous count of the free trial's level tests: who it was for and the level, nothing else.\n    match /tests/{tid} {\n      allow create: if request.resource.data.keys().hasAll(['who', 'level', 'at'])\n        && request.resource.data.keys().hasOnly(['who', 'level', 'at'])\n        && request.resource.data.who in ['child', 'adult']\n        && request.resource.data.level in ['starter', 'elem', 'inter']\n        && request.resource.data.at is string && request.resource.data.at.size() <= 40;\n      allow read, delete: if isTeacher();\n    }\n    // A phone that asked for homework notifications: only for a real student code, and only these fields.\n    // Nobody but the teacher can read them; the random id is known only to that phone, so it can turn them off.\n    match /push/{pid} {\n      allow create, update: if isTeacher() || validPush(request.resource.data);\n      allow delete: if pid.size() >= 20;\n      allow read: if isTeacher();\n    }\n    // A student's tortoise (leaves and days of practice), kept under their code so it follows them to a new phone.\n    match /tort/{code} {\n      allow get: if true;\n      allow create, update: if isTeacher() || validTort(code, request.resource.data);\n      allow list, delete: if isTeacher();\n    }\n    match /data/users/{uid}/{rest=**} {\n      allow read, write: if isTeacher() && request.auth.uid == uid;\n    }\n  }\n}\n";
    const NOTIFY_SCRIPT = "// Bright Minds: tells your phone when a student sends homework, or someone signs up or writes to you.\n// Runs in your own Google account, once a minute. Keep it private: it holds the password that sends notifications.\nfunction start() {\n  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });\n  ScriptApp.newTrigger(\"check\").timeBased().everyMinutes(1).create();\n  check();\n  Logger.log(\"Done. You can close this page.\");\n}\nvar KEY = __KEY__;\nvar BASE = \"https://firestore.googleapis.com/v1/projects/__PROJECT__/databases/(default)/documents\";\n\nfunction check() {\n  var lock = LockService.getScriptLock();\n  if (!lock.tryLock(1000)) return;\n  var props = PropertiesService.getScriptProperties(), now = Date.now();\n  /* two hours back each time: a phone's clock can be off. After a failure it looks further back, up to three days. */\n  var last = Number(props.getProperty(\"last\")) || now;\n  var since = new Date(Math.max(last - 2 * 3600e3, now - 3 * 864e5)).toISOString();\n  var rows = UrlFetchApp.fetchAll([\"answers\", \"voice\", \"signups\"].map(function (c) { return ask(c, \"at\", \"GREATER_THAN\", since); })).map(read);\n  var fresh = function (d) { return !flag(d, \"heard\") && !flag(d, \"done\") && !flag(d, \"told\"); };\n  var work = rows[0].concat(rows[1]).filter(fresh), people = rows[2].filter(fresh), ok = true, phones = null;\n  if (work.length || people.length) phones = read(UrlFetchApp.fetchAll([ask(\"push\", \"sid\", \"EQUAL\", \"teacher\")])[0]).filter(function (p) { return str(p, \"token\"); });\n  if (phones && phones.length) {\n    people.forEach(function (d) {\n      var id = idOf(d), msg = id.indexOf(\"msg-\") === 0, age = str(d, \"age\");\n      ok = tell(phones, [d], { title: (msg ? \"New message: \" : \"New sign-up: \") + str(d, \"name\") + (age ? \", \" + age : \"\"), body: msg ? \"Tap to read it and see the phone number.\" : \"Tap to see the phone number and best times.\", tag: \"su-\" + id, lang: \"en\", open: \"signups\" }) && ok;\n    });\n    var by = {};\n    work.forEach(function (d) { (by[str(d, \"sid\")] = by[str(d, \"sid\")] || []).push(d); });\n    Object.keys(by).forEach(function (sid) {\n      var list = by[sid], titles = list.map(function (d) { return str(d, \"title\"); }).filter(function (t, k, all) { return t && all.indexOf(t) === k; });\n      ok = tell(phones, list, { title: (str(list[0], \"name\") || \"A student\") + \" sent homework\", body: titles.join(\", \").slice(0, 200), tag: \"ans-\" + sid + \"-\" + idOf(list[0]), lang: \"en\", open: \"answers\" }) && ok;\n    });\n  }\n  if (ok) props.setProperty(\"last\", String(now));\n  /* lets the app show that this is running */\n  if (now - (Number(props.getProperty(\"shown\")) || 0) > 9 * 60e3) {\n    send(BASE + \"/push/google\", \"patch\", { fields: { sid: { stringValue: \"google\" }, at: { stringValue: new Date(now).toISOString() } } });\n    props.setProperty(\"shown\", String(now));\n  }\n  lock.releaseLock();\n}\n\nfunction tell(phones, list, data) {\n  var sent = 0;\n  phones.forEach(function (p) {\n    var r = send(\"https://fcm.googleapis.com/v1/projects/__PROJECT__/messages:send\", \"post\", { message: { token: str(p, \"token\"), data: data, webpush: { headers: { Urgency: \"high\", TTL: \"259200\" } } } });\n    if (r === 200) sent++;\n    if (r === 404) send(BASE + \"/push/\" + idOf(p), \"delete\"); // the app was removed from that phone\n  });\n  if (sent) list.forEach(function (d) { send(BASE + \"/\" + d.name.split(\"/documents/\")[1] + \"?updateMask.fieldPaths=told&currentDocument.exists=true\", \"patch\", { fields: { told: { booleanValue: true } } }); });\n  return sent > 0;\n}\nfunction str(d, k) { return ((d.fields || {})[k] || {}).stringValue || \"\"; }\nfunction flag(d, k) { return !!((d.fields || {})[k] || {}).booleanValue; }\nfunction idOf(d) { return d.name.split(\"/\").pop(); }\nfunction read(r) {\n  if (r.getResponseCode() !== 200) throw new Error(\"The database answered \" + r.getResponseCode());\n  return JSON.parse(r.getContentText()).map(function (x) { return x.document; }).filter(Boolean);\n}\nfunction ask(from, field, op, value) {\n  return { url: BASE + \":runQuery\", method: \"post\", contentType: \"application/json\", headers: { Authorization: \"Bearer \" + pass() }, muteHttpExceptions: true,\n    payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: from }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: { stringValue: value } } } } }) };\n}\nfunction send(url, method, body) {\n  var o = { method: method, contentType: \"application/json\", headers: { Authorization: \"Bearer \" + pass() }, muteHttpExceptions: true };\n  if (body) o.payload = JSON.stringify(body);\n  return UrlFetchApp.fetch(url, o).getResponseCode();\n}\nfunction pass() {\n  var cache = CacheService.getScriptCache(), had = cache.get(\"pass\");\n  if (had) return had;\n  var enc = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, \"\"); };\n  var now = Math.floor(Date.now() / 1000), url = \"https://oauth2.googleapis.com/token\";\n  var head = enc(JSON.stringify({ alg: \"RS256\", typ: \"JWT\" })) + \".\" + enc(JSON.stringify({ iss: KEY.email, scope: \"https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging\", aud: url, iat: now - 30, exp: now + 3000 }));\n  var r = UrlFetchApp.fetch(url, { method: \"post\", payload: { grant_type: \"urn:ietf:params:oauth:grant-type:jwt-bearer\", assertion: head + \".\" + enc(Utilities.computeRsaSha256Signature(head, KEY.key)) } });\n  var got = JSON.parse(r.getContentText()).access_token;\n  cache.put(\"pass\", got, 2400);\n  return got;\n}\n";
    const PUSH_SDK = "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js";
    const pushOk = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const pushState = () => { const p = ls.get("bm:push", {}) || {}; return { id: p.id || "", on: p.on || {} }; };
    let pushSdk = null;
    const loadPushSdk = () => {
        if (firebase.messaging)
            return Promise.resolve();
        if (!pushSdk)
            pushSdk = new Promise((ok, no) => {
                const x = document.createElement("script");
                x.src = PUSH_SDK;
                x.onload = ok;
                x.onerror = () => { pushSdk = null; x.remove(); no(new Error("offline")); };
                document.head.appendChild(x);
            });
        return pushSdk;
    };
    async function pushToken() {
        await loadPushSdk();
        await navigator.serviceWorker.register("sw.js");
        const reg = await navigator.serviceWorker.ready;
        return firebase.messaging().getToken({ serviceWorkerRegistration: reg });
    }
    /* one record per student on each phone, so brothers and sisters who share a phone each get theirs */
    async function pushSave(who, lang) {
        const token = await pushToken();
        const s = pushState();
        const id = s.id || Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
        await FB.db.doc(`push/${id}-${who.id}`).set({ sid: who.id, code: who.code, token, lang, at: new Date().toISOString() });
        ls.set("bm:push", { id, on: Object.assign(Object.assign({}, s.on), { [who.id]: todayISO() }) });
        return token;
    }
    async function pushStop(who) {
        const s = pushState();
        await FB.db.doc(`push/${s.id}-${who.id}`).delete();
        const on = Object.assign({}, s.on);
        delete on[who.id];
        ls.set("bm:push", { id: s.id, on });
    }
    /* a slow or offline phone must not leave the button waiting for ever */
    const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
    function NotifyCard({ me, always }) {
        const { t, lang } = useT();
        const [on, setOn] = useState(() => !!pushState().on[me.id]);
        const [busy, setBusy] = useState(false);
        const [msg, setMsg] = useState("");
        const can = pushOk() && (isHomeScreenApp() || deviceKind() === "android");
        const who = { id: me.id, code: me.code };
        useEffect(() => {
            if (!can || !on || Notification.permission !== "granted" || pushState().on[me.id] === todayISO())
                return;
            pushSave(who, lang).catch(() => { });
        }, []);
        if (!can || !me.code)
            return null;
        const denied = Notification.permission === "denied";
        const live = on && Notification.permission === "granted";
        const start = async () => {
            setMsg("");
            const asked = Notification.requestPermission(); // straight from the tap, or iPhones refuse
            setBusy(true);
            try {
                if ((await asked) !== "granted") {
                    setMsg(t("notifNo"));
                    return;
                }
                await within(pushSave(who, lang), 25000);
                setOn(true);
            }
            catch (e) {
                setMsg(t("notifFail"));
            }
            finally {
                setBusy(false);
            }
        };
        const stop = async () => {
            setBusy(true);
            setMsg("");
            try {
                await within(pushStop(who), 10000);
                setOn(false);
            }
            catch (e) {
                setMsg(t("notifFail"));
            }
            finally {
                setBusy(false);
            }
        };
        if (live)
            return always ? React.createElement("p", { className: "notif-on" },
                React.createElement("span", { "aria-hidden": "true" }, "\uD83D\uDD14"),
                t("notifOn"),
                React.createElement("button", { className: "link", onClick: stop, disabled: busy }, t("notifStop")),
                msg && React.createElement("span", { className: "hint" }, msg)) : null;
        return (React.createElement("div", { className: "install-card notif-card" },
            React.createElement("span", { className: "notif-bell", "aria-hidden": "true" }, "\uD83D\uDD14"),
            React.createElement("div", { className: "install-text" },
                React.createElement("p", { className: "install-card-title" }, t("notifTitle")),
                React.createElement("p", { className: "hint" }, denied ? t("notifNo") : t("notifText")),
                !denied && React.createElement("div", { className: "pay-actions" },
                    React.createElement("button", { className: "btn sm", onClick: start, disabled: busy }, busy ? t("notifWait") : t("notifGo"))),
                msg && !denied && React.createElement("p", { className: "hint", role: "status" }, msg))));
    }
    let micLive = null; // the recorder in use: the app never updates itself over a recording
    const b64url = (v) => btoa(typeof v === "string" ? v : String.fromCharCode(...new Uint8Array(v))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    let pushPass = null; // Google's one-hour pass for sending, kept in memory only
    async function pushAccess(key, scope = "https://www.googleapis.com/auth/firebase.messaging") {
        if (pushPass && pushPass.email === key.email && pushPass.scope === scope && pushPass.till > Date.now())
            return pushPass.token;
        const der = Uint8Array.from(atob(key.key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
        const k = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
        const now = Math.floor(Date.now() / 1000), url = "https://oauth2.googleapis.com/token";
        const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64url(JSON.stringify({ iss: key.email, scope, aud: url, iat: now - 30, exp: now + 3500 }));
        const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, new TextEncoder().encode(head));
        const res = await fetch(url, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + b64url(sig) }) });
        if (!res.ok)
            throw new Error("key");
        const d = await res.json();
        pushPass = { email: key.email, scope, token: d.access_token, till: Date.now() + 50 * 60000 };
        return d.access_token;
    }
    /* list: [{ ref, token, data }]. Returns how many were sent; phones that removed the app are forgotten. */
    async function pushSend(key, list) {
        const pass = await pushAccess(key);
        const ok = await Promise.all(list.map(async (x) => {
            try {
                const res = await fetch(`https://fcm.googleapis.com/v1/projects/${CONFIG.firebase.projectId}/messages:send`, {
                    method: "POST", headers: { authorization: "Bearer " + pass, "content-type": "application/json" },
                    body: JSON.stringify({ message: { token: x.token, data: x.data, webpush: { headers: { Urgency: "high", TTL: "259200" } } } }),
                });
                if (res.status === 404)
                    x.ref.delete().catch(() => { });
                return res.ok ? x : null;
            }
            catch (e) {
                return null;
            }
        }));
        return ok.filter(Boolean);
    }
    /* homework students haven't been told about: a new lesson with homework, or homework added to a lesson that had none */
    const newHomework = (before, after) => after.filter((l) => {
        if (!String(l.homework || "").trim() || (l.due && l.due < todayISO()))
            return false;
        const old = before.find((x) => x.id === l.id);
        return !old || !String(old.homework || "").trim();
    });
    async function notifyHomework(userId, lessons, roster) {
        const [k, qs] = await Promise.all([FB.db.doc(`data/users/${userId}/push`).get(), FB.db.collection("push").get()]);
        if (!k.exists)
            return null;
        const list = [];
        lessons.forEach((l) => qs.docs.forEach((d) => {
            const p = d.data(), r = roster.find((x) => x.id === p.sid);
            if (!r || !p.token || !givenTo(l, r))
                return;
            const T = STR[p.lang === "fr" ? "fr" : "en"];
            list.push({ ref: d.ref, sid: p.sid, token: p.token, data: { title: T.notifNew(r.name), body: l.title + (l.due ? " · " + T.notifDue(fmtDate(l.due, p.lang)) : ""), tag: "hw-" + l.id + "-" + p.sid, lang: p.lang } });
        }));
        return new Set((list.length ? await pushSend(k.data(), list) : []).map((x) => x.sid)).size;
    }
    /* tells one student's phones about the teacher's reply. null: notifications aren't set up; 0: none of their phones has them on */
    async function notifyReply(userId, v, reply) {
        const [k, qs] = await Promise.all([FB.db.doc(`data/users/${userId}/push`).get(), FB.db.collection("push").where("sid", "==", v.sid).get()]);
        if (!k.exists)
            return null;
        const list = qs.docs.filter((d) => d.data().token).map((d) => {
            const p = d.data(), T = STR[p.lang === "fr" ? "fr" : "en"];
            return { ref: d.ref, token: p.token, data: { title: T.notifReply(v.name), body: ["★".repeat(reply.stars), v.title].filter(Boolean).join(" · "), tag: "re-" + v.id, lang: p.lang === "fr" ? "fr" : "en" } };
        });
        return list.length ? (await pushSend(k.data(), list)).length : 0;
    }
    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        }
        catch (e) {
            const box = document.createElement("textarea");
            box.value = text;
            box.readOnly = true;
            box.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
            document.body.appendChild(box);
            box.focus();
            box.setSelectionRange(0, text.length);
            let ok = false;
            try {
                ok = document.execCommand("copy");
            }
            catch (x) {
                ok = false;
            }
            box.remove();
            return ok;
        }
    }
    const rulesFor = (user) => DB_RULES.replace(/^\/\/.*\n/gm, "").replace("['TEACHER_GOOGLE_ADDRESS']", () => "['" + String((user && user.email) || "").toLowerCase() + "']");
    /* On Today, only while the database's rules are older than the app: the teacher pastes the new ones once.
       It looks at the newest collection; when a change adds another, look at that one instead and change the sentence. */
    /* Publishes this version's Firestore rules with the key the teacher saved for notifications: one tap instead of pasting them. */
    async function publishRules(key, rules) {
        const pass = await pushAccess(key, "https://www.googleapis.com/auth/firebase"), project = "projects/" + CONFIG.firebase.projectId;
        const call = async (path, method, body) => {
            const res = await fetch(`https://firebaserules.googleapis.com/v1/${path}`, { method, headers: { authorization: "Bearer " + pass, "content-type": "application/json" }, body: JSON.stringify(body) });
            if (!res.ok)
                throw new Error("rules " + res.status);
            return res.json();
        };
        const set = await call(project + "/rulesets", "POST", { source: { files: [{ name: "firestore.rules", content: rules }] } });
        await call(project + "/releases/cloud.firestore", "PATCH", { release: { name: project + "/releases/cloud.firestore", rulesetName: set.name } });
    }
    function RulesUpdate({ user, flash }) {
        const [need, setNeed] = useState(false);
        const [copied, setCopied] = useState(false);
        const [err, setErr] = useState("");
        const look = () => FB.db.collection("signups").limit(1).get({ source: "server" }).then(() => false, (e) => e.code === "permission-denied");
        const [key, setKey] = useState(null); // with the notifications key saved, one tap is enough
        const [busy, setBusy] = useState(false);
        useEffect(() => {
            let on = true;
            look().then((x) => { if (!on || !x)
                return; setNeed(true); FB.db.doc(`data/users/${user.uid}/push`).get().then((d) => on && d.exists && setKey(d.data()), () => { }); });
            return () => { on = false; };
        }, []);
        if (!need)
            return null;
        const done = () => { setNeed(false); flash("Done. Sign-ups and messages now come to your app."); };
        const auto = async () => {
            setBusy(true);
            setErr("");
            try {
                await within(publishRules(key, rulesFor(user)), 30000);
                for (let k = 0; k < 24; k++) {
                    if (!(await look())) {
                        done();
                        return;
                    }
                    await new Promise((go) => setTimeout(go, 4000));
                } // it takes up to a minute to count
                setErr("Almost there. Close Bright Minds and open it again in a few minutes.");
            }
            catch (e) {
                setKey(null);
                setErr("One tap didn't work this time, so here is the longer way.");
            }
            setBusy(false);
        };
        const copy = async () => { setErr(""); const ok = await copyText(rulesFor(user)); setCopied(ok); if (!ok)
            setErr("Your phone didn't let me copy. Close Bright Minds, open it again, and try once more."); };
        const check = async () => {
            setErr("");
            if (await look()) {
                setErr("Not yet. If you tapped Publish, wait a minute and tap here again.");
                return;
            }
            done();
        };
        return (React.createElement("div", { className: "one-step" },
            React.createElement("p", { className: "one-step-n" }, "Get sign-ups and messages in your app"),
            key ? (React.createElement(React.Fragment, null,
                React.createElement("p", null, "Until you turn this on, they only reach you by WhatsApp."),
                React.createElement("button", { className: "btn", onClick: auto, disabled: busy }, busy ? "Turning on, about a minute..." : "Turn on"))) : !copied ? (React.createElement(React.Fragment, null,
                React.createElement("p", null, "One time only, about a minute. First, copy the new rules."),
                React.createElement("button", { className: "btn", onClick: copy }, "Copy"))) : (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "copied-ok", role: "status" },
                    React.createElement(Icon, { name: "check", size: 18 }),
                    "Copied"),
                React.createElement("p", null,
                    "Open the page. Delete everything in the big box, paste, then tap ",
                    React.createElement("strong", null, "Publish"),
                    "."),
                React.createElement("a", { className: "btn", href: "https://console.firebase.google.com/project/" + CONFIG.firebase.projectId + "/firestore/rules", target: "_blank", rel: "noopener noreferrer" }, "Open the page"),
                React.createElement("button", { className: "btn ghost sm", onClick: check }, "I tapped Publish"),
                React.createElement("button", { className: "btn ghost sm", onClick: copy }, "Copy again"))),
            err && React.createElement("p", { className: "err", role: "alert" }, err)));
    }
    /* The other way round, a student's answer to the teacher's phone: students can't hold the sending key, so a small job on GitHub
       (.github/workflows/homework-alert.yml) looks every few minutes. This turns it on for this phone and gives the key to GitHub. */
    const TEACHER_PHONE = { id: "teacher", code: "" };
    const REPO_SECRET = "https://github.com/brightmindsci/brightmindsci.github.io/settings/secrets/actions/new";
    /* GitHub starts the job hours late at times (found on 28 Dec 2026), so the teacher can run the same check once a minute in their own
       Google account: src/notify-script.js, copied with the key in it. The GitHub job stays as the backup; both mark what they told. */
    function FastAlerts({ password, google, onChange }) {
        const [copied, setCopied] = useState(false);
        const [waiting, setWaiting] = useState(false);
        const [err, setErr] = useState("");
        const again = useRef(onChange);
        again.current = onChange;
        const seen = google ? new Date(google) : null, runs = !!seen && Date.now() - seen < 40 * 60000;
        useEffect(() => { if (!waiting || runs)
            return undefined; const id = setInterval(() => again.current(), 15000); return () => clearInterval(id); }, [waiting, runs]);
        if (runs)
            return React.createElement("p", { className: "note" },
                "\u26A1 Fast alerts are on: about a minute. Last check: ",
                React.createElement("strong", null, seen.toTimeString().slice(0, 5)));
        const copy = async () => {
            setErr("");
            const ok = await copyText(NOTIFY_SCRIPT.replace(/__PROJECT__/g, CONFIG.firebase.projectId).replace("__KEY__", () => password));
            setCopied(ok);
            if (!ok)
                setErr("Your phone didn't let me copy. Close Bright Minds, open it again, and tap Copy once more.");
        };
        return (React.createElement("div", { className: "one-step" },
            React.createElement("p", { className: "one-step-n" }, seen ? "Fast alerts stopped. Turn them on again" : "Get alerts in about a minute"),
            !copied ? (React.createElement(React.Fragment, null,
                React.createElement("p", null, "One time only, about 3 minutes, easier on a computer. First, copy the code."),
                React.createElement("button", { className: "btn", onClick: copy, disabled: !password }, password ? "Copy" : "Loading..."))) : waiting ? (React.createElement(React.Fragment, null,
                React.createElement("p", null, "Waiting for the first check..."),
                React.createElement("button", { className: "btn ghost sm", onClick: () => setWaiting(false) }, "Show the steps again"))) : (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "copied-ok", role: "status" },
                    React.createElement(Icon, { name: "check", size: 18 }),
                    "Copied"),
                React.createElement("ol", { className: "fast-steps" },
                    React.createElement("li", null, "Open the page below. Delete everything in the big box, then paste."),
                    React.createElement("li", null,
                        "Tap the ",
                        React.createElement("strong", null, "Save"),
                        " picture \uD83D\uDCBE, then ",
                        React.createElement("strong", null, "Run"),
                        " \u25B6."),
                    React.createElement("li", null,
                        "Tap ",
                        React.createElement("strong", null, "Review permissions"),
                        " and pick your Google account."),
                    React.createElement("li", null,
                        "Google says it doesn't know this app, because it's your own. Tap ",
                        React.createElement("strong", null, "Advanced"),
                        ", then ",
                        React.createElement("strong", null, "Go to Untitled project"),
                        ", then ",
                        React.createElement("strong", null, "Allow"),
                        ".")),
                React.createElement("a", { className: "btn", href: "https://script.google.com/home/projects/create", target: "_blank", rel: "noopener noreferrer" }, "Open the page"),
                React.createElement("button", { className: "btn ghost sm", onClick: () => setWaiting(true) }, "I did it"),
                React.createElement("button", { className: "btn ghost sm", onClick: copy }, "Copy again"),
                React.createElement("p", { className: "hint" }, "Don't paste this code anywhere else: it holds your password for notifications."))),
            err && React.createElement("p", { className: "err", role: "alert" }, err)));
    }
    function AnswerAlerts({ keyDoc, robot, google, onChange, flash }) {
        const [on, setOn] = useState(() => !!pushState().on.teacher);
        const [key, setKey] = useState("");
        const [busy, setBusy] = useState(false);
        const [err, setErr] = useState("");
        useEffect(() => { keyDoc.get().then((d) => { const k = d.exists ? d.data() : null; if (k)
            setKey(JSON.stringify({ email: k.email, key: k.key })); }, () => { }); }, []);
        const live = on && pushOk() && Notification.permission === "granted";
        useEffect(() => { if (live && pushState().on.teacher !== todayISO())
            pushSave(TEACHER_PHONE, "en").catch(() => { }); }, []);
        const start = async () => {
            setErr("");
            if (!pushOk()) {
                setErr("This browser can't show notifications. On an iPhone, open Bright Minds from your home screen first.");
                return;
            }
            const asked = Notification.requestPermission();
            setBusy(true);
            try {
                if ((await asked) !== "granted") {
                    setErr("Your phone is blocking notifications for Bright Minds. Allow them in its settings.");
                    return;
                }
                await within(pushSave(TEACHER_PHONE, "en"), 25000);
                setOn(true);
                onChange();
            }
            catch (x) {
                setErr("That didn't work. Check your connection and try again.");
            }
            finally {
                setBusy(false);
            }
        };
        const stop = async () => {
            setBusy(true);
            setErr("");
            try {
                await within(pushStop(TEACHER_PHONE), 10000);
                setOn(false);
                onChange();
                flash("Off for this phone.");
            }
            catch (x) {
                setErr("That didn't work. Check your connection and try again.");
            }
            finally {
                setBusy(false);
            }
        };
        const seen = robot ? new Date(robot) : null;
        const [sent, setSent] = useState(false); // they say the key is saved on GitHub: look for the first check
        const again = useRef(onChange);
        again.current = onChange;
        useEffect(() => { if (!sent || seen)
            return undefined; const id = setInterval(() => again.current(), 60000); return () => clearInterval(id); }, [sent, !!seen]);
        /* copying and opening GitHub are two taps: on an iPhone, a page opened by the same tap stopped the copy */
        const [copied, setCopied] = useState(false);
        const copyKey = async () => {
            setErr("");
            const ok = await copyText(key);
            setCopied(ok);
            if (!ok)
                setErr("Your phone didn't let me copy. Close Bright Minds, open it again, and tap Copy once more.");
        };
        return (React.createElement("div", { className: "ans-alerts" },
            React.createElement("p", { className: "sub-h", style: { marginTop: 18 } }, "When a student sends homework or someone signs up"),
            live && seen ? (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "note" },
                    "On for this phone. You get a notification after a student sends an answer or someone signs up.",
                    google ? "" : " It can take several hours.",
                    " Last check: ",
                    React.createElement("strong", null,
                        fmtDate(isoOf(seen)),
                        ", ",
                        seen.toTimeString().slice(0, 5))),
                React.createElement(FastAlerts, { password: key, google: google, onChange: onChange }))) : !live ? (React.createElement("div", { className: "one-step" },
                React.createElement("p", { className: "one-step-n" }, seen ? "One tap" : "Step 1 of 2"),
                React.createElement("p", null, "Get a notification on this phone when a student sends homework or someone signs up."),
                React.createElement("button", { className: "btn", onClick: start, disabled: busy }, busy ? "Turning on..." : "Turn on"))) : sent ? (React.createElement("div", { className: "one-step" },
                React.createElement("p", { className: "one-step-n" }, "Almost there"),
                React.createElement("p", null, "Waiting for the first check. It can take a few hours, and you can close the app."),
                React.createElement("button", { className: "btn ghost sm", onClick: () => setSent(false) }, "Show step 2 again"))) : (React.createElement("div", { className: "one-step" },
                React.createElement("p", { className: "one-step-n" }, "Step 2 of 2"),
                !copied ? (React.createElement(React.Fragment, null,
                    React.createElement("p", null, "First, copy the password."),
                    React.createElement("button", { className: "btn", onClick: copyKey, disabled: !key }, key ? "Copy" : "Loading..."))) : (React.createElement(React.Fragment, null,
                    React.createElement("p", { className: "copied-ok", role: "status" },
                        React.createElement(Icon, { name: "check", size: 18 }),
                        "Copied"),
                    React.createElement("p", null, "Now open the page and fill it in exactly like this:"),
                    React.createElement("div", { className: "gh-pic", "aria-hidden": "true" },
                        React.createElement("span", null, "Name"),
                        React.createElement("b", null, "HOMEWORK"),
                        React.createElement("span", null, "Secret"),
                        React.createElement("b", { className: "tall" }, "hold your finger here, then Paste"),
                        React.createElement("i", null, "Add secret")),
                    React.createElement("a", { className: "btn", href: REPO_SECRET, target: "_blank", rel: "noopener noreferrer" }, "Open the page"),
                    React.createElement("button", { className: "btn ghost sm", onClick: copyKey }, "Copy again"))),
                copied && React.createElement("button", { className: "btn ghost sm", onClick: () => setSent(true) }, "I tapped Add secret"),
                copied && React.createElement("p", { className: "hint" }, "The page is GitHub, where your site is kept. If it asks you to sign in, do that, then come back and tap Open the page again. Don't paste this password anywhere else."))),
            live && React.createElement("button", { className: "link", onClick: stop, disabled: busy }, "Stop on this phone"),
            err && React.createElement("p", { className: "err", role: "alert" }, err)));
    }
    /* Business, Settings: the teacher turns notifications on once */
    function NotifySetup({ userId, user, settings, saveSettings, flash }) {
        const [phones, setPhones] = useState(null); // null while checking, false when the rules are not in place yet
        const [hasKey, setHasKey] = useState(null);
        const [busy, setBusy] = useState(false);
        const [err, setErr] = useState("");
        const [n, setN] = useState(0);
        const project = CONFIG.firebase.projectId, cons = "https://console.firebase.google.com/project/" + project;
        const keyDoc = FB.db.doc(`data/users/${userId}/push`);
        useEffect(() => {
            let on = true;
            FB.db.collection("push").get({ source: "server" }).then((q) => on && setPhones(q.docs.map((d) => d.data())), (e) => on && setPhones(e.code === "permission-denied" ? false : "offline"));
            keyDoc.get().then((d) => on && setHasKey(d.exists), () => on && setHasKey(false));
            return () => { on = false; };
        }, [n]);
        const rules = rulesFor(user);
        const pick = async (e) => {
            const f = e.target.files && e.target.files[0];
            e.target.value = "";
            if (!f)
                return;
            setErr("");
            setBusy(true);
            try {
                let j;
                try {
                    j = JSON.parse(await f.text());
                }
                catch (x) {
                    j = {};
                }
                if (!j.private_key || !j.client_email || j.project_id !== project) {
                    setErr("That isn't the right file. Choose the one Firebase just downloaded; its name starts with " + project + ".");
                    return;
                }
                const key = { email: j.client_email, key: j.private_key };
                await pushAccess(key);
                await keyDoc.set(key);
                setHasKey(true);
                saveSettings(Object.assign(Object.assign({}, settings), { push: true }));
                flash("Homework notifications are on.");
            }
            catch (x) {
                setErr("Google didn't accept that file, or the connection dropped. Try again.");
            }
            finally {
                setBusy(false);
            }
        };
        const tryIt = async () => {
            setErr("");
            if (!pushOk()) {
                setErr("This browser can't show notifications. On an iPhone, open Bright Minds from your home screen first.");
                return;
            }
            const asked = Notification.requestPermission();
            setBusy(true);
            try {
                if ((await asked) !== "granted") {
                    setErr("Your phone is blocking notifications for Bright Minds. Allow them in its settings.");
                    return;
                }
                const token = await within(pushToken(), 25000);
                const k = await keyDoc.get();
                const sent = await pushSend(k.data(), [{ token, ref: { delete: () => Promise.resolve() }, data: { title: "New homework", body: "This is what your students will see.", tag: "try", lang: "en" } }]);
                if (sent.length)
                    flash("Sent. It should appear in a few seconds.");
                else
                    setErr("It didn't go through. Try again in a minute.");
            }
            catch (x) {
                setErr("It didn't go through. Check your connection and try again.");
            }
            finally {
                setBusy(false);
            }
        };
        const off = async () => {
            saveSettings(Object.assign(Object.assign({}, settings), { push: false }));
            try {
                await keyDoc.delete();
                setHasKey(false);
                flash("Homework notifications are off.");
            }
            catch (x) {
                setErr("That didn't save. Try again.");
            }
        };
        const ready = Array.isArray(phones) && hasKey && settings.push;
        return (React.createElement("div", { className: "notif-setup" },
            React.createElement("p", { className: "sub-h", style: { marginTop: 24 } }, "Homework notifications"),
            phones === null || hasKey === null ? React.createElement("p", { className: "hint" }, "Checking...") : phones === "offline" ? React.createElement("p", { className: "hint" }, "You're offline. Open this page again with a connection.") : ready ? (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "note" },
                    "On. When you add homework or reply to an answer, students who turned notifications on get one on their phone. Students with them on: ",
                    React.createElement("strong", null, new Set(phones.map((p) => p.sid).filter((x) => !["teacher", "robot", "google"].includes(x))).size)),
                React.createElement("div", { className: "pay-actions" },
                    React.createElement("button", { className: "btn sm", onClick: tryIt, disabled: busy }, "Try it on this phone"),
                    React.createElement("button", { className: "btn ghost sm", onClick: off, disabled: busy }, "Turn off")),
                React.createElement(AnswerAlerts, { keyDoc: keyDoc, robot: (phones.find((p) => p.sid === "robot") || {}).at, google: (phones.find((p) => p.sid === "google") || {}).at, onChange: () => setN(n + 1), flash: flash }))) : (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Set up once, about 5 minutes. Then students get a notification when you add homework or reply."),
                React.createElement("ol", { className: "install-steps" },
                    React.createElement("li", null,
                        React.createElement("span", { className: "step-n", "aria-hidden": "true" }, phones === false ? 1 : "✓"),
                        React.createElement("div", null, phones === false ? (React.createElement(React.Fragment, null,
                            React.createElement("p", null,
                                "Copy the rules. Open Firebase, delete everything in the box, paste, then tap ",
                                React.createElement("strong", null, "Publish"),
                                "."),
                            React.createElement("div", { className: "pay-actions" },
                                React.createElement(CopyButton, { text: rules, label: "Copy the rules", caption: "Copy the rules" }),
                                React.createElement("a", { className: "btn ghost sm", href: cons + "/firestore/rules", target: "_blank", rel: "noopener noreferrer" }, "Open Firebase rules"),
                                React.createElement("button", { className: "btn ghost sm", onClick: () => { setPhones(null); setN(n + 1); } }, "I published them")),
                            React.createElement("p", { className: "hint" }, "New rules can take a minute to start working."))) : React.createElement("p", null, "Rules are in place."))),
                    React.createElement("li", null,
                        React.createElement("span", { className: "step-n", "aria-hidden": "true" }, "2"),
                        React.createElement("div", null,
                            React.createElement("p", null,
                                "Open the key page, tap ",
                                React.createElement("strong", null, "Generate new private key"),
                                ", then ",
                                React.createElement("strong", null, "Generate key"),
                                ". A file downloads."),
                            React.createElement("div", { className: "pay-actions" },
                                React.createElement("a", { className: "btn ghost sm", href: cons + "/settings/serviceaccounts/adminsdk", target: "_blank", rel: "noopener noreferrer" }, "Open the key page")))),
                    React.createElement("li", null,
                        React.createElement("span", { className: "step-n", "aria-hidden": "true" }, "3"),
                        React.createElement("div", null,
                            React.createElement("p", null, "Choose that file here, then delete it from your phone. Never send it to anyone: it opens your whole database."),
                            React.createElement("input", { id: "push-key", type: "file", accept: ".json,application/json", onChange: pick, disabled: busy || phones === false, "aria-label": "Choose the key file" })))))),
            err && React.createElement("p", { className: "err", role: "alert" }, err)));
    }
    const openInstall = () => { window.location.hash = "#install"; window.scrollTo(0, 0); };
    function InstallGuide() {
        const { t } = useT();
        const [os, setOs] = useState(() => (deviceKind() === "android" ? "android" : "ios"));
        const ip = useInstallPrompt();
        const steps = t(os === "ios" ? "iosSteps" : "androidSteps", SITE_HOST);
        return (React.createElement(React.Fragment, null,
            React.createElement("p", { className: "day-name" }, t("installWhich")),
            React.createElement("div", { className: "seg install-seg" },
                React.createElement("button", { "aria-pressed": os === "ios", onClick: () => setOs("ios") }, t("installIphone")),
                React.createElement("button", { "aria-pressed": os === "android", onClick: () => setOs("android") }, t("installAndroid"))),
            os === "android" && ip.can && (React.createElement("div", { className: "lib-use" },
                React.createElement("button", { className: "btn", onClick: ip.run }, t("installNow")),
                React.createElement("p", { className: "hint" }, t("installOr")))),
            React.createElement("ol", { className: "install-steps" }, steps.map((step, k) => React.createElement("li", { key: os + k },
                React.createElement("span", { className: "step-n", "aria-hidden": "true" }, k + 1),
                React.createElement("span", null, mdInline(step, os + k))))),
            React.createElement("p", { className: "note" }, t("installAfter"))));
    }
    function InstallPage({ onBack, onLang }) {
        const { t } = useT();
        const link = SITE_URL + "#install";
        return (React.createElement("div", { className: "welcome" },
            React.createElement("div", { className: "welcome-lang between" },
                React.createElement("button", { className: "link", onClick: onBack }, t("back")),
                React.createElement("button", { className: "link", onClick: onLang, "aria-label": t("otherLangName") }, t("otherLang"))),
            React.createElement("img", { src: "icon-192.png?v=2", alt: "", width: "64", height: "64", className: "install-icon big" }),
            React.createElement("h1", { className: "install-h" }, t("installTitle")),
            isHomeScreenApp() ? React.createElement("p", { className: "note" }, t("installDone")) : React.createElement("p", { className: "hint" }, t("installLead")),
            React.createElement(InstallGuide, null),
            React.createElement("div", { className: "day-block" },
                React.createElement("p", { className: "day-name" }, t("installShare")),
                React.createElement("p", { className: "install-link" }, link),
                React.createElement("div", { className: "pay-actions" },
                    React.createElement("a", { className: "btn sm", href: "https://wa.me/?text=" + encodeURIComponent(t("installWaText", link)), target: "_blank", rel: "noopener noreferrer" },
                        React.createElement(Icon, { name: "chat", size: 16 }),
                        t("installWa")),
                    React.createElement(CopyButton, { text: link, label: t("installCopy"), caption: t("installCopy") })))));
    }
    function InstallCard({ onHide }) {
        const { t } = useT();
        const ip = useInstallPrompt();
        if (isHomeScreenApp())
            return null;
        return (React.createElement("div", { className: "install-card" },
            React.createElement("img", { src: "icon-192.png?v=2", alt: "", width: "44", height: "44", className: "install-icon" }),
            React.createElement("div", { className: "install-text" },
                React.createElement("p", { className: "install-card-title" }, t("installTitle")),
                React.createElement("p", { className: "hint" }, t("installLead")),
                React.createElement("div", { className: "pay-actions" },
                    ip.can ? React.createElement("button", { className: "btn sm", onClick: ip.run }, t("installNow")) : React.createElement("button", { className: "btn sm", onClick: openInstall }, t("installShow")),
                    ip.can && React.createElement("button", { className: "btn ghost sm", onClick: openInstall }, t("installShow")),
                    onHide && React.createElement("button", { className: "btn ghost sm", onClick: onHide }, t("installNotNow"))))));
    }
    function Welcome({ canTeach, signedIn, notTeacher, onStudent, onTeacher, onSignIn, onSignOut, onLang, onJoin }) {
        const { t, lang } = useT();
        const [code, setCode] = useState("");
        const [err, setErr] = useState("");
        const [busy, setBusy] = useState(false);
        const open = async () => {
            if (code.length !== CODE_LEN && !/^\d{4}$/.test(code)) {
                setErr(t("codeShort"));
                return;
            }
            setBusy(true);
            setErr("");
            try {
                const s = await FB.db.doc("students/" + code).get();
                if (s.exists && isStudentRecord(s.data()))
                    onStudent(Object.assign(Object.assign({}, s.data()), { code }));
                else
                    setErr(t("codeWrong"));
            }
            catch (e) {
                setErr(t("codeOffline"));
            }
            setBusy(false);
        };
        return (React.createElement("div", { className: "welcome" },
            React.createElement("div", { className: "welcome-lang" },
                React.createElement("button", { className: "link", onClick: onLang, "aria-label": t("otherLangName") }, t("otherLang")),
                React.createElement(ThemeButton, { lang: lang })),
            React.createElement("div", { className: "panel rings welcome-page" },
                React.createElement("h1", { className: "welcome-title" }, "Bright Minds"),
                React.createElement("p", { className: "welcome-sub" }, t("tagline"))),
            React.createElement("h2", { className: "h" }, t("enterCode")),
            React.createElement("p", { className: "hint" }, t("codeHint")),
            React.createElement("div", { className: "inline-add" },
                React.createElement("input", { id: "my-code", className: "inp code-inp", type: "text", autoCapitalize: "characters", autoCorrect: "off", spellCheck: false, autoComplete: "off", "aria-label": t("yourCode"), value: code, onChange: (e) => { setCode(cleanCode(e.target.value)); setErr(""); }, onKeyDown: (e) => e.key === "Enter" && open() }),
                React.createElement("button", { className: "btn", onClick: open, disabled: !code || busy }, t("open"))),
            err && React.createElement("p", { className: "err", role: "alert" }, err),
            React.createElement("div", { className: "stack", style: { marginTop: 8 } },
                React.createElement("button", { className: "btn ghost", onClick: onJoin }, t("seeClasses")),
                React.createElement("button", { className: "btn ghost", onClick: () => onStudent(null) }, t("noCode")),
                canTeach && React.createElement("button", { className: "btn", onClick: onTeacher }, "Open teacher view")),
            React.createElement(InstallCard, null),
            React.createElement("div", { className: "teacher-link" }, notTeacher
                ? React.createElement("p", { className: "hint" },
                    notTeacher,
                    " isn't the teacher account. ",
                    React.createElement("button", { className: "link", onClick: onSignOut }, "Sign out"))
                : !signedIn && React.createElement("button", { className: "link small", onClick: onSignIn }, t("teacherSignIn")))));
    }
    /* ---------- words: study ---------- */
    /* ---------- saying it: the phone listens and checks ---------- */
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    const NUM_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
    function normSay(s) {
        return String(s || "").toLowerCase().replace(/[’‘`]/g, "'")
            .replace(/\b(\w+)'m\b/g, "$1 am").replace(/\b(\w+)'re\b/g, "$1 are").replace(/\b(\w+)n't\b/g, "$1 not").replace(/\b(\w+)'ll\b/g, "$1 will")
            .replace(/\b(it|that|what|where|who|how|there|here|he|she)'s\b/g, "$1 is").replace(/\bcan not\b/g, "cannot")
            .replace(/\d+/g, (n) => (Number(n) <= 20 ? NUM_WORDS[Number(n)] : n))
            .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    }
    function editDistance(a, b) {
        const m = a.length, n = b.length;
        let prev = Array.from({ length: n + 1 }, (_, j) => j);
        for (let i = 1; i <= m; i++) {
            const cur = [i];
            for (let j = 1; j <= n; j++)
                cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = cur;
        }
        return prev[n];
    }
    function sameSaid(heard, target) {
        const h = normSay(heard), w = normSay(target);
        if (!h || !w)
            return false;
        if (h === w || (" " + h + " ").includes(" " + w + " "))
            return true;
        if (w.includes(" ") && w.includes(h) && h.length >= w.length * 0.7)
            return true;
        return editDistance(h, w) <= Math.max(1, Math.floor(w.length * 0.25));
    }
    const canSay = (text) => !!text && !/_{2,}/.test(text) && /[a-z]/i.test(text);
    function pickMime() {
        if (!window.MediaRecorder || !MediaRecorder.isTypeSupported)
            return "";
        return ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((m) => { try {
            return MediaRecorder.isTypeSupported(m);
        }
        catch (e) {
            return false;
        } }) || "";
    }
    const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    /* Records from the microphone, up to maxSecs. */
    function useRecorder(maxSecs) {
        const { t } = useT();
        const [state, setState] = useState("idle");
        const [secs, setSecs] = useState(0);
        const [blob, setBlob] = useState(null);
        const [url, setUrl] = useState("");
        const [error, setError] = useState("");
        const r = useRef({ mr: null, stream: null, timer: null, t0: 0, audio: null, url: "" });
        const setUrlSafe = (u) => { if (r.current.url)
            URL.revokeObjectURL(r.current.url); r.current.url = u; setUrl(u); };
        const release = () => { const x = r.current; clearInterval(x.timer); if (x.stream)
            x.stream.getTracks().forEach((tr) => tr.stop()); x.stream = null; };
        useEffect(() => () => {
            const x = r.current;
            if (x.mr && x.mr.state !== "inactive") {
                x.mr.onstop = null;
                try {
                    x.mr.stop();
                }
                catch (e) { /* already stopped */ }
            }
            release();
            if (x.url)
                URL.revokeObjectURL(x.url);
        }, []);
        const start = async () => {
            setError("");
            hushForMic();
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            }
            catch (e) {
                setError(e && (e.name === "NotAllowedError" || e.name === "SecurityError") ? t("micBlocked") : t("micNo"));
                return;
            }
            const mime = pickMime();
            let mr;
            try {
                mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
            }
            catch (e) {
                try {
                    mr = new MediaRecorder(stream);
                }
                catch (e2) {
                    stream.getTracks().forEach((x) => x.stop());
                    setError(t("micNo"));
                    return;
                }
            }
            const chunks = [];
            mr.ondataavailable = (e) => { if (e.data && e.data.size)
                chunks.push(e.data); };
            mr.onstop = () => {
                const took = Math.max(1, Math.round((Date.now() - r.current.t0) / 1000));
                release();
                const b = new Blob(chunks, { type: (mr.mimeType || mime || "audio/webm").split(";")[0] });
                if (!b.size) {
                    setState("idle");
                    setError(t("micNothing"));
                    return;
                }
                setBlob(b);
                setSecs(Math.min(took, maxSecs));
                setUrlSafe(URL.createObjectURL(b));
                setState("done");
            };
            micLive = mr;
            r.current.mr = mr;
            r.current.stream = stream;
            r.current.t0 = Date.now();
            mr.start(1000);
            setBlob(null);
            setSecs(0);
            setState("recording");
            r.current.timer = setInterval(() => {
                const s = Math.floor((Date.now() - r.current.t0) / 1000);
                setSecs(s);
                if (s >= maxSecs && mr.state !== "inactive") {
                    try {
                        mr.stop();
                    }
                    catch (e) { /* stopped */ }
                }
            }, 250);
        };
        const stop = () => { const mr = r.current.mr; if (mr && mr.state !== "inactive") {
            try {
                mr.stop();
            }
            catch (e) { /* stopped */ }
        } };
        const play = () => {
            if (!r.current.url)
                return;
            try {
                if (!r.current.audio)
                    r.current.audio = new Audio();
                r.current.audio.src = r.current.url;
                r.current.audio.play().catch(() => { });
            }
            catch (e) { /* can't play */ }
        };
        const reset = () => { setBlob(null); setUrlSafe(""); setState("idle"); setSecs(0); setError(""); };
        return { state, secs, blob, url, error, start, stop, play, reset };
    }
    /* Where the phone can't recognise speech: record yourself and compare. */
    function RecordCompare({ text }) {
        const { t } = useT();
        const rec = useRecorder(8);
        if (!canRecord)
            return null;
        return (React.createElement("div", { className: "say-it" },
            React.createElement("div", { className: "say-row" },
                rec.state === "recording"
                    ? React.createElement("button", { className: "btn sm rec", onClick: rec.stop },
                        React.createElement(Icon, { name: "stop", size: 15 }),
                        t("stopRec"),
                        " ",
                        mmss(rec.secs))
                    : React.createElement("button", { className: "btn ghost sm", onClick: rec.start },
                        React.createElement(Icon, { name: "mic", size: 16 }),
                        rec.url ? t("recordAgain") : t("recordMe")),
                rec.url && rec.state !== "recording" && React.createElement("button", { className: "btn ghost sm", onClick: rec.play },
                    React.createElement(Icon, { name: "play", size: 15 }),
                    t("playMine")),
                rec.url && rec.state !== "recording" && canSpeak && React.createElement("button", { className: "btn ghost sm", onClick: () => speak(text) },
                    React.createElement(Icon, { name: "volume", size: 15 }),
                    t("hearModel"))),
            rec.error ? React.createElement("p", { className: "say-result error", role: "alert" }, rec.error) : rec.url && React.createElement("p", { className: "hint" }, t("compareHint"))));
    }
    /* "Say it": listens once, then says whether it understood. */
    function SayIt({ text, compact = false }) {
        const { t } = useT();
        const [state, setState] = useState("idle");
        const [heard, setHeard] = useState("");
        const [err, setErr] = useState("");
        const recRef = useRef(null);
        useEffect(() => () => { try {
            if (recRef.current)
                recRef.current.abort();
        }
        catch (e) { /* stopped */ } }, []);
        useEffect(() => { setState("idle"); setHeard(""); setErr(""); }, [text]);
        if (!canSay(text))
            return null;
        if (!SpeechRec)
            return compact ? null : React.createElement(RecordCompare, { text: text });
        const start = () => {
            hushForMic();
            let r;
            try {
                r = new SpeechRec();
            }
            catch (e) {
                setState("error");
                setErr(t("micNo"));
                return;
            }
            recRef.current = r;
            r.lang = "en-US";
            r.interimResults = false;
            r.maxAlternatives = 5;
            r.continuous = false;
            let got = false;
            r.onresult = (e) => {
                got = true;
                const alts = [];
                for (let i = 0; i < e.results.length; i++)
                    for (let j = 0; j < e.results[i].length; j++)
                        alts.push(e.results[i][j].transcript);
                const hit = alts.find((a) => sameSaid(a, text));
                setHeard(String(hit || alts[0] || "").trim());
                setState(hit ? "good" : "again");
            };
            r.onerror = (e) => {
                got = true;
                setState("error");
                setErr(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("micBlocked") : e.error === "no-speech" ? t("micNothing") : t("micNo"));
            };
            r.onend = () => { if (!got) {
                setState("error");
                setErr(t("micNothing"));
            } };
            setState("listening");
            setHeard("");
            setErr("");
            try {
                r.start();
            }
            catch (e) {
                setState("error");
                setErr(t("micNo"));
            }
        };
        const stop = () => { try {
            if (recRef.current)
                recRef.current.stop();
        }
        catch (e) { /* stopped */ } };
        const listening = state === "listening";
        const msg = listening ? t("speakNow") : state === "good" ? t("saidRight", heard) : state === "again" ? t("saidWrong", heard) : state === "error" ? err : "";
        if (compact) {
            return (React.createElement("span", { className: "say-compact" },
                React.createElement("button", { className: "icon-btn" + (listening ? " listening" : ""), "aria-label": listening ? t("listening") : t("sayItAria", text), onClick: listening ? stop : start },
                    React.createElement(Icon, { name: "mic", size: 17 })),
                React.createElement("span", { className: "say-mark " + state, role: "status", "aria-label": msg }, state === "good" ? React.createElement(Icon, { name: "check", size: 16 }) : state === "again" || state === "error" ? React.createElement(Icon, { name: "again", size: 15 }) : null)));
        }
        return (React.createElement("div", { className: "say-it" },
            React.createElement("button", { className: "btn sm" + (listening ? " rec" : " ghost"), onClick: listening ? stop : start },
                React.createElement(Icon, { name: "mic", size: 16 }),
                listening ? t("listening") : t("sayIt")),
            msg && React.createElement("p", { className: "say-result " + state, role: "status" }, msg)));
    }
    /* ---------- picture games for kids ---------- */
    function ListenTap({ deck, onStars }) {
        const { t } = useT();
        const pool = deck.cards.filter((c) => c.pic);
        const rounds = Math.min(8, pool.length * 2);
        const makeRound = (k, prevId) => {
            const target = shuffle(pool.filter((c) => c.id !== prevId))[0] || pool[0];
            const seen = new Set([target.pic]);
            const others = shuffle(pool.filter((c) => c.id !== target.id)).filter((c) => (seen.has(c.pic) ? false : (seen.add(c.pic), true))).slice(0, k < rounds / 2 ? 3 : 5); // six pictures in the second half
            return { target, options: shuffle([target, ...others]) };
        };
        const play = usePlay(), later = useLater();
        const [n, setN] = useState(0);
        const [round, setRound] = useState(() => makeRound(0));
        const [stars, setStars] = useState(0);
        const [wrong, setWrong] = useState([]);
        const [right, setRight] = useState(false);
        useEffect(() => { if (n < rounds)
            speak(round.target.en); }, [round]);
        const begin = () => { play.reset(); setN(0); setStars(0); setWrong([]); setRight(false); setRound(makeRound(0)); };
        const tap = (c) => {
            if (right || wrong.includes(c.id))
                return;
            speak(c.en);
            if (c.id !== round.target.id) {
                play.miss();
                setWrong((w) => [...w, c.id]);
                return;
            }
            const got = stars + (wrong.length ? 0 : 1);
            play.hit(!wrong.length);
            setRight(true);
            setStars(got);
            later(() => {
                if (n + 1 >= rounds) {
                    setN(rounds);
                    onStars(starsFor(got, rounds));
                    return;
                }
                setN(n + 1);
                setWrong([]);
                setRight(false);
                setRound(makeRound(n + 1, c.id));
            }, 1300);
        };
        if (n >= rounds)
            return React.createElement(GameEnd, { n: starsFor(stars, rounds), play: play, onAgain: begin });
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: n + (right ? 1 : 0), of: rounds }),
            React.createElement("div", { className: "panel game-ask" },
                canSpeak
                    ? React.createElement("button", { className: "btn ghost", onClick: () => speak(round.target.en) },
                        React.createElement(Icon, { name: "volume", size: 18 }),
                        t("hearAgain"))
                    : React.createElement("span", { className: "face-word" }, round.target.en),
                React.createElement("span", { className: "face-hint" }, t("tapPicture"))),
            React.createElement("div", { className: "pic-grid" + (round.options.length > 4 ? " six" : ""), key: n }, round.options.map((c, k) => {
                const isR = right && c.id === round.target.id;
                const isW = wrong.includes(c.id);
                return (React.createElement("button", { key: c.id, className: "pic-opt" + (isR ? " right" : "") + (isW ? " wrong" : ""), style: { animationDelay: k * 0.05 + "s" }, onClick: () => tap(c), disabled: isW || right, "aria-label": isR || isW ? c.en : t("pictureN", k + 1) },
                    React.createElement("span", { className: "pic-big", "aria-hidden": "true" }, c.pic),
                    (isR || isW) && React.createElement("span", { className: "pic-word" }, c.en)));
            }))));
    }
    function Memory({ deck, onStars }) {
        const { t } = useT();
        const pool = deck.cards.filter((c) => c.pic);
        const pairs = Math.min(6, pool.length);
        const deal = () => shuffle(shuffle(pool).slice(0, pairs).flatMap((c) => [{ key: c.id + "p", id: c.id, kind: "pic", c }, { key: c.id + "w", id: c.id, kind: "word", c }]));
        const play = usePlay(), later = useLater();
        const [tiles, setTiles] = useState(deal);
        const [open, setOpen] = useState([]);
        const [found, setFound] = useState([]);
        const [moves, setMoves] = useState(0);
        const [over, setOver] = useState(false);
        const busy = useRef(false);
        const starsWon = moves <= pairs + 2 ? 3 : moves <= pairs * 2 ? 2 : 1;
        const flip = (tile) => {
            if (busy.current || open.includes(tile.key) || found.includes(tile.id))
                return;
            speak(tile.c.en);
            if (!open.length) {
                chime("step", 0);
                setOpen([tile.key]);
                return;
            }
            const first = tiles.find((x) => x.key === open[0]);
            setMoves((m) => m + 1);
            if (first && first.id === tile.id) {
                play.hit();
                setFound((f) => [...f, tile.id]);
                setOpen([]);
                if (found.length + 1 === pairs)
                    later(() => setOver(true), 1200);
                return;
            }
            play.miss(null); // not a mistake: that's how the cards are learned
            setOpen([open[0], tile.key]);
            busy.current = true;
            later(() => { setOpen([]); busy.current = false; }, 1100);
        };
        const restart = () => { play.reset(); setTiles(deal()); setOpen([]); setFound([]); setMoves(0); setOver(false); };
        useEffect(() => { if (over)
            onStars(starsWon); }, [over]);
        if (over)
            return React.createElement(GameEnd, { n: starsWon, play: play, onAgain: restart },
                React.createElement("p", { className: "muted" }, t("allPairs", moves)));
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: found.length, of: pairs }),
            React.createElement("div", { className: "mem-grid" }, tiles.map((x, k) => {
                const shown = open.includes(x.key) || found.includes(x.id);
                return (React.createElement("button", { key: x.key, className: "mem-tile" + (shown ? " shown" : "") + (found.includes(x.id) ? " found" : ""), onClick: () => flip(x), "aria-label": shown ? x.c.en : t("cardN", k + 1), "aria-pressed": shown }, shown ? (x.kind === "pic" ? React.createElement("span", { className: "pic-mid", "aria-hidden": "true" }, x.c.pic) : React.createElement("span", { className: "mem-word" }, x.c.en)) : React.createElement("span", { className: "mem-back", "aria-hidden": "true" }, "?")));
            })),
            React.createElement("p", { className: "hint" }, t("memoryHow"))));
    }
    function Flashcards({ cards }) {
        const { t } = useT();
        const [order, setOrder] = useState(() => cards.map((_, k) => k));
        const [i, setI] = useState(0);
        const [flipped, setFlipped] = useState(false);
        useEffect(() => { setOrder(cards.map((_, k) => k)); setI(0); setFlipped(false); }, [cards.length]);
        const card = cards[order[i]] || cards[0];
        if (!card)
            return null;
        const go = (d) => { setFlipped(false); setI((x) => (x + d + order.length) % order.length); };
        const mix = () => { setOrder(shuffle(cards.map((_, k) => k))); setI(0); setFlipped(false); };
        const sayExample = flipped && card.ex;
        return (React.createElement("div", null,
            React.createElement("div", { key: order[i], className: "flip" + (flipped ? " is-flipped" : "") },
                React.createElement("button", { type: "button", className: "flip-inner", onClick: () => setFlipped((f) => !f), "aria-label": flipped ? t("ariaBack", card.fr) : t("ariaFront", card.en) },
                    React.createElement("span", { className: "face panel face-front" },
                        card.pic && React.createElement("span", { className: "face-pic", "aria-hidden": "true" }, card.pic),
                        React.createElement("span", { className: "face-word" }, card.en),
                        React.createElement("span", { className: "face-hint" }, t("tapMeaning"))),
                    React.createElement("span", { className: "face panel face-back" },
                        card.pic && React.createElement("span", { className: "face-pic small", "aria-hidden": "true" }, card.pic),
                        React.createElement("span", { className: "face-word" }, card.fr),
                        card.ex && React.createElement("span", { className: "face-ex" }, card.ex)))),
            React.createElement("div", { className: "card-tools" },
                React.createElement("span", { className: "muted small" }, t("xOfY", i + 1, order.length)),
                canSpeak && (React.createElement("button", { className: "btn ghost sm", onClick: () => speak(sayExample ? card.ex : card.en) },
                    React.createElement(Icon, { name: "volume", size: 16 }),
                    sayExample ? t("hearSentence") : t("hearWord")))),
            React.createElement(SayIt, { text: card.en }),
            React.createElement("div", { className: "card-nav" },
                React.createElement("button", { className: "btn ghost", onClick: () => go(-1) },
                    React.createElement(Icon, { name: "left" }),
                    t("back")),
                React.createElement("button", { className: "btn ghost", onClick: mix },
                    React.createElement(Icon, { name: "shuffle", size: 16 }),
                    t("mix")),
                React.createElement("button", { className: "btn", onClick: () => go(1) },
                    t("next"),
                    React.createElement(Icon, { name: "right" })))));
    }
    function Quiz({ deck, onStars }) {
        const { t } = useT();
        const cards = deck.cards;
        const play = usePlay(), later = useLater();
        const [qs, setQs] = useState(() => makeQuiz(cards));
        const [idx, setIdx] = useState(0);
        const [picked, setPicked] = useState(null);
        const [score, setScore] = useState(0);
        const restart = () => { play.reset(); setQs(makeQuiz(cards)); setIdx(0); setPicked(null); setScore(0); };
        if (cards.length < 4)
            return React.createElement(Empty, { text: t("quizMin") });
        if (idx >= qs.length)
            return React.createElement(GameEnd, { n: starsFor(score, qs.length), play: play, onAgain: restart },
                React.createElement("p", { className: "muted" }, t("xOfY", score, qs.length)));
        const q = qs[idx];
        const next = (got) => { if (idx + 1 >= qs.length)
            onStars(starsFor(got, qs.length)); setPicked(null); setIdx(idx + 1); };
        const pick = (o) => {
            if (picked !== null)
                return;
            setPicked(o);
            if (o !== q.answer) {
                play.miss();
                return;
            } // stays, to read the right answer
            play.hit();
            setScore(score + 1);
            later(() => next(score + 1), 1000);
        };
        const missed = picked !== null && picked !== q.answer;
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: idx + (picked !== null ? 1 : 0), of: qs.length }),
            React.createElement("div", { className: "panel q-prompt", key: idx },
                React.createElement("span", { className: "face-hint" }, q.dir === "en" ? t("whatMeans") : t("howSay")),
                q.pic && React.createElement("span", { className: "face-pic small", "aria-hidden": "true" }, q.pic),
                React.createElement("span", { className: "face-word" }, q.prompt)),
            React.createElement("div", { className: "options" }, q.options.map((o) => {
                const isRight = picked !== null && o === q.answer;
                const isWrong = missed && o === picked;
                return (React.createElement("button", { key: o, className: "opt" + (isRight ? " right" : "") + (isWrong ? " wrong" : ""), disabled: picked !== null, onClick: () => pick(o) },
                    React.createElement("span", null, o),
                    isRight && React.createElement(Icon, { name: "check", size: 20, label: t("correctAnswer") }),
                    isWrong && React.createElement(Icon, { name: "x", size: 20, label: t("yourAnswer") })));
            })),
            missed && React.createElement("p", { className: "verdict", role: "status" },
                t("notQuite"),
                React.createElement("strong", null, q.answer),
                "."),
            React.createElement("div", { className: "feedback" },
                canSpeak && (q.dir === "en" || picked !== null) && (React.createElement("button", { className: "btn ghost sm", onClick: () => speak(q.en) },
                    React.createElement(Icon, { name: "volume", size: 16 }),
                    t("hearWord"))),
                missed && React.createElement("button", { className: "btn", onClick: () => next(score) }, idx + 1 < qs.length ? t("nextQ") : t("seeScore")))));
    }
    /* ---------- Vocab games: sounds, stars and confetti ---------- */
    let audioCtx = null;
    /* short tones, made on the phone. "good" climbs a note for each right answer in a row (n), "step" for each letter or card. */
    const LADDER = [0, 2, 4, 7, 9, 12, 14, 16].map((x) => Math.pow(2, x / 12));
    function chime(kind, n = 0) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC)
            return;
        try {
            audioCtx = audioCtx || new AC();
            if (audioCtx.state === "suspended")
                audioCtx.resume().catch(() => { });
            const up = LADDER[Math.min(n, LADDER.length - 1)];
            const notes = { good: [523 * up, 784 * up], step: [440 * up], bad: [220, 185], pop: [520 * up, 260 * up, 1040 * up], tick: [440], go: [880], win: [523, 659, 784, 1047, 784, 1047], end: [523, 440, 392] }[kind];
            notes.forEach((f, k) => {
                const at = audioCtx.currentTime + k * (kind === "pop" ? 0.06 : 0.1);
                const osc = audioCtx.createOscillator(), vol = audioCtx.createGain();
                osc.type = kind === "bad" || kind === "end" ? "triangle" : "sine";
                osc.frequency.value = f;
                const long = kind === "win" && k === notes.length - 1 ? 0.5 : 0.18;
                vol.gain.setValueAtTime(0.0001, at);
                vol.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
                vol.gain.exponentialRampToValueAtTime(0.0001, at + long);
                osc.connect(vol);
                vol.connect(audioCtx.destination);
                osc.start(at);
                osc.stop(at + long + 0.02);
            });
        }
        catch (e) { /* no sound */ }
    }
    /* the best result in each game, on this phone only: bm:stars = { <listId>: { <game>: 1 to 3 } } */
    const starsFor = (right, total) => (right >= total * 0.85 ? 3 : right >= total * 0.5 ? 2 : 1);
    const deckStars = (id) => (ls.get("bm:stars", {}) || {})[id] || {};
    const sumStars = (id) => Object.values(deckStars(id)).reduce((a, n) => a + (Number(n) || 0), 0);
    function saveStars(id, game, n) {
        const all = ls.get("bm:stars", {}) || {};
        const mine = all[id] || {};
        if ((mine[game] || 0) < n)
            ls.set("bm:stars", Object.assign(Object.assign({}, all), { [id]: Object.assign(Object.assign({}, mine), { [game]: n }) }));
        tortDid("vocab", n === 3 ? id + "/" + game : "");
    }
    /* ---------- the student's tortoise: a light game around homework and Vocab ----------
       The teacher asked for something "kind of like Duolingo", "just a bit" (24 Dec 2026). Leaves make it grow, and it starts
       again as an egg on the 1st of each month (asked on 28 Dec 2026); the flame counts days in a row, across months.
       Entries start with their month or day ("2027-01/lesson", "2027-01-15/list/game"); those without a date are from December 2026. Kept on the phone, per student, in bm:tort:<id> = { days, sent, vocab, seen }, and online in
       tort/{code} so a new phone brings it back (useTortSync): the two are always added together, never replaced;
       the teacher's stars come from the student's progress record. */
    /* egg, baby, curious, scholar, queen: the same tortoise as the app icon */
    const TORT_ART = ["<g transform=\"translate(256 430) scale(0.85) translate(-256 -430)\"><ellipse cx=\"256\" cy=\"424\" rx=\"120\" ry=\"16\" fill=\"#0002\"/><path d=\"M256 120c80 0 130 110 130 180a130 124 0 0 1-260 0c0-70 50-180 130-180z\" fill=\"#FFF3DA\" stroke=\"#E3AE62\" stroke-width=\"10\"/><circle cx=\"206\" cy=\"250\" r=\"20\" fill=\"#E3AE62\"/><circle cx=\"300\" cy=\"212\" r=\"15\" fill=\"#E3AE62\"/><circle cx=\"310\" cy=\"320\" r=\"24\" fill=\"#E3AE62\"/><circle cx=\"216\" cy=\"350\" r=\"14\" fill=\"#E3AE62\"/></g>", "<g transform=\"translate(256 430) scale(0.68) translate(-256 -430)\"><ellipse cx=\"250\" cy=\"420\" rx=\"170\" ry=\"16\" fill=\"#0002\"/><path d=\"M92 352q-40 2-54 26q34 10 66-4z\" fill=\"#5BA64C\"/><rect x=\"128\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><rect x=\"292\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><path d=\"M318 356q58 0 66-74l72 20q-8 92-112 92z\" fill=\"#7CC36A\"/><circle cx=\"406\" cy=\"236\" r=\"82\" fill=\"#7CC36A\"/><path d=\"M78 362C78 232 146 150 226 150s148 82 148 212z\" fill=\"#C98A3C\"/><path d=\"M226 178l50 34v56l-50 32-50-32v-56z\" fill=\"#E3AE62\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linejoin=\"round\"/><path d=\"M276 212l44-10M276 268l70 34M226 300v58M176 268l-70 34M176 212l-44-10M226 178v-26\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linecap=\"round\"/><rect x=\"62\" y=\"340\" width=\"328\" height=\"36\" rx=\"18\" fill=\"#9A6426\"/><circle cx=\"380\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"440\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"385\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"444\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"389\" cy=\"226\" r=\"4\" fill=\"#fff\"/><circle cx=\"448\" cy=\"226\" r=\"4\" fill=\"#fff\"/><path d=\"M388 268q24 24 48 0\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"10\" stroke-linecap=\"round\"/><circle cx=\"360\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><circle cx=\"462\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/></g>", "<g transform=\"translate(256 430) scale(0.85) translate(-256 -430)\"><ellipse cx=\"250\" cy=\"420\" rx=\"170\" ry=\"16\" fill=\"#0002\"/><path d=\"M92 352q-40 2-54 26q34 10 66-4z\" fill=\"#5BA64C\"/><rect x=\"128\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><rect x=\"292\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><path d=\"M318 356q58 0 66-74l72 20q-8 92-112 92z\" fill=\"#7CC36A\"/><circle cx=\"406\" cy=\"236\" r=\"74\" fill=\"#7CC36A\"/><path d=\"M78 362C78 232 146 150 226 150s148 82 148 212z\" fill=\"#C98A3C\"/><path d=\"M226 178l50 34v56l-50 32-50-32v-56z\" fill=\"#E3AE62\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linejoin=\"round\"/><path d=\"M276 212l44-10M276 268l70 34M226 300v58M176 268l-70 34M176 212l-44-10M226 178v-26\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linecap=\"round\"/><rect x=\"62\" y=\"340\" width=\"328\" height=\"36\" rx=\"18\" fill=\"#9A6426\"/><circle cx=\"380\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"440\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"385\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"444\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"389\" cy=\"226\" r=\"4\" fill=\"#fff\"/><circle cx=\"448\" cy=\"226\" r=\"4\" fill=\"#fff\"/><path d=\"M388 268q24 24 48 0\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"10\" stroke-linecap=\"round\"/><circle cx=\"360\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><circle cx=\"462\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/></g>", "<ellipse cx=\"250\" cy=\"420\" rx=\"170\" ry=\"16\" fill=\"#0002\"/><path d=\"M92 352q-40 2-54 26q34 10 66-4z\" fill=\"#5BA64C\"/><rect x=\"128\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><rect x=\"292\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><path d=\"M318 356q58 0 66-74l72 20q-8 92-112 92z\" fill=\"#7CC36A\"/><circle cx=\"406\" cy=\"236\" r=\"74\" fill=\"#7CC36A\"/><path d=\"M78 362C78 232 146 150 226 150s148 82 148 212z\" fill=\"#C98A3C\"/><path d=\"M226 178l50 34v56l-50 32-50-32v-56z\" fill=\"#E3AE62\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linejoin=\"round\"/><path d=\"M276 212l44-10M276 268l70 34M226 300v58M176 268l-70 34M176 212l-44-10M226 178v-26\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linecap=\"round\"/><rect x=\"62\" y=\"340\" width=\"328\" height=\"36\" rx=\"18\" fill=\"#9A6426\"/><circle cx=\"380\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"440\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"385\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"444\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"389\" cy=\"226\" r=\"4\" fill=\"#fff\"/><circle cx=\"448\" cy=\"226\" r=\"4\" fill=\"#fff\"/><path d=\"M388 268q24 24 48 0\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"10\" stroke-linecap=\"round\"/><circle cx=\"360\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><circle cx=\"462\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><path d=\"M406 118l96 40-96 40-96-40z\" fill=\"#14213D\"/><path d=\"M362 180v22q44 20 88 0v-22l-44 18z\" fill=\"#22345C\"/><path d=\"M490 162v44\" stroke=\"#FFC93C\" stroke-width=\"8\"/><circle cx=\"490\" cy=\"212\" r=\"10\" fill=\"#FFC93C\"/>", "<ellipse cx=\"250\" cy=\"420\" rx=\"170\" ry=\"16\" fill=\"#0002\"/><path d=\"M92 352q-40 2-54 26q34 10 66-4z\" fill=\"#5BA64C\"/><rect x=\"128\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><rect x=\"292\" y=\"340\" width=\"66\" height=\"78\" rx=\"28\" fill=\"#5BA64C\"/><path d=\"M318 356q58 0 66-74l72 20q-8 92-112 92z\" fill=\"#7CC36A\"/><circle cx=\"406\" cy=\"236\" r=\"74\" fill=\"#7CC36A\"/><path d=\"M78 362C78 232 146 150 226 150s148 82 148 212z\" fill=\"#C98A3C\"/><path d=\"M226 178l50 34v56l-50 32-50-32v-56z\" fill=\"#E3AE62\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linejoin=\"round\"/><path d=\"M276 212l44-10M276 268l70 34M226 300v58M176 268l-70 34M176 212l-44-10M226 178v-26\" stroke=\"#9A6426\" stroke-width=\"10\" stroke-linecap=\"round\"/><rect x=\"62\" y=\"340\" width=\"328\" height=\"36\" rx=\"18\" fill=\"#9A6426\"/><circle cx=\"380\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"440\" cy=\"228\" r=\"21\" fill=\"#fff\"/><circle cx=\"385\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"444\" cy=\"231\" r=\"12\" fill=\"#14213D\"/><circle cx=\"389\" cy=\"226\" r=\"4\" fill=\"#fff\"/><circle cx=\"448\" cy=\"226\" r=\"4\" fill=\"#fff\"/><path d=\"M388 268q24 24 48 0\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"10\" stroke-linecap=\"round\"/><circle cx=\"360\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><circle cx=\"462\" cy=\"262\" r=\"12\" fill=\"#F49A8A\"/><path d=\"M352 176l-10-74 38 30 26-44 26 44 38-30-10 74z\" fill=\"#FFC93C\" stroke=\"#D99A0B\" stroke-width=\"7\" stroke-linejoin=\"round\"/>"];
    const LEAF = { sent: 3, stars: 2, vocab: 1, day: 1 };
    /* Queen should take most of a month of steady work, not one afternoon of games: only GAMES_A_DAY new games feed it each day */
    const tortAt = (month) => (month <= TORT_FIRST ? [0, 3, 10, 25, 50] : [0, 5, 15, 35, 60]);
    const TORT_FIRST = "2026-12";
    const GAMES_A_DAY = 2;
    const tortMonth = () => todayISO().slice(0, 7);
    const lastMonth = (month) => addDays(month + "-01", -1).slice(0, 7);
    const tortMonthOf = (k) => (/^20\d\d-\d\d[-/]/.test(k) ? k.slice(0, 7) : TORT_FIRST);
    /* Queen wins one free class that month, from January 2027 on (the teacher's choice, 28 Dec 2026). The teacher ticks it as given:
       progress/{studentId}.free = { "2027-01": "2027-02-03" }. */
    const wonClass = (score, month) => month > TORT_FIRST && score.stage === 4;
    /* this month and the one before are kept; older entries go */
    const tortFresh = (list) => { const from = lastMonth(tortMonth()); return arr(list).filter((k) => tortMonthOf(k) >= from); };
    const SEEN = "seen/"; // "2027-01/seen/3": the stage this student has already been shown, so another phone doesn't show it again
    const isSeen = (k) => k.slice(7).startsWith("/" + SEEN);
    const isMark = (k) => isSeen(k) || k.slice(7).startsWith("/play/"); // notes that give no leaves: a stage shown, a homework game won
    const tortSeen = (x) => x.vocab.filter((k) => isSeen(k) && tortMonthOf(k) === tortMonth()).reduce((a, k) => Math.max(a, Number(k.slice(8 + SEEN.length)) || 0), tortMonth() === TORT_FIRST ? x.seen || 0 : 0);
    let tortWho = null; // the student using this phone now; empty on the teacher's side, where games don't count
    const tortSubs = new Set();
    const tortKey = (id) => "bm:tort:" + id;
    function tortOf(id) {
        const x = ls.get(tortKey(id), null) || {};
        return { days: arr(x.days), sent: tortFresh(x.sent), vocab: tortFresh(x.vocab), seen: x.seen || 0 };
    }
    function tortDid(kind, key) {
        if (!tortWho)
            return;
        const x = tortOf(tortWho), today = todayISO();
        let won = 0;
        const month = today.slice(0, 7), mine = x[kind].filter((k) => (kind === "sent" || tortMonthOf(k) === month) && !isMark(k)); // a homework feeds it once, a game once a month
        const bare = (k) => k.replace(/^20\d\d-\d\d(-\d\d)?\//, "");
        const full = kind === "vocab" && mine.filter((k) => k.startsWith(today + "/")).length >= GAMES_A_DAY;
        if (key && !full && !mine.some((k) => bare(k) === key)) {
            x[kind].push((kind === "vocab" ? today : month) + "/" + key);
            won += LEAF[kind];
        }
        if (!x.days.includes(today)) {
            x.days = [...x.days, today];
            won += LEAF.day;
        }
        ls.set(tortKey(tortWho), x);
        tortSubs.forEach((f) => f(won));
    }
    /* ---------- Vocab games as homework, for the kids only (the teacher asked, 30 Dec 2026) ----------
       lesson.play = { games: [gameId], lists: [{ id, en, fr, g: [gameId] }] }, picked with PlayPicker; onlyPlay when there is nothing else to do.
       A student ticked Adult never gets them. A game is won with 2 stars: "2027-01/play/<lesson>/<list>~<game>" in the tortoise's vocab
       (no leaves), and the last one adds "2027-01/<lesson>+games" to sent, which feeds the tortoise like any homework. Both are in
       tort/{code}, so the teacher sees them; hwGames in App keeps finished ones for good, as the tortoise forgets after two months. */
    const PLAYED = "+games";
    const isAdult = (r) => !!(r && r.rewards);
    const playFor = (l, r) => (l.play && arr(l.play.lists).length && !isAdult(r) ? l.play : null);
    const playSteps = (play) => arr(play && play.lists).flatMap((d) => arr(d.g).map((g) => ({ list: d.id, game: g, key: d.id + "~" + g })));
    function playState(l, x) {
        const steps = playSteps(l.play), pre = "/play/" + l.id + "/";
        const won = new Set(arr(x && x.vocab).map((k) => k.slice(7)).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length)));
        const all = arr(x && x.sent).some((k) => k.split("/").pop() === l.id + PLAYED);
        const ok = new Set(steps.filter((s) => all || won.has(s.key)).map((s) => s.key));
        return { steps, need: steps.length, got: ok.size, ok, done: steps.length > 0 && ok.size === steps.length };
    }
    function tortPlayed(l, key) {
        if (!tortWho)
            return;
        const x = tortOf(tortWho);
        if (!playState(l, x).ok.has(key)) {
            x.vocab.push(tortMonth() + "/play/" + l.id + "/" + key);
            ls.set(tortKey(tortWho), x);
            tortSubs.forEach((f) => f(0));
        }
        if (playState(l, tortOf(tortWho)).done)
            tortDid("sent", l.id + PLAYED);
    }
    function useTortLive() {
        const [, bump] = useState(0);
        useEffect(() => { const f = () => bump((n) => n + 1); tortSubs.add(f); return () => { tortSubs.delete(f); }; }, []);
    }
    /* what the games say in a message or a list: "Colors, Animals (Race, Balloons, Memory)" */
    function playText(l, lang = "en") {
        const T = STR[lang], names = arr(l.play.lists).map((d) => (lang === "fr" && d.fr) || d.en).join(", ");
        const games = GAMES.filter((g) => playSteps(l.play).some((s) => s.game === g.id)).map((g) => T[g.title]).join(", ");
        return (lang === "fr" ? "Jeux à faire dans l'application : " : "Games to play in the app: ") + `${names} (${games}).`;
    }
    let tortReady = "guest"; // whose online record has been heard from: "it grew" waits for it, as another phone may have shown it
    const TORT_LISTS = ["days", "sent", "vocab"];
    /* keeps this phone and the student's online record the same; without a connection it catches up later */
    function useTortSync(sid, code) {
        useEffect(() => {
            tortReady = sid ? "" : "guest";
            if (!sid || !code || !FB)
                return undefined;
            const ref = FB.db.doc("tort/" + code);
            const ready = () => { if (tortReady !== sid) {
                tortReady = sid;
                tortSubs.forEach((f) => f(0));
            } };
            const late = setTimeout(ready, 5000); // no connection
            let far = null, off = false;
            const push = () => {
                if (off || !far)
                    return;
                const x = tortOf(sid), more = {};
                TORT_LISTS.forEach((k) => { const add = x[k].filter((v) => !arr(far[k]).includes(v)); if (add.length)
                    more[k] = firebase.firestore.FieldValue.arrayUnion(...add); });
                if (Object.keys(more).length)
                    ref.set(Object.assign(Object.assign({ sid }, more), { at: new Date().toISOString() }), { merge: true }).catch(() => { });
                const old = {};
                ["sent", "vocab"].forEach((k) => { const gone = arr(far[k]).filter((v) => !tortFresh([v]).length); if (gone.length)
                    old[k] = firebase.firestore.FieldValue.arrayRemove(...gone); });
                if (Object.keys(old).length)
                    ref.set(Object.assign(Object.assign({ sid }, old), { at: new Date().toISOString() }), { merge: true }).catch(() => { });
            };
            const un = ref.onSnapshot((s) => {
                far = s.exists ? s.data() || {} : {};
                const x = tortOf(sid), next = Object.assign({}, x);
                TORT_LISTS.forEach((k) => { next[k] = [...new Set([...x[k], ...(k === "days" ? arr(far[k]) : tortFresh(far[k]))])]; });
                next.seen = Math.max(far.seen || 0, x.seen);
                if (stable(next) !== stable(x)) {
                    ls.set(tortKey(sid), next);
                    tortSubs.forEach((f) => f(0));
                }
                if (!s.metadata.fromCache) {
                    push();
                    ready();
                }
            }, () => { off = true; ready(); }); // the rules for it aren't published yet: it stays on the phone
            tortSubs.add(push);
            return () => { un(); clearTimeout(late); tortSubs.delete(push); };
        }, [sid, code]);
    }
    function tortScore(x, prog, month = tortMonth()) {
        const mine = (list) => list.filter((k) => tortMonthOf(k) === month && !isMark(k));
        const lessons = (list) => list.map((k) => k.split("/").pop());
        const replies = Object.values((prog && prog.replies) || {}).filter((r) => r && r.lessonId && (String(r.at || "").slice(0, 7) || TORT_FIRST) === month);
        /* homework the teacher answered counts as sent, unless it was already counted the month before */
        const before = new Set(lessons(x.sent.filter((k) => tortMonthOf(k) < month)));
        const sent = new Set([...lessons(mine(x.sent)), ...replies.map((r) => r.lessonId).filter((id) => !before.has(id))]);
        const starred = new Set(replies.filter((r) => r.stars === 3).map((r) => r.lessonId));
        const days = x.days.filter((d) => d.slice(0, 7) === month).length;
        const leaves = sent.size * LEAF.sent + starred.size * LEAF.stars + mine(x.vocab).length * LEAF.vocab + days * LEAF.day;
        const at = tortAt(month), stage = at.reduce((a, n, k) => (leaves >= n ? k : a), 0);
        const today = todayISO(), now = x.days.includes(today);
        let streak = 0;
        for (let d = now ? today : addDays(today, -1); x.days.includes(d); d = addDays(d, -1))
            streak++;
        return { leaves, stage, at, streak, now, last: [...x.days].sort().slice(-1)[0] || "" };
    }
    const TORT_BOX = ["96 110 330 330", "96 122 320 320", "64 56 390 390", "32 -36 476 476", "32 -36 476 476"]; // cut close, for the games
    function TortPic({ stage, size, close = false }) {
        return React.createElement("svg", { className: "tort-pic", viewBox: close ? TORT_BOX[stage] : "0 0 512 512", width: size, height: size, "aria-hidden": "true", dangerouslySetInnerHTML: { __html: TORT_ART[stage] } });
    }
    /* the teacher sees each student's tortoise next to their name (asked on 24 Dec 2026): TortCtx gives a student's score, or null for students */
    const TortCtx = React.createContext(null);
    const useTortFor = (r) => { const f = useContext(TortCtx); return f && r ? f(r) : null; };
    function TortMini({ r }) {
        const s = useTortFor(r);
        return s ? React.createElement(TortPic, { stage: s.stage, size: 46 }) : null;
    }
    function TortCount({ r }) {
        const s = useTortFor(r);
        return s ? React.createElement("span", { className: "tort-count" },
            React.createElement("span", { className: "tort-flame" + (s.streak ? " on" : ""), "aria-label": `${s.streak} days in a row` },
                "\uD83D\uDD25 ",
                s.streak),
            " ",
            React.createElement("span", { "aria-label": `${s.leaves} leaves` },
                "\uD83C\uDF43 ",
                s.leaves)) : null;
    }
    /* months whose free class this student won and hasn't had yet: this month and the last */
    const freeOwed = (s) => (s ? [[lastMonth(tortMonth()), s.before], [tortMonth(), s]].filter(([m, x]) => x && wonClass(x, m) && !s.free[m]).map(([m]) => m) : []);
    function FreeClass({ r, flash = null }) {
        const s = useTortFor(r);
        const [err, setErr] = useState(false);
        const give = (m) => { setErr(false); FB.db.doc("progress/" + r.id).set({ free: { [m]: todayISO() }, updated: new Date().toISOString() }, { merge: true }).then(() => flash && flash("Saved. Free class given."), () => setErr(true)); };
        return freeOwed(s).map((m) => (React.createElement("div", { className: "tort-prize", key: m },
            React.createElement("span", null,
                "\uD83C\uDF81 Won a free class in ",
                monthLabel(m)),
            React.createElement("button", { className: "btn sm", onClick: () => give(m) }, "Mark as given"),
            err && React.createElement("span", { className: "err", role: "alert" }, "That didn't save. Try again."))));
    }
    function TortTeacher({ r }) {
        const s = useTortFor(r);
        if (!s)
            return null;
        const names = STR.en.tortNames, next = s.at[s.stage + 1], from = s.at[s.stage];
        return (React.createElement("div", { className: "tort" },
            React.createElement("div", { className: "tort-main still" },
                React.createElement(TortPic, { stage: s.stage, size: 84 }),
                React.createElement("span", { className: "tort-info" },
                    React.createElement("span", { className: "tort-top" },
                        React.createElement("strong", null, names[s.stage]),
                        React.createElement(TortCount, { r: r })),
                    React.createElement("span", { className: "tort-bar" },
                        React.createElement("i", { style: { width: (next ? Math.round(((s.leaves - from) / (next - from)) * 100) : 100) + "%" } })),
                    React.createElement("span", { className: "tort-say" },
                        next ? `${next - s.leaves} more to become ${names[s.stage + 1]}. ` : "Fully grown. ",
                        s.last ? `Last practiced ${fmtDate(s.last)}.` : "No practice yet."),
                    s.before.leaves > 0 && React.createElement("span", { className: "tort-say" },
                        monthLabel(lastMonth(tortMonth())),
                        ": ",
                        React.createElement("strong", null, names[s.before.stage]),
                        ", \uD83C\uDF43 ",
                        s.before.leaves))),
            React.createElement(FreeClass, { r: r })));
    }
    /* all the students' tortoises on one screen, the biggest first (asked on 1 Jan 2027: "I want to be able to see my students turtles").
       They start again as eggs on the 1st, so last month's are one tap away, and shown first until someone has practiced. */
    function TurtlesTeacher({ roster, onFile }) {
        const f = useContext(TortCtx);
        const now = tortMonth(), last = lastMonth(now);
        const all = f ? roster.map((r) => ({ r, s: f(r) })) : [];
        const fresh = !all.some((x) => x.s.leaves > 0) && all.some((x) => x.s.before.leaves > 0);
        const [pick, setPick] = useState(null);
        const month = pick || (fresh ? last : now);
        const names = STR.en.tortNames, short = (m) => monthLabel(m).split(" ")[0];
        const list = all.map(({ r, s }) => ({ r, s, x: month === now ? s : s.before })).sort((a, b) => b.x.leaves - a.x.leaves || b.s.streak - a.s.streak || String(a.r.name).localeCompare(String(b.r.name)));
        if (!roster.length)
            return React.createElement(Empty, { text: "Add your students first. Each one gets a turtle." });
        return (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "seg turtle-months" }, [now, last].map((m) => React.createElement("button", { key: m, "aria-pressed": month === m, onClick: () => setPick(m) }, short(m)))),
            React.createElement("p", { className: "hint turtle-hint" }, month === now ? "New eggs on the 1st of each month. Homework and games make them grow." : `How they finished ${short(last)}.`),
            React.createElement("ul", { className: "turtles" }, list.map(({ r, s, x }, k) => {
                const next = x.at[x.stage + 1], from = x.at[x.stage];
                return (React.createElement("li", { key: r.id },
                    React.createElement("button", { className: "turtle tint-" + (k % 6), onClick: () => onFile(r.id, "homework") },
                        React.createElement("span", { className: "turtle-pic" },
                            React.createElement(TortPic, { stage: x.stage, size: [78, 80, 96, 112, 122][x.stage], close: true })),
                        React.createElement("strong", null, r.name),
                        React.createElement("span", { className: "turtle-stage" },
                            names[x.stage],
                            freeOwed(s).includes(month) ? " 🎁" : ""),
                        React.createElement("span", { className: "tort-bar" },
                            React.createElement("i", { style: { width: (next ? Math.round(((x.leaves - from) / (next - from)) * 100) : 100) + "%" } })),
                        React.createElement("span", { className: "turtle-n" },
                            month === now && React.createElement("span", { className: "tort-flame" + (s.streak ? " on" : ""), "aria-label": `${s.streak} days in a row` },
                                "\uD83D\uDD25 ",
                                s.streak),
                            React.createElement("span", { "aria-label": `${x.leaves} leaves` },
                                "\uD83C\uDF43 ",
                                x.leaves)))));
            }))));
    }
    function Tortoise({ me, prog = null }) {
        const { t, lang } = useT();
        const [, bump] = useState(0);
        const [open, setOpen] = useState(false);
        useEffect(() => { const f = () => bump((n) => n + 1); tortSubs.add(f); return () => { tortSubs.delete(f); }; }, []);
        const x = tortOf(me.id), s = tortScore(x, prog), names = t("tortNames");
        const grew = tortReady === me.id && s.stage > tortSeen(x);
        const ok = () => { const y = tortOf(me.id); ls.set(tortKey(me.id), Object.assign(Object.assign({}, y), { vocab: [...y.vocab, tortMonth() + "/" + SEEN + s.stage] })); tortSubs.forEach((f) => f(0)); };
        const next = s.at[s.stage + 1];
        const prizes = me.id !== "guest"; // the trial shows no prize
        const month = tortMonth(), owed = prizes ? freeOwed(Object.assign(Object.assign({}, s), { before: tortScore(x, prog, lastMonth(month)), free: (prog && prog.free) || {} })) : [];
        const pct = next ? Math.round(((s.leaves - s.at[s.stage]) / (next - s.at[s.stage])) * 100) : 100;
        return (React.createElement("div", { className: "tort" },
            React.createElement("button", { className: "tort-main", "aria-expanded": open, onClick: () => setOpen(!open) },
                React.createElement(TortPic, { stage: s.stage, size: 84 }),
                React.createElement("span", { className: "tort-info" },
                    React.createElement("span", { className: "tort-top" },
                        React.createElement("strong", null, names[s.stage]),
                        React.createElement("span", { className: "tort-flame" + (s.now ? " on" : ""), "aria-label": t("tortStreak", s.streak) },
                            "\uD83D\uDD25 ",
                            s.streak),
                        React.createElement("span", { "aria-label": t("tortLeaves", s.leaves) },
                            "\uD83C\uDF43 ",
                            s.leaves)),
                    React.createElement("span", { className: "tort-bar" },
                        React.createElement("i", { style: { width: pct + "%" } })),
                    React.createElement("span", { className: "tort-say" }, s.now ? (next ? t("tortNext", next - s.leaves) : t("tortTop")) : s.streak ? t("tortKeep") : t("tortToday")))),
            owed.map((m) => React.createElement("p", { className: "tort-prize", key: m }, t("tortWon", monthLabel(m, lang)))),
            open && (React.createElement("div", { className: "tort-more" },
                React.createElement("ol", { className: "tort-steps" }, names.map((n, k) => React.createElement("li", { key: k, className: k <= s.stage ? "on" : "" },
                    React.createElement(TortPic, { stage: k, size: 48 }),
                    React.createElement("span", null, n),
                    React.createElement("small", null,
                        "\uD83C\uDF43 ",
                        s.at[k],
                        prizes && k === 4 ? " 🎁" : "")))),
                React.createElement("ul", { className: "tort-how" }, [["sent", "✏️"], ["stars", "⭐"], ["vocab", "🎈"], ["day", "🔥"]].map(([k, pic]) => React.createElement("li", { key: k },
                    React.createElement("span", { "aria-hidden": "true" }, pic),
                    t("tortHow")[k],
                    React.createElement("b", null,
                        "+",
                        LEAF[k],
                        " \uD83C\uDF43")))),
                prizes && React.createElement("p", { className: "tort-rule" },
                    React.createElement("strong", null, t(month > TORT_FIRST ? "tortPrize" : "tortPrizeSoon"))),
                React.createElement("p", { className: "tort-say tort-rule" }, t("tortMonthly")))),
            grew && (React.createElement("div", { className: "tort-pop", role: "dialog", "aria-modal": "true", "aria-label": t("tortGrew") },
                React.createElement("div", { className: "tort-card" },
                    React.createElement(TortPic, { stage: s.stage, size: 190 }),
                    React.createElement("h3", null, t("tortGrew")),
                    React.createElement("p", null, t("tortNow", names[s.stage])),
                    owed.includes(month) && React.createElement("p", null,
                        React.createElement("strong", null, t("tortWon", monthLabel(month, lang)))),
                    React.createElement("button", { className: "btn", autoFocus: true, onClick: ok }, t("tortGo")))))));
    }
    /* "+2" with a leaf, over any screen, when leaves are won */
    function LeafPop() {
        const [won, setWon] = useState(null);
        useEffect(() => {
            let id;
            const f = (n) => { if (!n)
                return; clearTimeout(id); setWon({ n, k: Date.now() }); id = setTimeout(() => setWon(null), 2200); };
            tortSubs.add(f);
            return () => { tortSubs.delete(f); clearTimeout(id); };
        }, []);
        return won ? React.createElement("div", { className: "leaf-pop", key: won.k, role: "status" },
            "+",
            won.n,
            " \uD83C\uDF43") : null;
    }
    function StarRow({ n, of = 3, size = 16 }) {
        return React.createElement("span", { className: "star-row", "aria-hidden": "true" }, Array.from({ length: of }, (_, k) => React.createElement("span", { key: k, className: k < n ? "on" : "" },
            React.createElement(Icon, { name: "star", size: size }))));
    }
    const CONFETTI = Array.from({ length: 36 }, (_, k) => ({ left: `${(k * 41) % 100}%`, animationDelay: `${(k % 8) * 0.07}s`, animationDuration: `${1.5 + (k % 5) * 0.2}s` }));
    /* ---------- playing: points, streaks and the tortoise, the same in every game ----------
       The teacher asked for more fun (28 Dec 2026): right answers in a row are worth more and sound higher, the student's
       tortoise walks along the top, and games go on by themselves after a right answer. */
    function useLater() {
        const id = useRef(null);
        useEffect(() => () => clearTimeout(id.current), []);
        return (f, ms) => { clearTimeout(id.current); id.current = setTimeout(f, ms); };
    }
    function usePlay() {
        const live = useRef({ pts: 0, run: 0, add: 0, k: 0, mood: "" });
        const [, draw] = useState(0);
        const set = (x) => { live.current = Object.assign(Object.assign(Object.assign({}, live.current), x), { k: live.current.k + 1 }); draw((n) => n + 1); };
        return Object.assign(Object.assign({}, live.current), { 
            /* clean: right at the first try. Returns how many in a row. */
            hit: (clean = true, sound = "good") => {
                const { pts, run } = live.current, add = clean ? 10 + Math.min(run, 5) * 5 : 5, now = clean ? run + 1 : 0;
                chime(sound, run);
                set({ pts: pts + add, run: now, add, mood: "up" });
                return now;
            }, miss: (sound = "bad") => { if (sound)
                chime(sound); set({ run: 0, add: 0, mood: sound ? "down" : "" }); }, reset: () => set({ pts: 0, run: 0, add: 0, mood: "" }) });
    }
    /* the student's own tortoise as last shown to them; never the egg, which can't walk */
    const playStage = () => (tortWho ? Math.max(1, tortSeen(tortOf(tortWho))) : 1);
    function PlayScore({ play }) {
        const { t } = useT();
        return (React.createElement("span", { className: "play-score" },
            play.run >= 2 && React.createElement("span", { className: "play-run", key: "r" + play.run, "aria-label": t("inRow", play.run) },
                "\uD83D\uDD25",
                play.run),
            React.createElement("strong", null, t("ptsN", play.pts)),
            play.add > 0 && React.createElement("b", { key: play.k, "aria-hidden": "true" },
                "+",
                play.add),
            play.run >= 3 && (play.run === 3 || play.run % 5 === 0) && React.createElement("span", { className: "run-pop", key: "p" + play.run, role: "status" },
                "\uD83D\uDD25 ",
                t("inRow", play.run))));
    }
    function PlayTop({ play, at, of }) {
        const { t } = useT();
        const pct = Math.min(100, Math.round((at / of) * 100));
        return (React.createElement("div", { className: "play-top" },
            React.createElement("div", { className: "play-track", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": of, "aria-valuenow": at, "aria-label": t("xOfY", at, of) },
                React.createElement("i", { style: { width: pct + "%" } }),
                React.createElement("span", { className: "play-tort", style: { left: pct + "%" } },
                    React.createElement("span", { key: play.k, className: play.mood },
                        React.createElement(TortPic, { stage: playStage(), size: 42, close: true }))),
                React.createElement("span", { className: "play-flag", "aria-hidden": "true" }, "\uD83C\uDFC1")),
            React.createElement(PlayScore, { play: play })));
    }
    /* which list and game is on, and what to play after it; given by Study */
    const PlayCtx = React.createContext(null);
    const PRAISE = ["Good try!", "Well done!", "Amazing!"];
    /* the end of every game: stars, points, the best so far on this phone (bm:points), then again or the next game */
    function GameEnd({ n, play, onAgain, again, title, praise, children }) {
        const { t } = useT();
        const on = useContext(PlayCtx) || {};
        const [best] = useState(() => ((ls.get("bm:points", {}) || {})[on.id] || {})[on.game] || 0);
        const record = best > 0 && play.pts > best;
        useEffect(() => {
            chime(n > 1 ? "win" : "end");
            if (play.pts > best && on.id) {
                const all = ls.get("bm:points", {}) || {};
                ls.set("bm:points", Object.assign(Object.assign({}, all), { [on.id]: Object.assign(Object.assign({}, all[on.id]), { [on.game]: play.pts }) }));
            }
            const id = setTimeout(() => speak(praise || PRAISE[n - 1]), 750);
            return () => clearTimeout(id);
        }, []);
        return (React.createElement(React.Fragment, null,
            n === 3 && React.createElement("span", { className: "confetti big", "aria-hidden": "true" }, CONFETTI.map((st, k) => React.createElement("i", { key: k, className: "tint-" + (k % 6), style: st }))),
            React.createElement("div", { className: "panel result" },
                React.createElement("span", { className: "end-tort" + (n > 1 ? " dance" : "") },
                    React.createElement(TortPic, { stage: playStage(), size: 110, close: true })),
                React.createElement("span", { className: "end-stars" },
                    React.createElement(StarRow, { n: n, size: 42 })),
                React.createElement("p", { className: "won-msg", role: "status" }, title || t("winMsgs")[n - 1]),
                children,
                React.createElement("p", { className: "end-pts" }, t("ptsN", play.pts)),
                record ? React.createElement("p", { className: "new-best" },
                    "\uD83C\uDFC6 ",
                    t("ptsNew")) : best > 0 && React.createElement("p", { className: "muted small" }, t("ptsBest", best))),
            on.hw && React.createElement("p", { className: "hp-say" + (on.hw.ok ? " ok" : ""), role: "status" }, on.hw.done ? "🎉 " + t("hpDone") : on.hw.ok ? "✅ " + t("hpLeft", on.hw.need - on.hw.got) : t("hpAgain")),
            React.createElement("div", { className: "end-go" + (on.hw && on.hw.ok ? " go-on" : "") },
                React.createElement("button", { className: "btn" + (on.hw && on.hw.ok ? " ghost" : ""), onClick: onAgain }, again || React.createElement(React.Fragment, null,
                    React.createElement(Icon, { name: "again", size: 16 }),
                    t("playAgain"))),
                on.next && React.createElement("button", { className: "btn" + (on.hw && on.hw.ok ? "" : " ghost"), onClick: on.go },
                    React.createElement("span", { "aria-hidden": "true" }, on.next.pic),
                    t("nextGame", t(on.next.title))),
                on.hw && on.hw.done && React.createElement("button", { className: "btn", onClick: on.back }, t("hpBack")))));
    }
    /* What a word list can be played with. Verbs ("go → went → gone") are spelled and matched by their past form. */
    const verbParts = (c) => { const p = String(c.en).split("→").map((x) => x.trim()); return p.length > 1 && p.slice(0, 2).every((x) => /^[a-z]+$/i.test(x)) ? { base: p[0], past: p[1] } : null; };
    function spellWords(deck) {
        return deck.cards.map((c) => { const v = verbParts(c); return v ? { c, word: v.past, base: v.base } : { c, word: c.en }; })
            .filter((x) => /^[a-z' -]{2,14}$/i.test(x.word));
    }
    function matchPairs(deck) {
        const seen = new Set();
        return deck.cards.map((c) => (Object.assign({ id: c.id }, verbParts(c)))).filter((x) => x.past && x.past !== x.base && !seen.has(x.past) && seen.add(x.past));
    }
    function Spell({ deck, onStars }) {
        const { t } = useT();
        const deal = () => shuffle(spellWords(deck)).slice(0, 5).map((x) => (Object.assign(Object.assign({}, x), { tiles: shuffle(x.word.split("").filter((ch) => /[a-z]/i.test(ch)).map((ch, k) => ({ ch, k }))) })));
        const play = usePlay(), later = useLater();
        const [qs, setQs] = useState(deal);
        const [n, setN] = useState(0);
        const [used, setUsed] = useState([]);
        const [miss, setMiss] = useState(0);
        const slip = useRef(false); // a wrong letter or a hint in this word
        const [shake, setShake] = useState(null);
        const q = qs[n];
        const letters = q ? q.word.split("").filter((ch) => /[a-z]/i.test(ch)) : [];
        const done = !!q && used.length === letters.length;
        useEffect(() => { if (q && !q.base)
            speak(q.word); }, [n, qs]);
        const starsWon = miss <= 1 ? 3 : miss <= 5 ? 2 : 1;
        const put = (tile, stars) => {
            const next = [...used, tile.k];
            setUsed(next);
            if (next.length < letters.length) {
                chime("step", used.length);
                return;
            }
            play.hit(!slip.current);
            speak(q.base ? `${q.base}, ${q.word}` : q.word);
            later(() => { if (n + 1 >= qs.length)
                onStars(stars); slip.current = false; setUsed([]); setN(n + 1); }, 1700);
        };
        const tap = (tile) => {
            if (done || used.includes(tile.k))
                return;
            if (tile.ch.toLowerCase() !== letters[used.length].toLowerCase()) {
                play.miss();
                slip.current = true;
                setMiss((m) => m + 1);
                setShake(tile.k);
                setTimeout(() => setShake(null), 400);
                return;
            }
            put(tile, starsWon);
        };
        const help = () => {
            const tile = q.tiles.find((x) => !used.includes(x.k) && x.ch.toLowerCase() === letters[used.length].toLowerCase());
            if (!tile)
                return;
            slip.current = true;
            setMiss(miss + 1);
            put(tile, miss + 1 <= 1 ? 3 : miss + 1 <= 5 ? 2 : 1);
        };
        const again = () => { play.reset(); slip.current = false; setQs(deal()); setN(0); setUsed([]); setMiss(0); };
        if (!q)
            return React.createElement(GameEnd, { n: starsWon, play: play, onAgain: again });
        let at = -1;
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: n + (done ? 1 : 0), of: qs.length }),
            React.createElement("div", { className: "panel game-ask", key: n },
                q.c.pic && React.createElement("span", { className: "face-pic" + (done ? " jump" : ""), "aria-hidden": "true" }, q.c.pic),
                React.createElement("span", { className: q.base ? "face-word" : "muted" }, q.base ? t("spellPast", q.base) : q.c.fr),
                q.base && React.createElement("span", { className: "muted" }, q.c.fr),
                React.createElement("span", { className: "spell-word", role: "status", "aria-label": done ? q.word : `${used.length} / ${letters.length}` }, q.word.split("").map((ch, k) => {
                    if (!/[a-z]/i.test(ch))
                        return React.createElement("span", { key: k, className: "blank gap" }, ch);
                    at += 1;
                    return React.createElement("span", { key: k, className: "blank" + (at < used.length ? " full" : "") + (done ? " done" : ""), style: done ? { animationDelay: k * 0.05 + "s" } : null }, at < used.length ? ch : "");
                }))),
            React.createElement("div", { className: "letters" }, q.tiles.map((x, k) => React.createElement("button", { key: n + "-" + x.k, className: "letter tint-" + (k % 6) + (shake === x.k ? " shake" : ""), disabled: used.includes(x.k), onClick: () => tap(x) }, x.ch))),
            React.createElement("div", { className: "feedback", style: done ? { visibility: "hidden" } : null },
                canSpeak && !q.base && React.createElement("button", { className: "btn ghost sm", onClick: () => speak(q.word) },
                    React.createElement(Icon, { name: "volume", size: 16 }),
                    t("hearWord")),
                React.createElement("button", { className: "btn ghost sm", onClick: help }, t("hintLetter"))),
            n === 0 && React.createElement("p", { className: "hint", style: { marginTop: 12 } }, t("spellHow"))));
    }
    const POP_ROUNDS = 8;
    /* the balloons fly up and away, a little faster each round; when the right one gets away, the word comes back */
    function Balloons({ deck, onStars }) {
        const { t } = useT();
        const pool = deck.cards.filter((c) => c.pic);
        const make = (prev, again) => {
            const target = again || shuffle(pool.filter((c) => c.id !== prev))[0];
            const seen = new Set([target.pic]);
            const others = shuffle(pool).filter((c) => !seen.has(c.pic) && seen.add(c.pic)).slice(0, 3);
            return { target, options: shuffle([target, ...others]), waits: shuffle([0, 0.5, 1, 1.5]) };
        };
        const play = usePlay(), later = useLater();
        const [n, setN] = useState(0);
        const [round, setRound] = useState(() => make());
        const [missed, setMissed] = useState([]); // balloons already tried in this round
        const [lost, setLost] = useState(0); // times the right one flew away in this round
        const [clean, setClean] = useState(0);
        const [popped, setPopped] = useState(null);
        useEffect(() => { if (n < POP_ROUNDS)
            speak(round.target.en); }, [round]);
        const fresh = (r) => { setMissed([]); setPopped(null); setRound(r); };
        const begin = () => { play.reset(); setClean(0); setLost(0); setN(0); fresh(make()); };
        const pop = (c) => {
            if (popped || missed.includes(c.id))
                return;
            if (c.id !== round.target.id) {
                play.miss();
                setMissed((m) => [...m, c.id]);
                return;
            }
            const first = !missed.length && !lost, right = clean + (first ? 1 : 0);
            play.hit(first, "pop");
            setPopped(c.id);
            setClean(right);
            later(() => {
                if (n + 1 >= POP_ROUNDS) {
                    onStars(starsFor(right, POP_ROUNDS));
                    setN(POP_ROUNDS);
                    return;
                }
                setLost(0);
                setN(n + 1);
                fresh(make(round.target.id));
            }, 900);
        };
        const away = (c, e) => { if (e.animationName !== "bm-fly" || popped || c.id !== round.target.id)
            return; play.miss(); setLost(lost + 1); fresh(make(null, round.target)); };
        if (n >= POP_ROUNDS)
            return React.createElement(GameEnd, { n: starsFor(clean, POP_ROUNDS), play: play, onAgain: begin });
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: n + (popped ? 1 : 0), of: POP_ROUNDS }),
            React.createElement("div", { className: "pop-ask" },
                React.createElement("p", { className: "pop-word" }, canSpeak && !popped && !missed.length && !lost ? "👂" : round.target.en),
                canSpeak && React.createElement("button", { className: "btn ghost sm", onClick: () => speak(round.target.en) },
                    React.createElement(Icon, { name: "volume", size: 16 }),
                    t("hearAgain"))),
            React.createElement("div", { className: "sky", key: n + "-" + lost, style: { "--fly": 7.5 - n * 0.35 + lost * 1.5 + "s" } },
                React.createElement("span", { className: "cloud", "aria-hidden": "true" }, "\u2601\uFE0F"),
                React.createElement("span", { className: "cloud two", "aria-hidden": "true" }, "\u2601\uFE0F"),
                round.options.map((c, k) => (React.createElement("button", { key: c.id, className: `balloon tint-${(k + n) % 6} b${k}` + (popped === c.id ? " popped" : missed.includes(c.id) ? " missed" : ""), style: { animationDelay: round.waits[k] + "s" }, onClick: () => pop(c), onAnimationEnd: (e) => away(c, e), "aria-label": popped === c.id || missed.includes(c.id) ? c.en : t("balloonN", k + 1) },
                    React.createElement("span", { className: "bal" },
                        React.createElement("span", { "aria-hidden": "true" }, popped === c.id ? "💥" : c.pic)))))),
            n === 0 && React.createElement("p", { className: "hint", style: { marginTop: 10 } }, t(canSpeak ? "popHow" : "popHowRead"))));
    }
    function MatchVerbs({ deck, onStars }) {
        const { t } = useT();
        const deal = () => { const pairs = shuffle(matchPairs(deck)).slice(0, 5); return { pairs, right: shuffle(pairs) }; };
        const play = usePlay(), later = useLater();
        const [g, setG] = useState(deal);
        const [pick, setPick] = useState(null);
        const [found, setFound] = useState([]);
        const [miss, setMiss] = useState(0);
        const slip = useRef(false); // a wrong try for the verb picked now
        const [shake, setShake] = useState(null);
        const [over, setOver] = useState(false);
        const starsWon = miss <= 1 ? 3 : miss <= 4 ? 2 : 1;
        useEffect(() => { if (over)
            onStars(starsWon); }, [over]);
        const left = (p) => { chime("step", 0); setPick(p.id); speak(p.base); };
        const right = (p) => {
            if (!pick || found.includes(p.id))
                return;
            if (p.id === pick) {
                play.hit(!slip.current);
                slip.current = false;
                speak(`${p.base}, ${p.past}`);
                setFound((f) => [...f, p.id]);
                setPick(null);
                if (found.length + 1 === g.pairs.length)
                    later(() => setOver(true), 1500);
                return;
            }
            play.miss();
            slip.current = true;
            setMiss((m) => m + 1);
            setShake(p.id);
            setTimeout(() => setShake(null), 400);
        };
        const again = () => { play.reset(); slip.current = false; setG(deal()); setFound([]); setMiss(0); setPick(null); setOver(false); };
        if (over)
            return React.createElement(GameEnd, { n: starsWon, play: play, onAgain: again });
        const cls = (p) => (found.includes(p.id) ? ` found tint-${found.indexOf(p.id) % 6}` : "");
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: found.length, of: g.pairs.length }),
            React.createElement("div", { className: "match" },
                React.createElement("div", null, g.pairs.map((p) => React.createElement("button", { key: p.id, className: "opt match-opt" + cls(p) + (pick === p.id ? " picked" : ""), "aria-pressed": pick === p.id, disabled: found.includes(p.id), onClick: () => left(p) }, p.base))),
                React.createElement("div", null, g.right.map((p) => React.createElement("button", { key: p.id, className: "opt match-opt" + cls(p) + (shake === p.id ? " shake" : ""), disabled: found.includes(p.id), onClick: () => right(p) }, p.past)))),
            React.createElement("p", { className: "hint", style: { marginTop: 12 } }, t("matchHow"))));
    }
    /* Fill the gap, for the prepositions and conjunctions: the list's example sentence with its word taken out, and the French
       word as the clue, so only one answer fits. */
    function gapsOf(deck) {
        if (!FOLDERS.some((f) => f.gaps && f.id === deck.folder))
            return [];
        return deck.cards.map((c) => {
            const m = new RegExp("(^|[^A-Za-z'])(" + c.en + ")(?![A-Za-z'])", "i").exec(c.ex);
            if (!m)
                return null;
            const at = m.index + m[1].length;
            return { c, before: c.ex.slice(0, at), after: c.ex.slice(at + c.en.length) };
        }).filter(Boolean);
    }
    const GAP_ROUNDS = 8;
    function FillGap({ deck, onStars }) {
        const { t } = useT();
        const deal = () => shuffle(gapsOf(deck)).slice(0, GAP_ROUNDS).map((g) => (Object.assign(Object.assign({}, g), { options: shuffle([g.c, ...shuffle(deck.cards.filter((c) => c.id !== g.c.id)).slice(0, 3)]) })));
        const play = usePlay();
        const [qs, setQs] = useState(deal);
        const [n, setN] = useState(0);
        const [wrong, setWrong] = useState([]);
        const [right, setRight] = useState(false);
        const [clean, setClean] = useState(0);
        const q = qs[n];
        const tap = (c) => {
            if (right || wrong.includes(c.id))
                return;
            if (c.id !== q.c.id) {
                play.miss();
                setWrong((w) => [...w, c.id]);
                return;
            }
            play.hit(!wrong.length);
            setRight(true);
            speak(q.c.ex);
            if (!wrong.length)
                setClean((x) => x + 1);
        };
        const next = () => { if (n + 1 >= qs.length)
            onStars(starsFor(clean, qs.length)); setN(n + 1); setWrong([]); setRight(false); };
        const again = () => { play.reset(); setQs(deal()); setN(0); setWrong([]); setRight(false); setClean(0); };
        if (!q)
            return React.createElement(GameEnd, { n: starsFor(clean, qs.length), play: play, onAgain: again });
        return (React.createElement("div", null,
            React.createElement(PlayTop, { play: play, at: n + (right ? 1 : 0), of: qs.length }),
            React.createElement("div", { className: "panel game-ask", key: n },
                React.createElement("p", { className: "gap-line", lang: "en" },
                    q.before,
                    React.createElement("span", { className: "gap-word" + (right ? " done" : "") }, right ? q.c.en : "?"),
                    q.after),
                React.createElement("span", { className: "muted", lang: "fr" }, q.c.fr)),
            React.createElement("div", { className: "options" }, q.options.map((c) => {
                const ok = right && c.id === q.c.id, bad = wrong.includes(c.id);
                return React.createElement("button", { key: c.id, className: "opt" + (ok ? " right" : "") + (bad ? " wrong" : ""), disabled: right || bad, onClick: () => tap(c) },
                    React.createElement("span", null, c.en),
                    ok && React.createElement(Icon, { name: "check", size: 20, label: t("correctAnswer") }),
                    bad && React.createElement(Icon, { name: "x", size: 20, label: t("yourAnswer") }));
            })),
            React.createElement("div", { className: "feedback" }, right ? React.createElement(React.Fragment, null,
                canSpeak && React.createElement("button", { className: "btn ghost sm", onClick: () => speak(q.c.ex) },
                    React.createElement(Icon, { name: "volume", size: 16 }),
                    t("hearSentence")),
                React.createElement("button", { className: "btn", onClick: next }, n + 1 < qs.length ? t("nextQ") : t("seeScore"))) : React.createElement("p", { className: "hint" }, t("gapHow")))));
    }
    /* Race the hare: each right answer moves the student's tortoise, two steps once there are three in a row. The hare runs by
       the clock, naps twice as in the fable, and gets faster at each level won (bm:race = { <listId>: level }). */
    const RACE_STEPS = 14;
    const RACE_SECS = [55, 46, 39, 33, 28, 24, 21];
    /* what is asked: pictures to tap for a word heard, the past of a verb, or the English for a French word */
    function raceCards(deck) {
        const pics = deck.cards.filter((c) => c.pic);
        if (pics.length >= 4)
            return pics.map((c) => ({ id: c.id, ask: c.en, say: c.en, ans: c.pic, pic: true }));
        const verbs = matchPairs(deck);
        if (verbs.length >= 5)
            return verbs.map((v) => ({ id: v.id, ask: `${v.base} → ?`, say: v.base, ans: v.past }));
        return deck.cards.filter((c) => c.fr && !verbParts(c)).map((c) => ({ id: c.id, ask: c.fr, ans: c.en, fr: true }));
    }
    const hareAt = (u) => {
        const p = [[0, 0], [0.25, 0.35], [0.45, 0.35], [0.7, 0.72], [0.85, 0.72], [1, 1]], k = p.findIndex((x) => u <= x[0]);
        return k < 0 ? 1 : k === 0 ? 0 : p[k - 1][1] + ((u - p[k - 1][0]) / (p[k][0] - p[k - 1][0])) * (p[k][1] - p[k - 1][1]);
    };
    const hareNaps = (u) => (u > 0.25 && u < 0.45) || (u > 0.7 && u < 0.85);
    function Race({ deck, onStars }) {
        const { t } = useT();
        const cards = useMemo(() => raceCards(deck), [deck.id]);
        const make = (prev) => {
            const q = shuffle(cards.filter((c) => c.id !== prev))[0], seen = new Set([q.ans]);
            const others = shuffle(cards.filter((c) => c.ask !== q.ask)).filter((c) => !seen.has(c.ans) && seen.add(c.ans)).slice(0, 3);
            return { q, options: shuffle([q, ...others]) };
        };
        const play = usePlay(), later = useLater();
        const [level, setLevel] = useState(() => Math.max(1, Number((ls.get("bm:race", {}) || {})[deck.id]) || 1));
        const [phase, setPhase] = useState("ready"); // ready, run, home (someone arrived), end
        const [count, setCount] = useState(3);
        const [round, setRound] = useState(() => make());
        const [pos, setPos] = useState(0);
        const [time, setTime] = useState(0);
        const [mark, setMark] = useState(null); // the option just tapped
        const [won, setWon] = useState(false);
        const slip = useRef(false);
        const secs = RACE_SECS[Math.min(level, RACE_SECS.length) - 1] * (cards[0].pic ? 1 : 1.2);
        const u = Math.min(1, time / secs);
        useEffect(() => {
            if (phase !== "ready")
                return undefined;
            chime(count ? "tick" : "go");
            const id = setTimeout(() => (count ? setCount(count - 1) : setPhase("run")), count ? 700 : 450);
            return () => clearTimeout(id);
        }, [phase, count]);
        useEffect(() => {
            if (phase !== "run")
                return undefined;
            let last = Date.now();
            const id = setInterval(() => { const now = Date.now(), dt = Math.min(now - last, 400); last = now; if (!document.hidden)
                setTime((x) => x + dt / 1000); }, 200);
            return () => clearInterval(id);
        }, [phase]);
        useEffect(() => { if (phase === "run" && round.q.say)
            speak(round.q.say); }, [phase === "run", round]);
        const home = (win) => {
            setPhase("home");
            setWon(win);
            later(() => {
                onStars(win ? 3 : pos >= RACE_STEPS * 0.55 ? 2 : 1);
                if (win)
                    ls.set("bm:race", Object.assign(Object.assign({}, (ls.get("bm:race", {}) || {})), { [deck.id]: level + 1 }));
                setPhase("end");
            }, 1100);
        };
        useEffect(() => { if (phase === "run" && u >= 1)
            home(false); }, [u >= 1, phase]);
        const tap = (o) => {
            if (phase !== "run" || mark)
                return;
            setMark(o.id);
            if (o.id !== round.q.id) {
                play.miss();
                slip.current = true;
                later(() => setMark(null), 650);
                return;
            }
            const to = Math.min(RACE_STEPS, pos + (play.hit(!slip.current) >= 3 ? 2 : 1));
            slip.current = false;
            setPos(to);
            if (to >= RACE_STEPS) {
                home(true);
                return;
            }
            later(() => { setMark(null); setRound(make(round.q.id)); }, 420);
        };
        const again = (lv) => { play.reset(); slip.current = false; setLevel(lv); setPos(0); setTime(0); setMark(null); setRound(make(round.q.id)); setCount(3); setPhase("ready"); };
        if (phase === "end") {
            return (React.createElement(GameEnd, { n: won ? 3 : pos >= RACE_STEPS * 0.55 ? 2 : 1, play: play, title: t(won ? "raceWon" : "raceLost"), praise: won ? "You win!" : "So close!", onAgain: () => again(won ? level + 1 : level), again: won ? React.createElement(React.Fragment, null,
                    React.createElement(Icon, { name: "play", size: 16 }),
                    t("raceNext", level + 1)) : null }, won && React.createElement("p", { className: "muted" }, t("raceFaster"))));
        }
        const napping = phase === "run" && hareNaps(u), lane = (x) => ({ left: `calc(${x * 100}% - ${x * 48}px)` });
        return (React.createElement("div", null,
            React.createElement("div", { className: "game-bar" },
                React.createElement("strong", null, t("raceLevel", level)),
                React.createElement(PlayScore, { play: play })),
            React.createElement("div", { className: "race" + (phase === "ready" ? " ready" : "") },
                React.createElement("div", { className: "lane" },
                    React.createElement("span", { className: "racer hare" + (napping ? " nap" : phase === "run" ? " runs" : ""), style: lane(hareAt(u)) },
                        React.createElement("i", { "aria-hidden": "true" }, "\uD83D\uDC07"),
                        napping && React.createElement("em", { "aria-hidden": "true" }, "\uD83D\uDCA4"))),
                React.createElement("div", { className: "lane" },
                    React.createElement("span", { className: "racer", style: lane(pos / RACE_STEPS) },
                        React.createElement("span", { key: play.k, className: play.mood },
                            React.createElement(TortPic, { stage: playStage(), size: 48, close: true })))),
                React.createElement("span", { className: "race-end", "aria-hidden": "true" }),
                phase === "ready" && React.createElement("span", { className: "race-count", key: count, role: "status" }, count || t("raceGo"))),
            phase === "ready" ? React.createElement("p", { className: "race-how" }, t("raceHow")) : (React.createElement(React.Fragment, null,
                React.createElement("div", { className: "race-ask" },
                    React.createElement("span", { className: "face-word", lang: round.q.fr ? "fr" : "en" }, round.q.ask),
                    canSpeak && round.q.say && React.createElement("button", { className: "icon-btn", "aria-label": t("hearAgain"), onClick: () => speak(round.q.say) },
                        React.createElement(Icon, { name: "volume", size: 18 }))),
                React.createElement("div", { className: round.q.pic ? "pic-grid race-pics" : "options race-opts", key: round.q.id }, round.options.map((o, k) => {
                    const cls = mark === o.id ? (o.id === round.q.id ? " right" : " wrong shake") : "";
                    return round.q.pic
                        ? React.createElement("button", { key: o.id, className: "pic-opt" + cls, onClick: () => tap(o), "aria-label": t("pictureN", k + 1) },
                            React.createElement("span", { className: "pic-big", "aria-hidden": "true" }, o.ans))
                        : React.createElement("button", { key: o.id, className: "opt" + cls, onClick: () => tap(o) },
                            React.createElement("span", null, o.ans));
                }))))));
    }
    const GAMES = [
        { id: "race", pic: "🐇", title: "raceGame", sub: "raceSub", fits: (d) => raceCards(d).length >= 5, C: Race },
        { id: "listen", pic: "👂", title: "listenGame", sub: "listenSub", fits: (d) => d.cards.filter((c) => c.pic).length >= 4, C: ListenTap },
        { id: "pop", pic: "🎈", title: "popGame", sub: "popSub", fits: (d) => d.cards.filter((c) => c.pic).length >= 4, C: Balloons },
        { id: "memory", pic: "🧠", title: "memoryGame", sub: "memorySub", fits: (d) => d.cards.filter((c) => c.pic).length >= 4, C: Memory },
        { id: "match", pic: "🔗", title: "matchGame", sub: "matchSub", fits: (d) => matchPairs(d).length >= 5, C: MatchVerbs },
        { id: "gap", pic: "🧩", title: "gapGame", sub: "gapSub", fits: (d) => gapsOf(d).length >= 4, C: FillGap },
        { id: "spell", pic: "✏️", title: "spellGame", sub: "spellSub", fits: (d) => spellWords(d).length >= 3, C: Spell },
        { id: "quiz", pic: "❓", title: "quiz", sub: "quizSub", fits: (d) => d.cards.length >= 4, C: Quiz },
    ];
    const gamesFor = (deck) => GAMES.filter((g) => g.fits(deck));
    /* the three games a list starts with; verbs have no pictures, so they get others */
    const PLAY_FIRST = ["race", "pop", "memory", "gap", "match", "quiz", "listen", "spell"];
    const firstGames = (deck) => PLAY_FIRST.filter((id) => gamesFor(deck).some((g) => g.id === id)).slice(0, 3);
    /* pick = { ids: [listId], games: [gameId] or null for the first three }: what the form keeps, and what the lesson saves */
    function buildPlay(pick, data) {
        const fr = readyLists(data, "fr"), decks = readyLists(data, "en").filter((d) => pick && pick.ids.includes(d.id));
        const games = (pick && pick.games) || [...new Set(decks.flatMap(firstGames))];
        const lists = decks.map((d) => {
            const own = pick.games ? gamesFor(d).map((g) => g.id).filter((id) => games.includes(id)) : [];
            return { id: d.id, en: d.title, fr: (fr.find((x) => x.id === d.id) || d).title, g: own.length ? own : firstGames(d) };
        });
        return { games, lists };
    }
    function PlayPicker({ pick, onChange, kids, adults }) {
        const { data } = useCourses();
        if (!kids)
            return adults.length > 0 ? React.createElement("p", { className: "hint" },
                "Vocab games are for the kids. ",
                adults.length === 1 ? `${adults[0]} is` : "Everyone here is",
                " ticked Adult.") : null;
        if (!pick)
            return React.createElement("button", { type: "button", className: "btn ghost play-add", onClick: () => onChange({ ids: [], games: null }) },
                React.createElement("span", { "aria-hidden": "true" }, "\uD83C\uDFAE"),
                "Add Vocab games");
        const decks = readyLists(data, "en"), play = buildPlay(pick, data), steps = playSteps(play).length;
        const flip = (id) => onChange(Object.assign(Object.assign({}, pick), { ids: pick.ids.includes(id) ? pick.ids.filter((x) => x !== id) : [...pick.ids, id] }));
        const chip = (d) => React.createElement("button", { key: d.id, type: "button", "aria-pressed": pick.ids.includes(d.id), onClick: () => flip(d.id) },
            d.pictures && React.createElement("span", { "aria-hidden": "true" }, d.cards[0].pic),
            React.createElement("span", null, d.title));
        const fits = GAMES.filter((g) => decks.some((d) => pick.ids.includes(d.id) && g.fits(d)));
        const on = (g) => play.lists.some((d) => d.g.includes(g.id));
        const flipGame = (g) => { const now = fits.filter(on).map((x) => x.id); const next = now.includes(g.id) ? now.filter((x) => x !== g.id) : [...now, g.id]; if (next.length)
            onChange(Object.assign(Object.assign({}, pick), { games: next })); };
        const more = decks.filter((d) => !d.pictures);
        return (React.createElement("div", { className: "play-pick" },
            React.createElement("div", { className: "h-row" },
                React.createElement("p", { className: "form-title" }, "\uD83C\uDFAE Vocab games"),
                React.createElement("button", { type: "button", className: "link small", onClick: () => onChange(null) }, "Take out")),
            React.createElement("span", { className: "chip-pick-h" }, "Which words?"),
            React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Which words" }, decks.filter((d) => d.pictures).map(chip)),
            React.createElement("details", { className: "earlier", open: more.some((d) => pick.ids.includes(d.id)) || undefined },
                React.createElement("summary", null, "Verbs and more"),
                React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Verbs and more" }, more.map(chip))),
            pick.ids.length > 0 && (React.createElement(React.Fragment, null,
                React.createElement("span", { className: "chip-pick-h" }, "Which games?"),
                React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Which games" }, fits.map((g) => React.createElement("button", { key: g.id, type: "button", "aria-pressed": on(g), onClick: () => flipGame(g) },
                    React.createElement("span", { "aria-hidden": "true" }, g.pic),
                    React.createElement("span", null, STR.en[g.title])))),
                React.createElement("p", { className: "hint" },
                    steps === 1 ? "1 game" : `${steps} games`,
                    " in all. A game is done with 2 stars or more.",
                    adults.length > 0 ? ` ${adults.join(", ")} won't get the games: ticked Adult.` : "")))));
    }
    /* under a kid's homework: the games to win, and one big button that goes on with the next one */
    function PlayHomework({ lesson: l, me, onPlay }) {
        const { t, lang } = useT();
        const s = playState(l, tortOf(me.id));
        const next = s.steps.find((x) => !s.ok.has(x.key));
        return (React.createElement("div", { className: "hp" },
            React.createElement("p", { className: "hw-head" },
                t("hpTitle"),
                React.createElement("span", { className: "hp-n" },
                    s.got,
                    "/",
                    s.need)),
            React.createElement("div", { className: "hp-bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": s.need, "aria-valuenow": s.got, "aria-label": t("xOfY", s.got, s.need) },
                React.createElement("i", { style: { width: (s.need ? (s.got / s.need) * 100 : 0) + "%" } })),
            arr(l.play.lists).map((d) => (React.createElement("div", { key: d.id },
                React.createElement("p", { className: "hp-list" }, (lang === "fr" && d.fr) || d.en),
                React.createElement("ul", { className: "hp-steps" }, s.steps.filter((x) => x.list === d.id).map((x) => {
                    const g = GAMES.find((y) => y.id === x.game), ok = s.ok.has(x.key);
                    return g && React.createElement("li", { key: x.key },
                        React.createElement("button", { className: "tile " + tint(GAMES.indexOf(g) + 1) + (ok ? " is-won" : ""), onClick: () => onPlay(x), "aria-label": t(g.title) + (ok ? ", " + t("done") : "") },
                            React.createElement("span", { "aria-hidden": "true" }, ok ? "✅" : g.pic),
                            t(g.title)));
                }))))),
            s.done ? React.createElement("p", { className: "hp-say ok" },
                "\uD83C\uDF89 ",
                t("hpDone")) : next && React.createElement(React.Fragment, null,
                React.createElement("button", { className: "btn hp-go", onClick: () => onPlay(next) },
                    React.createElement(Icon, { name: "play", size: 18 }),
                    t("hpPlay")),
                React.createElement("p", { className: "hint" }, t("hpRule")))));
    }
    /* one homework game, then the next one that isn't won yet */
    function PlayScreen({ lesson, step, me, onStep, onBack, onDone }) {
        const { t, lang } = useT();
        const { status, data } = useCourses();
        const deck = useMemo(() => readyLists(data, lang).find((d) => d.id === step.list), [data, lang, step.list]);
        const game = GAMES.find((g) => g.id === step.game);
        const top = useRef(null);
        useEffect(() => { loadWordVoice(); }, []);
        useEffect(() => { if (deck)
            warmVoice(deck.cards.map((c) => c.en)); }, [deck]);
        useEffect(() => { if (top.current)
            window.scrollTo(0, Math.max(0, top.current.getBoundingClientRect().top + window.scrollY - 8)); }, [step.key]);
        const s = playState(lesson, tortOf(me.id));
        const at = s.steps.findIndex((x) => x.key === step.key);
        const goOn = [...s.steps.slice(at + 1), ...s.steps.slice(0, Math.max(0, at))].find((x) => !s.ok.has(x.key));
        const won = (n) => {
            saveStars(step.list, step.game, n);
            if (n < 2)
                return;
            tortPlayed(lesson, step.key);
            if (playState(lesson, tortOf(me.id)).done)
                onDone();
        };
        return (React.createElement("section", { ref: top, className: "game-screen" },
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                t("homework")),
            React.createElement("h2", { className: "h" }, game ? t(game.title) : ""),
            !deck || !game ? status !== "loading" && React.createElement(Empty, { text: t("offline") }) : (React.createElement(PlayCtx.Provider, { value: { id: deck.id, game: game.id, next: goOn ? GAMES.find((g) => g.id === goOn.game) : null, go: () => onStep(goOn), back: onBack, hw: { ok: s.ok.has(step.key), got: s.got, need: s.need, done: s.done } } },
                React.createElement(game.C, { key: step.key, deck: deck, onStars: won })))));
    }
    /* one word list: learn it with cards, then play. The same screen for students, the free trial and the teacher. */
    function Study({ deck, onBack, backLabel, print = null, who = null }) {
        const { t } = useT();
        const [mode, setMode] = useState(null);
        useEffect(() => { warmVoice(deck.cards.map((c) => c.en)); }, [deck.id]);
        /* a list or game starts at the top of the screen, past the notices and the Home Screen card */
        const top = useRef(null);
        useEffect(() => { if (top.current)
            window.scrollTo(0, Math.max(0, top.current.getBoundingClientRect().top + window.scrollY - 8)); }, [mode]);
        const games = gamesFor(deck);
        const game = games.find((g) => g.id === mode);
        /* after a game: the next one in the list that doesn't have its three stars yet */
        const after = game ? [...games, ...games].slice(games.indexOf(game) + 1, games.indexOf(game) + games.length) : [];
        const next = after.find((g) => (deckStars(deck.id)[g.id] || 0) < 3) || after[0];
        if (mode) {
            return (React.createElement("section", { ref: top, className: "game-screen" },
                React.createElement("button", { className: "back-link", onClick: () => setMode(null) },
                    React.createElement(Icon, { name: "left" }),
                    deck.title),
                React.createElement("h2", { className: "h" }, t(game ? game.title : "learnGame")),
                game ? React.createElement(PlayCtx.Provider, { value: { id: deck.id, game: game.id, next, go: () => setMode(next.id) } },
                    React.createElement(game.C, { key: deck.id + game.id, deck: deck, onStars: (n) => saveStars(deck.id, game.id, n) })) : React.createElement(Flashcards, { cards: deck.cards })));
        }
        const got = deckStars(deck.id);
        return (React.createElement("section", { ref: top },
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                backLabel || t("allLists")),
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, deck.title),
                React.createElement("span", { className: "star-count", "aria-label": t("starsHere", sumStars(deck.id), games.length * 3) },
                    React.createElement(Icon, { name: "star", size: 18 }),
                    sumStars(deck.id),
                    "/",
                    games.length * 3)),
            deck.pictures && (React.createElement("ul", { className: "hear-row" }, deck.cards.map((c) => React.createElement("li", { key: c.id },
                React.createElement(HearPic, { c: c }))))),
            React.createElement("button", { className: "folder tint-0 learn-card", onClick: () => setMode("cards") },
                React.createElement("span", { className: "folder-pic", "aria-hidden": "true" }, "\uD83D\uDCD6"),
                React.createElement("span", { className: "row-main" },
                    React.createElement("span", { className: "row-title" }, t("learnGame")),
                    React.createElement("span", { className: "row-sub" }, t("learnSub"))),
                React.createElement(Icon, { name: "right" })),
            React.createElement("p", { className: "day-name" }, t("games")),
            React.createElement("ul", { className: "tiles game-tiles" }, games.map((g, k) => (React.createElement("li", { key: g.id },
                React.createElement("button", { className: "tile " + tint(k + 1), onClick: () => setMode(g.id), "aria-label": `${t(g.title)}. ${t(g.sub)}. ${t("starsHere", got[g.id] || 0, 3)}` },
                    React.createElement("span", { "aria-hidden": "true" }, g.pic),
                    t(g.title),
                    React.createElement("em", null, t(g.sub)),
                    React.createElement(StarRow, { n: got[g.id] || 0 })))))),
            print && React.createElement("div", { className: "lib-print" },
                React.createElement(PrintLink, { file: print, name: deck.title }, t("printList"))),
            who));
    }
    /* tap a picture: it jumps, says its word and shows it */
    function HearPic({ c }) {
        const [n, setN] = useState(0);
        return (React.createElement("button", { className: "hear-pic", onClick: () => { speak(c.en); setN(n + 1); }, "aria-label": c.en },
            React.createElement("span", { key: n, className: n ? "jump" : "", "aria-hidden": "true" }, c.pic),
            React.createElement("small", null, c.en)));
    }
    /* The ready-made lists in courses.json are in Vocab, whatever a student's group, unless the teacher hid them (see hiddenFor). */
    function readyLists(data, lang) {
        return arr(data && data.wordLists).map((w) => ({
            id: w.id, ready: true, pictures: !!w.kids, folder: w.kids ? "pics" : w.kind || "verbs", title: (lang === "fr" && w.titleFr) || w.title.replace(/ \(pictures\)$/, ""), group: EVERYONE,
            cards: arr(w.cards).map((c, k) => (Object.assign({ id: w.id + "-" + k, en: c.en, fr: c.fr, ex: c.ex || "" }, (c.pic ? { pic: c.pic } : {})))),
        }));
    }
    /* Colors that go round a page, one per card, lesson unit or topic: .tint-0 to .tint-5 in styles.css. */
    const tint = (k) => "tint-" + (((k % 6) + 6) % 6);
    /* Vocab opens on one folder for each kind of list. The teacher had "My lists" taken out on 24 Dec 2026: lists they
       made before are still saved (content.decks), only not shown here. */
    const FOLDERS = [
        { id: "pics", title: "picLists", pic: "🖼️" },
        { id: "verbs", title: "verbLists", pic: "🏃", peek: "go · went · gone" },
        { id: "prepositions", title: "prepLists", pic: "📦", peek: "in · on · under", gaps: true },
        { id: "conjunctions", title: "conjLists", pic: "🔗", peek: "and · but · because", gaps: true },
    ];
    const folderTitle = (id) => (FOLDERS.find((f) => f.id === id) || FOLDERS[0]).title;
    /* Who sees what (28 Dec 2026): students/{code}.hide lists the word lists the teacher hid from that student. A student with
       no hide follows settings.vocabOff, what the teacher last chose for everyone. The free trial shows
       only the words with pictures (the teacher asked: no verbs, prepositions or conjunctions). */
    const hiddenFor = (r, off) => (r && Array.isArray(r.hide) ? r.hide : arr(off));
    function VocabFolders({ lists, folder, setFolder, onOpen }) {
        const { t } = useT();
        useEffect(() => { loadWordVoice(); }, []);
        const go = (f) => { setFolder(f); window.scrollTo(0, 0); };
        const only = lists.length > 0 && lists.every((d) => d.folder === lists[0].folder); // a single folder opens by itself
        const shown = only ? lists[0].folder : folder;
        const inside = lists.filter((d) => d.folder === shown);
        if (shown && inside.length) {
            return (React.createElement(React.Fragment, null,
                !only && React.createElement("button", { className: "back-link", onClick: () => go(null) },
                    React.createElement(Icon, { name: "left" }),
                    t("words")),
                React.createElement("h3", { className: "lib-title" }, t(folderTitle(shown))),
                shown !== "pics" ? (React.createElement("ul", { className: "folders" }, inside.map((d, k) => (React.createElement("li", { key: d.id },
                    React.createElement("button", { className: "folder slim " + tint(k), onClick: () => onOpen(d.id) },
                        React.createElement("span", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, d.title),
                            React.createElement("span", { className: "row-sub" }, t("nWords", d.cards.length))),
                        sumStars(d.id) > 0 && React.createElement("em", { className: "tile-stars" },
                            React.createElement(Icon, { name: "star", size: 13 }),
                            sumStars(d.id)),
                        React.createElement(Icon, { name: "right" }))))))) : (React.createElement("ul", { className: "tiles" }, inside.map((d, k) => React.createElement("li", { key: d.id },
                    React.createElement("button", { className: "tile " + tint(k), onClick: () => onOpen(d.id) },
                        React.createElement("span", { "aria-hidden": "true" }, d.cards[0].pic),
                        d.title,
                        sumStars(d.id) > 0 && React.createElement("em", { className: "tile-stars" },
                            React.createElement(Icon, { name: "star", size: 13 }),
                            sumStars(d.id)))))))));
        }
        const show = (list) => (list.length > 5 ? list.slice(3) : list).slice(0, 5).map((d) => d.cards[0].pic).join(" ");
        return (React.createElement("ul", { className: "folders" }, FOLDERS.map((f, k) => {
            const own = lists.filter((d) => d.folder === f.id);
            return own.length > 0 && (React.createElement("li", { key: f.id },
                React.createElement("button", { className: "folder " + tint(k), onClick: () => go(f.id) },
                    React.createElement("span", { className: "folder-pic", "aria-hidden": "true" }, f.pic),
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, t(f.title)),
                        React.createElement("span", { className: "row-sub" }, t(f.id === "pics" ? "nTopics" : "nLists", own.length)),
                        React.createElement("span", { className: "folder-peek", "aria-hidden": "true" }, f.peek || show(own))),
                    React.createElement(Icon, { name: "right" }))));
        })));
    }
    const deckPrint = (deck) => (deck.ready ? `lists/${deck.id}` : null);
    function WordsStudent({ me, prog = null, off = [] }) {
        const { t, lang } = useT();
        const { status, data } = useCourses();
        const [openId, setOpenId] = useState(null);
        const [folder, setFolder] = useState(null);
        const guest = me.id === "guest";
        const hide = guest ? [] : hiddenFor(me, off);
        const all = readyLists(data, lang).filter((d) => !guest || d.folder === "pics");
        const lists = all.filter((d) => !hide.includes(d.id));
        const deck = lists.find((d) => d.id === openId);
        const open = (id) => setOpenId(id);
        if (deck)
            return React.createElement(Study, { deck: deck, backLabel: folder && t(folderTitle(folder)), print: deckPrint(deck), onBack: () => setOpenId(null) });
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h" }, t("words")),
            !folder && React.createElement(Tortoise, { me: me, prog: prog }),
            me.level && !folder && React.createElement("p", { className: "level-chip" }, t("yourLevel", levelName(me.level, lang))),
            lists.length === 0 && status !== "loading" && React.createElement(Empty, { text: t(status === "error" ? "offline" : all.length ? "noneShown" : "noLists") }),
            React.createElement(VocabFolders, { lists: lists, folder: folder, setFolder: setFolder, onOpen: open })));
    }
    /* ---------- words: teacher ---------- */
    /* names hold for "Kids A" and one-to-one students alike */
    const vocabTargets = (roster) => {
        const byName = [...roster].sort((a, b) => String(a.name).localeCompare(String(b.name)));
        const groups = [...new Set(byName.filter((r) => !isSolo(r) && r.group).map((r) => r.group))].sort().filter((g) => byName.filter((r) => r.group === g).length > 1);
        return { byName, groups };
    };
    /* Vocab, "Who Sees What": pick everyone, a group or one student, then tick the lists they see. Saved at once. */
    function VocabWho({ lists, roster, off, onShow, start = "", onBack }) {
        const [target, setTarget] = useState(start);
        const { byName, groups } = vocabTargets(roster);
        const who = target.startsWith("g:") ? byName.filter((r) => !isSolo(r) && r.group === target.slice(2)) : target ? byName.filter((r) => "s:" + r.id === target) : byName;
        const sees = (d) => (who.length ? who.filter((r) => !hiddenFor(r, off).includes(d.id)).length : off.includes(d.id) ? 0 : 1);
        const all = who.length || 1;
        const pick = (id, label) => React.createElement("button", { key: id, type: "button", "aria-pressed": target === id, onClick: () => setTarget(id) }, label);
        return (React.createElement("section", { className: "vocab-who" },
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                "Vocabulary"),
            React.createElement("h3", { className: "lib-title" }, "Who Sees What"),
            React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Who" },
                pick("", "Everyone"),
                groups.map((g) => pick("g:" + g, g)),
                byName.map((r) => pick("s:" + r.id, r.name))),
            FOLDERS.map((f) => {
                const own = lists.filter((d) => d.folder === f.id);
                if (!own.length)
                    return null;
                const full = own.every((d) => sees(d) === all);
                return (React.createElement("div", { key: f.id, className: "who-folder" },
                    React.createElement("div", { className: "h-row" },
                        React.createElement("p", { className: "day-name" }, STR.en[f.title]),
                        React.createElement("button", { className: "link", onClick: () => onShow(target, own.map((d) => d.id), !full) }, full ? "Hide all" : "Show all")),
                    own.map((d) => {
                        const n = sees(d);
                        return (React.createElement("label", { key: d.id, className: "check" },
                            React.createElement("input", { type: "checkbox", checked: n === all, ref: (el) => { if (el)
                                    el.indeterminate = n > 0 && n < all; }, onChange: () => onShow(target, [d.id], n < all) }),
                            React.createElement("span", null,
                                d.title,
                                n > 0 && n < all && React.createElement("span", { className: "row-sub" },
                                    n,
                                    " of ",
                                    all,
                                    " students"))));
                    })));
            }),
            React.createElement("p", { className: "hint" }, "Ticked lists show in their Vocab. New students start with what you last chose for Everyone.")));
    }
    /* under a list on the teacher's side: tap a name to show or hide this list */
    function ListWho({ deck, roster, off, onShow }) {
        const { byName } = vocabTargets(roster);
        if (!byName.length)
            return null;
        const sees = (r) => !hiddenFor(r, off).includes(deck.id);
        const all = byName.every(sees);
        return (React.createElement("div", { className: "list-who" },
            React.createElement("p", { className: "day-name" }, "Who Sees This List"),
            React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Who sees this list" },
                React.createElement("button", { type: "button", "aria-pressed": all, onClick: () => onShow("", [deck.id], !all) }, "Everyone"),
                byName.map((r) => React.createElement("button", { key: r.id, type: "button", "aria-pressed": sees(r), onClick: () => onShow("s:" + r.id, [deck.id], !sees(r)) }, r.name)))));
    }
    function WordsTeacher({ openId, setOpenId, roster, saveRoster, settings, saveSettings, startWho = null, onGive }) {
        const { data } = useCourses();
        const [folder, setFolder] = useState(null);
        const [who, setWho] = useState(startWho);
        const lists = readyLists(data, "en");
        const deck = lists.find((d) => d.id === openId);
        const open = (id) => setOpenId(id);
        const off = arr(settings.vocabOff);
        /* target: "" for everyone (and new students), "g:<group>" or "s:<student id>" */
        const onShow = (target, ids, show) => {
            const change = (list) => (show ? list.filter((x) => !ids.includes(x)) : [...new Set([...list, ...ids])]);
            const hit = (r) => !target || (target.startsWith("g:") ? !isSolo(r) && r.group === target.slice(2) : r.id === target.slice(2));
            /* for everyone, only students with their own choices need a new record: the others follow the setting */
            const next = roster.map((r) => (hit(r) && (target || Array.isArray(r.hide)) ? Object.assign(Object.assign({}, r), { hide: change(hiddenFor(r, off)) }) : r));
            if (next.some((r, k) => r !== roster[k]))
                saveRoster(next);
            if (!target)
                saveSettings(Object.assign(Object.assign({}, settings), { vocabOff: change(off) }));
        };
        if (who !== null)
            return React.createElement(VocabWho, { lists: lists, roster: roster, off: off, onShow: onShow, start: who, onBack: () => { setWho(null); window.scrollTo(0, 0); } });
        if (deck)
            return React.createElement(Study, { deck: deck, backLabel: STR.en[folderTitle(deck.folder)], print: deckPrint(deck), onBack: () => setOpenId(null), who: React.createElement(React.Fragment, null,
                    React.createElement("button", { className: "btn ghost play-add", onClick: () => onGive(deck.id) },
                        React.createElement("span", { "aria-hidden": "true" }, "\uD83C\uDFAE"),
                        "Give these games as homework"),
                    React.createElement(ListWho, { deck: deck, roster: roster, off: off, onShow: onShow })) });
        return (React.createElement("section", null,
            React.createElement(VocabFolders, { lists: lists, folder: folder, setFolder: setFolder, onOpen: open }),
            !folder && React.createElement("button", { className: "btn ghost", onClick: () => { setWho(""); window.scrollTo(0, 0); } },
                React.createElement(Icon, { name: "users", size: 18 }),
                "Who Sees What")));
    }
    /* ---------- lessons & homework ---------- */
    /* The Library lesson a class lesson came from: lesson.plan is "<courseId>/<itemId>". Lessons saved before 24 Dec 2026 have
       no plan, so they are matched by the title and notes the Library filled in, and only when nothing else fits. */
    function planItemOf(l, data) {
        const all = arr(data && data.courses).flatMap((c) => arr(c.items).map((it) => ({ key: `${c.id}/${it.id}`, it })));
        if (l.plan)
            return all.find((x) => x.key === l.plan) || null;
        const same = all.filter((x) => x.it.send && x.it.send.title === l.title && String(x.it.send.notes || "").trim() === String(l.notes || "").trim());
        return l.notes && same.length === 1 ? same[0] : null;
    }
    /* The pages of a lesson its students can open and print. Teacher pages and certificates stay in the Library:
       sheets.student lists the page numbers for students when it isn't all of them, and those have their own "-student" PDF. */
    function LessonPages({ lesson }) {
        const { t } = useT();
        const { data } = useCourses();
        const [open, setOpen] = useState(false);
        const f = useMemo(() => planItemOf(lesson, data), [lesson, data]);
        if (!f || (!f.it.sheets && !f.it.send))
            return null;
        if (!f.it.sheets)
            return React.createElement("div", { className: "lesson-pages" },
                React.createElement(PrintLink, { file: `${f.key}-handout`, name: lesson.title }, t("lessonHandout")));
        const { file, pages, student } = f.it.sheets;
        const nums = student || pages.map((_, k) => k + 1);
        if (!nums.length)
            return null;
        return (React.createElement("div", { className: "lesson-pages" },
            React.createElement("button", { className: "btn ghost sm", "aria-expanded": open, onClick: () => setOpen((o) => !o) },
                React.createElement(Icon, { name: "print", size: 16 }),
                t("lessonPages", nums.length)),
            open && (React.createElement("div", { className: "sheets" },
                React.createElement("ul", { className: "sheet-row" }, nums.map((n) => React.createElement("li", { key: n },
                    React.createElement("img", { src: `sheets/${file}-${n}.webp`, alt: "", width: "360", height: "509" }),
                    React.createElement("span", null, pages[n - 1])))),
                React.createElement(PrintLink, { early: true, main: true, file: `sheets/${file}${student ? "-student" : ""}`, name: lesson.title }, t("printPages", nums.length))))));
    }
    function LessonEntry({ lesson: l, teacher = false, isDone = false, onToggle, onEdit, onDelete, onSaveToLibrary, voice, hwCheck = null, play = null }) {
        const { t, lang } = useT();
        const [libLevel, setLibLevel] = useState(null);
        const d = l.date ? parseISO(l.date) : null;
        const pastDue = l.due && l.due < todayISO();
        return (React.createElement("li", null,
            React.createElement("div", { className: "entry-date" }, d && React.createElement(React.Fragment, null,
                React.createElement("span", { className: "d-day" }, d.getDate()),
                React.createElement("span", { className: "d-mon" }, d.toLocaleDateString(LOCALE[lang], { month: "short" })))),
            React.createElement("div", { className: "entry-body" },
                React.createElement("h3", null,
                    l.autoTitle && !teacher ? t("hpName", arr(l.play.lists).map((d) => (lang === "fr" && d.fr) || d.en).join(", ")) : l.title,
                    l.sample && React.createElement("span", { className: "sample-tag" }, t("sampleTag"))),
                teacher && React.createElement("p", { className: "muted small" },
                    "For ",
                    lessonGroups(l).join(", ")),
                l.notes && React.createElement("p", { className: "notes" }, l.notes),
                !teacher && React.createElement(PracticeSay, { items: practiceItems(l.notes) }),
                React.createElement(LessonPages, { lesson: l }),
                l.homework && (React.createElement("div", { className: "hw" },
                    React.createElement("p", { className: "hw-head" },
                        t("homework"),
                        l.due && React.createElement("span", null, t("due", fmtDate(l.due, lang)))),
                    !l.onlyPlay && React.createElement("p", { className: "hw-text" }, l.homework),
                    teacher && l.play && React.createElement("p", { className: "hw-text" },
                        "\uD83C\uDFAE ",
                        playText(l)),
                    !teacher && onToggle && !l.onlyPlay && (React.createElement("button", { className: "btn sm" + (isDone ? " done" : ""), onClick: onToggle, "aria-pressed": isDone }, isDone ? React.createElement(React.Fragment, null,
                        React.createElement(Icon, { name: "check", size: 16 }),
                        t("done")) : t("markDone"))),
                    !teacher && !isDone && pastDue && React.createElement("p", { className: "late" }, t("pastDue")),
                    !teacher && voice && !l.onlyPlay && React.createElement(HomeworkAnswer, { lesson: l, voice: voice }),
                    !teacher && play,
                    teacher && hwCheck)),
                teacher && (React.createElement("div", { className: "entry-actions" },
                    React.createElement("button", { className: "btn ghost sm", onClick: onEdit },
                        React.createElement(Icon, { name: "pencil", size: 15 }),
                        "Edit"),
                    onSaveToLibrary && libLevel === null && React.createElement("button", { className: "btn ghost sm", onClick: () => setLibLevel(AUDIENCES[0]) }, "Save to library"),
                    React.createElement(ConfirmButton, { onConfirm: onDelete }))),
                teacher && libLevel !== null && (React.createElement("div", { className: "inline-add", style: { marginTop: 10, marginBottom: 0 } },
                    React.createElement("select", { className: "inp", "aria-label": "Who it's for", value: libLevel, onChange: (e) => setLibLevel(e.target.value) }, AUDIENCES.map((x) => React.createElement("option", { key: x, value: x }, x))),
                    React.createElement("button", { className: "btn sm", onClick: () => { onSaveToLibrary(libLevel); setLibLevel(null); } }, "Save"),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => setLibLevel(null) }, "Cancel"))))));
    }
    function GroupPicker({ id, groups, value, onChange, roster = [] }) {
        const all = [...new Set([...groups, ...value])];
        const who = (g) => roster.filter((r) => r.group === g).map((r) => r.name);
        const solo = useContext(SoloCtx);
        const chip = (g) => {
            const names = who(g);
            const sub = g === EVERYONE ? "all students" : names.length && !(names.length === 1 && names[0] === g) ? names.join(", ") : "";
            const on = value.includes(g);
            return (React.createElement("button", { key: g, type: "button", "aria-pressed": on, onClick: () => toggle(g) },
                on && React.createElement(Icon, { name: "check", size: 15 }),
                React.createElement("span", null, g),
                sub && React.createElement("span", { className: "chip-sub" }, sub)));
        };
        const toggle = (g) => {
            if (g === EVERYONE) {
                onChange(value.includes(EVERYONE) ? [] : [EVERYONE]);
                return;
            }
            const cur = value.filter((x) => x !== EVERYONE);
            onChange(cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]);
        };
        return (React.createElement("div", { className: "field" },
            React.createElement("span", { id: id + "-label" }, "For"),
            React.createElement("div", { id: id },
                React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": id + "-label" }, all.filter((g) => !solo.has(g)).map(chip)),
                all.some((g) => solo.has(g)) && (React.createElement(React.Fragment, null,
                    React.createElement("span", { className: "chip-pick-h" }, "One to one"),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "One-to-one students" }, all.filter((g) => solo.has(g)).map(chip))))),
            React.createElement("span", { className: "hint" }, value.length ? "Tap every student or group that gets this." : "Pick at least one student or group.")));
    }
    function LessonsTeacher({ lessons, groups, saveLessons, flash, db, userId, roster = [], voiceNotes = {}, progressMap = {}, plansH, hw, people = roster, start = null, openDeck = null, setOpenDeck = () => { }, saveRoster, settings, saveSettings }) {
        const [mode, setMode] = useState(() => (start && start.mode) || "lessons");
        const [form, setForm] = useState(null);
        const lib = useLibrary(db, userId);
        const voiceList = Object.values(voiceNotes);
        const newVoice = Object.values(voiceNotes).filter((v) => !v.heard).length;
        const pending = useRef(null);
        const [libKey, setLibKey] = useState(0); // tapping Library again goes back to its first page
        const blank = () => ({ id: null, date: todayISO(), groups: [groups[1] || EVERYONE], title: "", notes: "", homework: "", due: "" });
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        const { data } = useCourses();
        const chosenPeople = form ? studentsIn(arr(form.groups), people) : [];
        const adults = chosenPeople.filter(isAdult).map((r) => r.name);
        const kids = !!form && arr(form.groups).length > 0 && (!chosenPeople.length || adults.length < chosenPeople.length);
        const games = kids && form.play && form.play.ids.length && data ? buildPlay(form.play, data) : null;
        const onlyPlay = !!games && !form.homework.trim();
        const canSave = !!form && (!!form.title.trim() || !!games) && !!(form.homework.trim() || form.notes.trim() || games) && arr(form.groups).length > 0;
        /* Claude's whole answer pasted into Homework fills the title too */
        const updHomework = (e) => {
            const m = splitHomework(e.target.value);
            setForm(Object.assign(Object.assign({}, form), (m ? { title: m.title, homework: m.homework } : { homework: e.target.value })));
        };
        const submit = () => {
            const chosen = arr(form.groups).includes(EVERYONE) ? [EVERYONE] : arr(form.groups);
            if (!canSave || !chosen.length)
                return;
            const { groups: _old, play: _play, onlyPlay: _only, autoTitle: _auto } = form, rest = __rest(form, ["groups", "play", "onlyPlay", "autoTitle"]);
            const names = games ? games.lists.map((d) => d.en).join(", ") : "";
            const item = Object.assign(Object.assign({}, rest), { group: chosen[0], title: form.title.trim() || STR.en.hpName(names), notes: form.notes.trim(), homework: onlyPlay ? playText({ play: games }) : form.homework.trim() });
            if (games) {
                item.play = games;
                if (onlyPlay)
                    item.onlyPlay = true;
                if (!form.title.trim())
                    item.autoTitle = true;
            }
            if (chosen.length > 1)
                item.groups = chosen;
            const saved = saveLessons(form.id ? lessons.map((l) => (l.id === form.id ? item : l)) : [Object.assign(Object.assign({}, item), { id: uid() }), ...lessons]);
            if (saved === false)
                return; // the lists are still opening: keep the form so nothing typed is lost
            const pend = pending.current;
            pending.current = null;
            if (pend && !form.id && plansH.on) {
                const list = arr(plansH.plans[pend.studentId]);
                if (list.some((x) => x.id === pend.planId))
                    plansH.save(pend.studentId, list.map((x) => (x.id === pend.planId ? Object.assign(Object.assign({}, x), { used: form.date || todayISO() }) : x))).catch(() => { });
            }
            setForm(null);
            flash("Homework saved. Students can see it now.");
        };
        const saveToLib = (l, level) => lib.save({ id: uid(), title: l.title, level, notes: l.notes || "", homework: l.homework || "" })
            .then(() => flash(`Saved to your library under ${level}.`), () => flash("That didn't save. Check your connection and try again."));
        const usePlan = (p, opt = {}) => {
            const b = blank();
            pending.current = opt.studentId && opt.planId ? { studentId: opt.studentId, planId: opt.planId } : null;
            setMode("lessons");
            setForm(Object.assign(Object.assign(Object.assign({}, b), { groups: opt.group ? [opt.group] : b.groups, title: p.title || "", notes: p.notes || "", homework: p.homework || "" }), (p.plan ? { plan: p.plan } : {})));
            window.scrollTo(0, 0);
        };
        const sorted = [...lessons].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        return (React.createElement("section", null,
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, "Homework"),
                mode === "lessons" && !form && React.createElement("button", { className: "btn sm", onClick: () => setForm(blank()) },
                    React.createElement(Icon, { name: "plus", size: 16 }),
                    "New homework")),
            lib.on && (React.createElement("div", { className: "seg seg-lessons" },
                React.createElement("button", { "aria-pressed": mode === "lessons", onClick: () => setMode("lessons") }, "Homework"),
                React.createElement("button", { "aria-pressed": mode === "words", onClick: () => { pending.current = null; setMode("words"); } }, "Vocab"),
                React.createElement("button", { "aria-pressed": mode === "library", onClick: () => { pending.current = null; setMode("library"); setLibKey((k) => k + 1); } }, "Library"),
                React.createElement("button", { "aria-pressed": mode === "voice", onClick: () => { pending.current = null; setMode("voice"); } },
                    "Answers",
                    newVoice ? React.createElement("span", { className: "seg-count", "aria-label": `${newVoice} new` }, newVoice) : ""))),
            mode === "words" ? React.createElement(WordsTeacher, { openId: openDeck, setOpenId: setOpenDeck, roster: roster, saveRoster: saveRoster, settings: settings, saveSettings: saveSettings, startWho: start && start.who ? start.who : null, onGive: (id) => { pending.current = null; setOpenDeck(null); setMode("lessons"); setForm(Object.assign(Object.assign({}, blank()), { play: { ids: [id], games: null } })); window.scrollTo(0, 0); } })
                : mode === "voice" ? React.createElement(VoiceInbox, { notes: voiceNotes, progressMap: progressMap, roster: roster, flash: flash }) : mode === "library" ? (React.createElement("div", { className: "library" },
                    React.createElement(CourseLibrary, { key: libKey, startNav: libKey === 0 && start ? start.nav : null, progressMap: progressMap, saved: lib.items, onUse: usePlan, flash: flash, roster: roster, plansH: plansH, onRemoveSaved: (id) => lib.remove(id).catch(() => flash("That didn't save. Check your connection and try again.")) }))) : (React.createElement(React.Fragment, null,
                    form && (React.createElement("div", { className: "form" },
                        React.createElement(GroupPicker, { id: "lesson-for", groups: groups, roster: roster, value: arr(form.groups), onChange: (gs) => setForm(Object.assign(Object.assign({}, form), { groups: gs })) }),
                        React.createElement(PlayPicker, { pick: form.play || null, onChange: (play) => setForm(Object.assign(Object.assign({}, form), { play })), kids: kids, adults: adults }),
                        !form.id && React.createElement(HomeworkPrompt, null),
                        React.createElement(Field, { label: games ? "Title (optional)" : "Title" },
                            React.createElement("input", { id: "lesson-title", className: "inp", value: form.title, placeholder: games ? STR.en.hpName(games.lists.map((d) => d.en).join(", ")) : "Telling the time", onChange: upd("title") })),
                        React.createElement(Field, { label: games ? "Other homework (optional)" : "Homework" },
                            React.createElement("textarea", { id: "lesson-hw", className: "inp", rows: 5, value: form.homework, placeholder: "Write 5 sentences with the new words.", onChange: updHomework })),
                        React.createElement(Field, { label: "Notes to help them (optional)" },
                            React.createElement("textarea", { id: "lesson-notes", className: "inp", value: form.notes, placeholder: "New words, a short dialogue...", onChange: upd("notes") })),
                        React.createElement("div", { className: "grid2" },
                            React.createElement(Field, { label: "Date" },
                                React.createElement("input", { id: "lesson-date", className: "inp", type: "date", value: form.date, onChange: upd("date") })),
                            React.createElement(Field, { label: "Due date" },
                                React.createElement("input", { id: "lesson-due", className: "inp", type: "date", value: form.due, onChange: upd("due") }))),
                        React.createElement("div", { className: "form-actions" },
                            React.createElement("button", { className: "btn", onClick: submit, disabled: !canSave }, "Save homework"),
                            React.createElement("button", { className: "btn ghost", onClick: () => { pending.current = null; setForm(null); } }, "Cancel")))),
                    sorted.length === 0 && !people.length ? (!form && React.createElement(Empty, { text: "No homework yet. Tap New homework, or open Library to give one of your lessons." })) : (React.createElement(HomeworkByStudent, { lessons: sorted, people: people, hw: hw, voiceList: voiceList, progressMap: progressMap, flash: flash, onNew: (g) => { setForm(Object.assign(Object.assign({}, blank()), { groups: [g] })); window.scrollTo(0, 0); }, onEdit: (l) => { setForm(Object.assign(Object.assign({}, l), { groups: lessonGroups(l), title: l.autoTitle ? "" : l.title, homework: l.onlyPlay ? "" : l.homework, play: l.play ? { ids: arr(l.play.lists).map((d) => d.id), games: arr(l.play.games) } : null })); window.scrollTo(0, 0); }, onDelete: (l) => saveLessons(lessons.filter((x) => x.id !== l.id)), onSaveToLibrary: lib.on ? saveToLib : null }))))));
    }
    /* The teacher's homework list: one folder per student, by name, with their homework under the day it was given, newest first,
       and their own answers inside each one (the teacher asked, 24 Dec 2026). */
    function HomeworkByStudent({ lessons, people, hw, voiceList, progressMap, flash, onNew, onEdit, onDelete, onSaveToLibrary }) {
        const [who, setWho] = useState(null);
        const [openId, setOpenId] = useState(null);
        const checks = (hw && hw.checks) || {};
        const folders = people.map((r) => {
            const mine = lessons.filter((l) => givenTo(l, r));
            return { id: r.id, r, name: r.name, mine, open: mine.filter((l) => l.homework && !handedIn(hwStatus(l, r, checks, voiceList))).length };
        }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        const lost = lessons.filter((l) => !people.some((r) => givenTo(l, r)));
        if (lost.length)
            folders.push({ id: "none", r: null, name: "No student", mine: lost, open: 0 });
        return (React.createElement("ul", { className: "folders ans-folders" }, folders.map((p, k) => {
            const open = who === p.id;
            const last = p.mine[0] && p.mine[0].date;
            return (React.createElement("li", { key: p.id, style: { "--t": FOLDER_TINTS[k % FOLDER_TINTS.length] } },
                React.createElement("button", { className: "folder slim", "aria-expanded": open, onClick: () => { setWho(open ? null : p.id); setOpenId(null); } },
                    React.createElement(TortMini, { r: p.r }),
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" },
                            p.name,
                            React.createElement(TortCount, { r: p.r })),
                        React.createElement("span", { className: "row-sub" }, !p.mine.length ? "No homework yet" : `${p.r ? (p.open ? `${p.open} of ${p.mine.length} to do` : `All ${p.mine.length} done`) : `${p.mine.length} homework`}${last ? `. Last one ${fmtDate(last)}` : ""}`)),
                    React.createElement("span", { className: "ans-arrow" + (open ? " open" : ""), "aria-hidden": "true" }, "\u203A")),
                open && p.r && React.createElement("div", { className: "ans-new" },
                    React.createElement("button", { className: "btn ghost sm", onClick: () => onNew(p.r.group || EVERYONE) },
                        React.createElement(Icon, { name: "plus", size: 15 }),
                        "New homework for ",
                        p.r.group || p.name)),
                open && byDay(p.mine, (l) => l.date || "").map((d) => (React.createElement("div", { key: d.day, className: "ans-day" },
                    React.createElement("p", { className: "day-name" }, d.day ? longDate(d.day) : "No date"),
                    React.createElement("ul", { className: "rows" }, d.items.map((l) => {
                        const isOpen = openId === l.id;
                        const st = p.r && l.homework ? hwStatus(l, p.r, checks, voiceList) : null;
                        const sent = p.r ? voiceList.filter((v) => v.lessonId === l.id && v.sid === p.id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))) : [];
                        const others = p.r ? people.filter((x) => givenTo(l, x) && x.id !== p.id).map((x) => x.name) : [];
                        return (React.createElement("li", { key: l.id },
                            React.createElement("button", { className: "row-btn", "aria-expanded": isOpen, onClick: () => setOpenId(isOpen ? null : l.id) },
                                React.createElement("span", { className: "row-main" },
                                    React.createElement("span", { className: "row-title" },
                                        l.title,
                                        sent.some((v) => !v.heard) && React.createElement("span", { className: "new-chip" }, "New answer")),
                                    React.createElement("span", { className: "row-sub" },
                                        l.due ? `Due ${fmtDate(l.due)}` : "No due date",
                                        st !== null && React.createElement(React.Fragment, null,
                                            ". ",
                                            React.createElement("span", { className: "hw-st " + (st || "open") }, hwLabel(l, p.r, checks, st))))),
                                React.createElement(Icon, { name: isOpen ? "x" : "clipboard", size: 16 })),
                            isOpen && (React.createElement("div", { className: "hw-one" },
                                sent.length > 0 && React.createElement(React.Fragment, null,
                                    React.createElement("p", { className: "sub-h" },
                                        p.name,
                                        "'s ",
                                        sent.length > 1 ? "answers" : "answer"),
                                    React.createElement(AnswerRows, { items: sent, progressMap: progressMap, student: p.r, flash: flash, dated: true })),
                                React.createElement("ol", { className: "entries" },
                                    React.createElement(LessonEntry, { lesson: l, teacher: true, onEdit: () => onEdit(l), onDelete: () => onDelete(l), onSaveToLibrary: onSaveToLibrary && !l.onlyPlay ? (level) => onSaveToLibrary(l, level) : null, hwCheck: l.homework && p.r && hw && hw.on ? React.createElement(HomeworkCheck, { lesson: l, people: [p.r], hw: hw, voiceList: voiceList, flash: flash }) : null })),
                                others.length > 0 && React.createElement("p", { className: "hint" },
                                    "Also given to ",
                                    others.join(", "),
                                    ". If you edit or delete it, it changes for them too.")))));
                    })))))));
        })));
    }
    /* ---------- voice notes: a student's recorded homework, kept in Firestore in parts ---------- */
    const VOICE_PART = 700000;
    const blobToBase64 = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1] || ""); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b); });
    async function sendVoice(blob, secs, lesson, me) {
        const data = await blobToBase64(blob);
        const n = Math.ceil(data.length / VOICE_PART);
        if (!n || n > 6)
            throw new Error("too-long");
        const db = FB.db;
        const ref = db.collection("voice").doc(uid() + uid());
        const batch = db.batch();
        batch.set(ref, {
            sid: me.id, code: me.code, name: String(me.name || "").slice(0, 120), group: String(me.group || "").slice(0, 120),
            title: String(lesson.title || "").slice(0, 200), lessonId: String(lesson.id || "").slice(0, 60),
            mime: (blob.type || "audio/webm").slice(0, 40), secs: Math.round(secs), parts: n, at: new Date().toISOString(),
        });
        for (let k = 0; k < n; k++)
            batch.set(ref.collection("parts").doc(String(k)), { d: data.slice(k * VOICE_PART, (k + 1) * VOICE_PART) });
        await Promise.race([batch.commit(), new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 60000))]);
        return ref.id;
    }
    async function loadVoice(v, path = (k) => `voice/${v.id}/parts/${k}`) {
        const parts = await Promise.all(Array.from({ length: v.parts || 0 }, (_, k) => FB.db.doc(path(k)).get()));
        const b64 = parts.map((s) => (s.exists ? (s.data() || {}).d || "" : "")).join("");
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++)
            bytes[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: v.mime || "audio/mp4" }));
    }
    function deleteVoice(v) {
        const db = FB.db;
        const ref = db.doc("voice/" + v.id);
        const batch = db.batch();
        for (let k = 0; k < (v.parts || 0); k++)
            batch.delete(ref.collection("parts").doc(String(k)));
        batch.delete(ref);
        return batch.commit();
    }
    /* progress/{studentId}: skills the teacher ticked, and replies to voice notes. Students read their own. */
    function useProgressDoc(sid) {
        const [doc, setDoc] = useState(null);
        useEffect(() => {
            setDoc(null);
            if (!sid || !FB)
                return undefined;
            let un = () => { };
            try {
                un = FB.db.doc("progress/" + sid).onSnapshot((s) => setDoc(s.exists ? s.data() || {} : {}), () => setDoc({}));
            }
            catch (e) {
                setDoc({});
            }
            return () => un();
        }, [sid]);
        return doc;
    }
    /* has: only the documents that have this field */
    function useCollectionMap(path, on, has = "") {
        const [map, setMap] = useState({});
        const [ready, setReady] = useState(false);
        useEffect(() => {
            if (!on || !FB) {
                setMap({});
                setReady(false);
                return undefined;
            }
            let un = () => { };
            try {
                const all = FB.db.collection(path);
                un = (has ? all.where(has, ">", "") : all).onSnapshot((qs) => {
                    const next = {};
                    qs.docs.forEach((d) => { next[d.id] = Object.assign(Object.assign({}, (d.data() || {})), { id: d.id }); });
                    setMap(next);
                    setReady(true);
                }, () => setReady(true));
            }
            catch (e) {
                setReady(true);
            }
            return () => un();
        }, [path, on]);
        return { map, ready };
    }
    const saveReply = (sid, vid, reply) => FB.db.doc("progress/" + sid).set({ replies: { [vid]: reply }, updated: new Date().toISOString() }, { merge: true });
    /* The teacher's spoken reply (28 Dec 2026): reply.say = { id, parts, mime, secs }, the sound itself in progress/{id}-{n} { d }.
       It sits there because students can already open a progress document whose name they know, so no new rules are needed;
       without an "updated" field it stays out of the teacher's list (useCollectionMap). */
    async function saveSay(blob, secs) {
        const data = await blobToBase64(blob), n = Math.ceil(data.length / VOICE_PART), id = "say-" + uid() + uid();
        if (!n || n > 6)
            throw new Error("too-long");
        for (let k = 0; k < n; k++)
            await within(FB.db.doc(`progress/${id}-${k}`).set({ d: data.slice(k * VOICE_PART, (k + 1) * VOICE_PART) }), 60000);
        return { id, parts: n, mime: (blob.type || "audio/webm").slice(0, 40), secs: Math.round(secs) };
    }
    const loadSay = (say) => loadVoice({ parts: say.parts, mime: say.mime }, (k) => `progress/${say.id}-${k}`);
    const dropSay = (say) => { if (say && say.id)
        for (let k = 0; k < (say.parts || 0); k++)
            FB.db.doc(`progress/${say.id}-${k}`).delete().catch(() => { }); };
    function SayPlayer({ say, label, wait, fail }) {
        const [url, setUrl] = useState("");
        const [state, setState] = useState("");
        useEffect(() => () => { if (url)
            URL.revokeObjectURL(url); }, [url]);
        if (url)
            return React.createElement("audio", { controls: true, autoPlay: true, src: url, className: "voice-audio" });
        return (React.createElement(React.Fragment, null,
            React.createElement("button", { className: "btn ghost sm", disabled: state === "busy", onClick: () => { setState("busy"); loadSay(say).then(setUrl, () => setState("bad")); } },
                React.createElement(Icon, { name: "volume", size: 16 }),
                state === "busy" ? wait : `${label} · ${mmss(say.secs || 0)}`),
            state === "bad" && React.createElement("p", { className: "say-result error", role: "alert" }, fail)));
    }
    /* answers/{id}: a student's written homework, { sid, code, name, group, title, lessonId, text, at } (+ heard, replied by the teacher) */
    const ANSWER_MAX = 2000;
    async function sendAnswer(text, lesson, me) {
        const ref = FB.db.collection("answers").doc(uid() + uid());
        await Promise.race([
            ref.set({
                sid: me.id, code: me.code, name: String(me.name || "").slice(0, 120), group: String(me.group || "").slice(0, 120),
                title: String(lesson.title || "").slice(0, 200), lessonId: String(lesson.id || "").slice(0, 60),
                text: String(text).slice(0, ANSWER_MAX), at: new Date().toISOString(),
            }),
            new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 30000)),
        ]);
        return ref.id;
    }
    /* the teacher's copy of what a student handed in: a voice note or a written answer */
    const handInPath = (v) => (v.kind === "text" ? "answers/" : "voice/") + v.id;
    /* Speech to text in English, for saying an answer instead of typing it (the phone's keyboard microphone works too). */
    function useDictation(onText) {
        const { t } = useT();
        const [listening, setListening] = useState(false);
        const [err, setErr] = useState("");
        const ref = useRef(null);
        const cb = useRef(onText);
        cb.current = onText;
        useEffect(() => () => { try {
            if (ref.current)
                ref.current.abort();
        }
        catch (e) { /* stopped */ } }, []);
        const start = () => {
            setErr("");
            hushForMic();
            let r;
            try {
                r = new SpeechRec();
            }
            catch (e) {
                setErr(t("micNo"));
                return;
            }
            ref.current = r;
            r.lang = "en-US";
            r.interimResults = false;
            r.continuous = false;
            r.maxAlternatives = 1;
            let got = false;
            r.onresult = (e) => {
                got = true;
                let said = "";
                for (let i = e.resultIndex || 0; i < e.results.length; i++)
                    said += " " + e.results[i][0].transcript;
                said = said.trim();
                if (said)
                    cb.current(said);
            };
            r.onerror = (e) => { got = true; setErr(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("micBlocked") : e.error === "no-speech" ? t("micNothing") : t("micNo")); };
            r.onend = () => { setListening(false); if (!got)
                setErr(t("micNothing")); };
            try {
                r.start();
                setListening(true);
            }
            catch (e) {
                setErr(t("micNo"));
            }
        };
        const stop = () => { try {
            if (ref.current)
                ref.current.stop();
        }
        catch (e) { /* stopped */ } };
        return { on: !!SpeechRec, listening, err, start, stop };
    }
    const addSaid = (text, said) => {
        const before = String(text || "").replace(/\s+$/, "");
        const fresh = !before || /[.!?]$/.test(before);
        const piece = fresh ? said.charAt(0).toUpperCase() + said.slice(1) : said;
        return (before ? before + " " : "") + piece;
    };
    function HomeworkReply({ reply }) {
        const { t } = useT();
        return (React.createElement("div", { className: "voice-reply" },
            React.createElement("p", { className: "voice-stars", "aria-label": t("starsN", reply.stars || 0) }, Array.from({ length: reply.stars || 0 }, (_, k) => React.createElement(Icon, { key: k, name: "star", size: 20 }))),
            reply.stars === 3 && reply.off > 0 && React.createElement("p", { className: "coin-line" },
                React.createElement("span", { className: "coin on" }, "\uD83E\uDE99"),
                t("rewLine", fcfa(reply.off))),
            reply.note && React.createElement("p", { className: "voice-note" },
                "\u201C",
                reply.note,
                "\u201D"),
            reply.say && React.createElement(SayPlayer, { say: reply.say, label: t("sayListen"), wait: t("sayWait"), fail: t("offline") }),
            React.createElement("p", { className: "muted small" }, t("teacherReplied"))));
    }
    /* Writing an answer: kept on the phone as a draft until it's sent. In the free trial nothing is sent. */
    function WritePanel({ lesson, me, trial, onSent, onClose }) {
        const { t } = useT();
        const key = "bm:draft:" + lesson.id;
        const [text, setText] = useState(() => (trial ? "" : String(ls.get(key, "") || "")));
        const [busy, setBusy] = useState(false);
        const [err, setErr] = useState("");
        const [msg, setMsg] = useState("");
        const put = (v) => { setText(v); setMsg(""); if (!trial)
            ls.set(key, v); };
        const dict = useDictation((said) => setText((x) => { const v = addSaid(x, said).slice(0, ANSWER_MAX); if (!trial)
            ls.set(key, v); return v; }));
        const id = "answer-" + lesson.id;
        const send = async () => {
            const body = text.trim();
            if (!body)
                return;
            if (trial) {
                setMsg(t("trialWrittenSent"));
                return;
            }
            setBusy(true);
            setErr("");
            try {
                const aid = await sendAnswer(body, lesson, me);
                ls.set(key, "");
                onSent({ id: aid, at: new Date().toISOString(), text: body });
                onClose();
            }
            catch (e) {
                const why = (e && (e.code || e.message)) || "";
                setErr(/permission/i.test(why) ? t("writtenNotReady") : why === "slow" ? t("voiceSlow") : t("writtenFail"));
                setBusy(false);
            }
        };
        return (React.createElement("div", { className: "recorder write-panel" },
            React.createElement("label", { className: "sub-h", htmlFor: id }, t("writeLabel")),
            React.createElement("p", { className: "hint" }, dict.on ? t("writeHint") : t("writeHint").split(". ")[0] + "."),
            React.createElement("textarea", { id: id, className: "inp answer-box", rows: 4, maxLength: ANSWER_MAX, lang: "en", value: text, onChange: (e) => put(e.target.value) }),
            dict.on && (React.createElement("button", { type: "button", className: "btn ghost sm say-write" + (dict.listening ? " listening" : ""), onClick: dict.listening ? dict.stop : dict.start, "aria-pressed": dict.listening },
                React.createElement(Icon, { name: "mic", size: 16 }),
                dict.listening ? t("speakNow") : t("sayToWrite"))),
            dict.err && React.createElement("p", { className: "say-result error", role: "alert" }, dict.err),
            React.createElement("div", { className: "pay-actions" },
                React.createElement("button", { className: "btn", onClick: send, disabled: busy || !text.trim() }, busy ? t("sending") : t("sendTeacher")),
                React.createElement("button", { className: "btn ghost sm", onClick: onClose, disabled: busy }, t("cancel"))),
            msg && React.createElement("p", { className: "say-result good", role: "status" }, msg),
            err && React.createElement("p", { className: "say-result error", role: "alert" }, err)));
    }
    function VoicePanel({ lesson, me, onSent, onClose }) {
        const { t } = useT();
        const rec = useRecorder(120);
        const [busy, setBusy] = useState(false);
        const [err, setErr] = useState("");
        const send = async () => {
            setBusy(true);
            setErr("");
            try {
                const id = await sendVoice(rec.blob, rec.secs, lesson, me);
                onSent({ id, at: new Date().toISOString(), secs: rec.secs });
                rec.reset();
                onClose();
            }
            catch (e) {
                const why = (e && (e.code || e.message)) || "";
                setErr(why === "too-long" ? t("voiceTooLong") : /permission/i.test(why) ? t("voiceNotReady") : why === "slow" ? t("voiceSlow") : t("voiceFail"));
                setBusy(false);
            }
        };
        return (React.createElement("div", { className: "recorder" },
            React.createElement("p", { className: "hint" }, t("recordHint")),
            rec.state === "recording" ? (React.createElement("button", { className: "btn rec", onClick: rec.stop },
                React.createElement(Icon, { name: "stop", size: 16 }),
                t("stopRec"),
                " \u00B7 ",
                mmss(rec.secs))) : rec.state === "done" ? (React.createElement(React.Fragment, null,
                React.createElement("audio", { controls: true, src: rec.url, className: "voice-audio" }),
                React.createElement("div", { className: "pay-actions" },
                    React.createElement("button", { className: "btn", onClick: send, disabled: busy }, busy ? t("sending") : t("sendTeacher")),
                    React.createElement("button", { className: "btn ghost sm", onClick: rec.reset, disabled: busy }, t("recordAgain"))))) : (React.createElement("div", { className: "pay-actions" },
                React.createElement("button", { className: "btn", onClick: rec.start },
                    React.createElement(Icon, { name: "mic", size: 16 }),
                    t("startRec")),
                React.createElement("button", { className: "btn ghost sm", onClick: () => { rec.reset(); onClose(); } }, t("cancel")))),
            (rec.error || err) && React.createElement("p", { className: "say-result error", role: "alert" }, rec.error || err)));
    }
    /* Under each homework: the teacher's reply, what was sent, and "Write my answer" / "Record my answer". */
    function HomeworkAnswer({ lesson, voice }) {
        const { t, lang } = useT();
        const [panel, setPanel] = useState("");
        const trial = !!voice.trial;
        const me = voice.me;
        if (!trial && (!me || me.id === "guest" || !me.code))
            return null;
        const lastW = arr(voice.written).slice(-1)[0];
        const lastV = arr(voice.sent).slice(-1)[0];
        const day = (x) => fmtDate(String(x.at || "").slice(0, 10), lang);
        return (React.createElement("div", { className: "voice-hw" },
            trial ? React.createElement(TrialReply, null) : voice.reply && React.createElement(HomeworkReply, { reply: voice.reply }),
            lastW && panel !== "write" && (React.createElement("div", { className: "written-sent" },
                React.createElement("p", { className: "muted small voice-sent" },
                    React.createElement(Icon, { name: "check", size: 14 }),
                    t("writtenSent", day(lastW))),
                React.createElement("p", { className: "written-text" }, lastW.text))),
            lastV && panel !== "voice" && React.createElement("p", { className: "muted small voice-sent" },
                React.createElement(Icon, { name: "check", size: 14 }),
                t("voiceSent", day(lastV))),
            !panel && (React.createElement("div", { className: "answer-btns" },
                React.createElement("button", { className: "btn ghost sm", onClick: () => setPanel("write") },
                    React.createElement(Icon, { name: "pencil", size: 16 }),
                    lastW ? t("writeAnother") : t("writeAnswer")),
                canRecord && React.createElement("button", { className: "btn ghost sm", onClick: () => setPanel("voice") },
                    React.createElement(Icon, { name: "mic", size: 16 }),
                    trial ? t("trialTryRecord") : lastV ? t("recordAnother") : t("recordAnswer")))),
            panel === "write" && React.createElement(WritePanel, { lesson: lesson, me: me, trial: trial, onSent: voice.onWritten || (() => { }), onClose: () => setPanel("") }),
            panel === "voice" && (trial ? React.createElement(TrialRecorder, { onClose: () => setPanel("") }) : React.createElement(VoicePanel, { lesson: lesson, me: me, onSent: voice.onSent, onClose: () => setPanel("") }))));
    }
    /* Phrases worth saying out loud, taken from a lesson's notes: quoted phrases and the "New words" line. */
    function practiceItems(text) {
        const out = [];
        const add = (s) => {
            const x = String(s || "").trim().replace(/^[“"']+|[”"']+$/g, "").trim();
            if (x && /[a-z]/i.test(x) && x.length <= 80 && !out.some((y) => y.toLowerCase() === x.toLowerCase()))
                out.push(x);
        };
        String(text || "").split("\n").forEach((line) => {
            const m = line.match(/^\s*(new words|words|vocabulary|nouveaux mots|mots|vocabulaire)\s*:\s*(.+)$/i);
            if (m)
                m[2].replace(/[.\s]*\b(petite section|moyenne adds|grande adds)\b:?/gi, ",").split(/[,;]/).forEach((w) => { const x = w.replace(/\(.*?\)/g, "").replace(/[.!]+$/, "").trim(); if (x && x.split(/\s+/).length <= 4)
                    add(x); });
            (line.match(/[“"]([^“”"]{2,80})[”"]/g) || []).forEach((q) => add(q.slice(1, -1)));
        });
        return out.slice(0, 16);
    }
    function PracticeSay({ items }) {
        const { t } = useT();
        const [open, setOpen] = useState(false);
        if (!items.length || !canSpeak)
            return null;
        return (React.createElement("div", { className: "practice" },
            React.createElement("button", { className: "btn ghost sm", "aria-expanded": open, onClick: () => setOpen((o) => !o) },
                React.createElement(Icon, { name: "volume", size: 16 }),
                t("practiceTitle", items.length)),
            open && (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "hint" }, SpeechRec ? t("practiceHint") : t("practiceHintNoMic")),
                React.createElement("ul", { className: "practice-list" }, items.map((x) => (React.createElement("li", { key: x },
                    React.createElement("span", { className: "practice-text" }, x),
                    React.createElement("button", { className: "icon-btn", "aria-label": t("hearIt", x), onClick: () => speak(x) },
                        React.createElement(Icon, { name: "volume", size: 17 })),
                    SpeechRec && (canSay(x) ? React.createElement(SayIt, { text: x, compact: true }) : React.createElement("span", { className: "say-compact say-gap", "aria-hidden": "true" }))))))))));
    }
    /* The adults' homework game: eight coins to fill, one for each homework with 3 stars, and the money they take off. */
    const COINS = 8;
    function RewardCard({ me, prog, st }) {
        const { t } = useT();
        const all = rewardsOf(prog);
        const saved = all.reduce((a, x) => a + x.amount, 0);
        const now = st && st.off !== undefined ? st.off : saved;
        /* the newest rewards that make up what comes off this payment */
        const coins = [];
        let left = now;
        for (let k = all.length - 1; k >= 0 && left > 0; k--) {
            coins.unshift(all[k]);
            left -= all[k].amount;
        }
        const key = "bm:coins:" + me.id;
        const [fresh] = useState(() => all.length > (ls.get(key, 0) || 0));
        useEffect(() => { if (all.length)
            ls.set(key, all.length); }, [all.length]);
        const last = all[all.length - 1];
        return (React.createElement("div", { className: "reward" + (fresh ? " is-fresh" : "") },
            React.createElement("p", { className: "reward-t" }, t("rewTitle")),
            fresh && last && React.createElement("p", { className: "reward-won", role: "status" },
                "\uD83C\uDF89 ",
                t("rewWon", fcfa(last.amount))),
            React.createElement("p", { className: "reward-big" },
                now > 0 ? "− " : "",
                fcfa(now)),
            React.createElement("p", { className: "reward-sub" }, st && st.owed > 0 ? t("rewOwed", fcfa(st.owed)) : t("rewNext")),
            React.createElement("ul", { className: "coins", "aria-label": t("rewCoins", coins.length) }, Array.from({ length: Math.max(COINS, coins.length) }, (_, k) => (React.createElement("li", { key: k, className: "coin" + (coins[k] ? " on" : ""), title: coins[k] ? coins[k].title : undefined }, coins[k] ? num(coins[k].amount) : React.createElement(Icon, { name: "star", size: 16 }))))),
            React.createElement("p", { className: "reward-how" },
                t("rewHow"),
                saved > now ? " " + t("rewAll", fcfa(saved)) : "")));
    }
    function HomeworkStudent({ lessons, me, st = null, done, onToggle, prog, voiceSent = {}, onVoiceSent, written = {}, onWritten }) {
        const { t } = useT();
        const replies = Object.values((prog && prog.replies) || {});
        const replyFor = (id) => replies.filter((r) => r.lessonId === id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")))[0];
        const list = lessons.filter((l) => givenTo(l, me)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        useTortLive();
        const [play, setPlay] = useState(null); // the homework game on screen: { id: lesson, step }
        const y = useRef(0);
        const played = play && list.find((l) => l.id === play.id && playFor(l, me));
        if (played) {
            return React.createElement(PlayScreen, { lesson: played, step: play.step, me: me, onStep: (step) => setPlay({ id: played.id, step }), onBack: () => { setPlay(null); requestAnimationFrame(() => window.scrollTo(0, y.current)); }, onDone: () => { if (played.onlyPlay && !done[played.id])
                    onToggle(played.id); } });
        }
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h" }, t("homework")),
            me.rewards && prog && React.createElement(RewardCard, { me: me, prog: prog, st: st }),
            React.createElement(Tortoise, { me: me, prog: prog }),
            list.length === 0 ? React.createElement(Empty, { text: t("noLessons") }) : (React.createElement("ol", { className: "entries" }, list.map((l) => (React.createElement(LessonEntry, { key: l.id, lesson: l, isDone: !!done[l.id] || (!!l.onlyPlay && playState(l, tortOf(me.id)).done), onToggle: () => onToggle(l.id), play: playFor(l, me) && React.createElement(PlayHomework, { lesson: l, me: me, onPlay: (step) => { y.current = window.scrollY; setPlay({ id: l.id, step }); } }), voice: l.sample ? { trial: true } : me && me.id !== "guest" ? { me, sent: arr(voiceSent[l.id]), reply: replyFor(l.id), onSent: (x) => onVoiceSent(l.id, x), written: arr(written[l.id]), onWritten: (x) => onWritten(l.id, x) } : null })))))));
    }
    /* ---------- announcements ---------- */
    const activeNotice = (n, today) => !n.until || n.until >= today;
    function StudentNotices({ notices, me }) {
        const { t } = useT();
        const today = todayISO();
        const list = notices.filter((n) => forGroup(n.group, me.group) && activeNotice(n, today));
        if (!list.length)
            return null;
        return (React.createElement("div", { className: "notices", role: "region", "aria-label": t("announcement") }, list.map((n) => React.createElement("p", { key: n.id, className: "notice" },
            React.createElement(Icon, { name: "megaphone", size: 18 }),
            React.createElement("span", null, n.text)))));
    }
    function NoticesTeacher({ notices, groups, saveNotices, flash }) {
        const [form, setForm] = useState(null);
        const today = todayISO();
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        const submit = () => {
            const text = form.text.trim();
            if (!text)
                return;
            saveNotices([{ id: uid(), text, group: form.group, until: form.until }, ...notices]);
            setForm(null);
            flash("Announcement saved. Students see it now.");
        };
        return (React.createElement("section", { className: "notices-teacher" },
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, "Announcements"),
                !form && React.createElement("button", { className: "btn ghost sm", onClick: () => setForm({ text: "", group: EVERYONE, until: "" }) },
                    React.createElement(Icon, { name: "megaphone", size: 16 }),
                    "New")),
            form && (React.createElement("div", { className: "form" },
                React.createElement(Field, { label: "Message" },
                    React.createElement("textarea", { id: "notice-text", className: "inp", value: form.text, placeholder: "No class on Wednesday. See you Saturday!", onChange: upd("text") })),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: "For" },
                        React.createElement("select", { id: "notice-group", className: "inp", value: form.group, onChange: upd("group") },
                            React.createElement(GroupOptions, { groups: groups }))),
                    React.createElement(Field, { label: "Show until (optional)" },
                        React.createElement("input", { id: "notice-until", className: "inp", type: "date", min: today, value: form.until, onChange: upd("until") }))),
                React.createElement("p", { className: "hint" }, "Students see it at the top of the app until that date, or until you delete it."),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: submit, disabled: !form.text.trim() }, "Save announcement"),
                    React.createElement("button", { className: "btn ghost", onClick: () => setForm(null) }, "Cancel")))),
            notices.length === 0 ? (!form && React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Post a short message students see at the top of the app, like \"No class Wednesday\".")) : (React.createElement("ul", { className: "rows", style: { marginBottom: 8 } }, notices.map((n) => (React.createElement("li", { key: n.id, className: "notice-row" },
                React.createElement("div", { className: "row-main" },
                    React.createElement("span", { className: "notes", style: { marginTop: 0 } }, n.text),
                    React.createElement("span", { className: "row-sub" },
                        "For ",
                        n.group || EVERYONE,
                        ", ",
                        !n.until ? "until you delete it" : activeNotice(n, today) ? `until ${fmtDate(n.until)}` : "ended")),
                React.createElement(ConfirmButton, { iconOnly: true, label: "Delete announcement", onConfirm: () => saveNotices(notices.filter((x) => x.id !== n.id)) }))))))));
    }
    /* ---------- classes ---------- */
    function Classes({ schedule, changes = [], saveChanges, notices = [], saveNotices, isTeacher = false, me, groups = [EVERYONE], saveSchedule, flash, roster = [], att, st, updated, lessons = [] }) {
        const { t, lang } = useT();
        const [form, setForm] = useState(null);
        const [logFor, setLogFor] = useState(null);
        const [formErr, setFormErr] = useState("");
        const [changeFor, setChangeFor] = useState(null);
        const today = todayISO();
        const now = new Date();
        const ti = (now.getDay() + 6) % 7;
        const markable = isTeacher && att && att.on;
        const slots = isTeacher ? schedule : schedule.filter((s) => forGroup(s.group, me.group));
        const slotIds = new Set(slots.map((s) => s.id));
        const myChanges = changes.filter((c) => slotIds.has(c.slot));
        const next = upcomingClasses(slots, myChanges, now)[0];
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        const placeOf = (s) => s.place || (s.link ? t("online") : t("placeNotSet"));
        const fail = () => flash("That didn't save. Check your connection and try again.");
        /* Each picked day keeps its own start time; a newly ticked day starts with the last time used. */
        const timeOf = (k) => (form.times && form.times[k]) || form.start;
        const toggleDay = (k) => {
            if (form.days.includes(k)) {
                setForm(Object.assign(Object.assign({}, form), { days: form.days.filter((d) => d !== k) }));
                return;
            }
            const last = form.days.length ? timeOf(form.days[form.days.length - 1]) : form.start;
            setForm(Object.assign(Object.assign({}, form), { days: [...form.days, k], times: Object.assign(Object.assign({}, (form.times || {})), { [k]: (form.times && form.times[k]) || last }) }));
        };
        const setTime = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { start: e.target.value, times: Object.assign(Object.assign({}, (form.times || {})), { [k]: e.target.value }) }));
        /* Each picked day is saved as its own class, so one day can still be cancelled, moved or edited alone. */
        const submit = () => {
            const days = [...new Set(arr(form.days).map(Number))].sort((a, b) => a - b);
            if (!days.length) {
                setFormErr("Pick at least one day.");
                return;
            }
            const noTime = days.find((d) => !timeOf(d));
            if (noTime !== undefined) {
                setFormErr(`Add a start time for ${DAYS.en[noTime]}.`);
                return;
            }
            const link = form.link.trim();
            if (link && !isLink(link)) {
                setFormErr("An online link must start with https:// and have no spaces.");
                return;
            }
            const group = form.group === NEW_GROUP ? String(form.newGroup || "").trim() : form.group;
            if (!group) {
                setFormErr("Type a name for the new group.");
                return;
            }
            if (group === NEW_GROUP) {
                setFormErr("Pick another name for the group.");
                return;
            }
            const base = { group, minutes: Number(form.minutes) || 60, place: form.place.trim() };
            if (link)
                base.link = link;
            const slotFor = (d, id) => (Object.assign(Object.assign({ id }, base), { day: d, start: timeOf(d) }));
            let next = schedule;
            let rest = days;
            if (form.id) {
                const orig = schedule.find((x) => x.id === form.id);
                const keep = orig && days.includes(Number(orig.day)) ? Number(orig.day) : days[0];
                next = schedule.map((x) => (x.id === form.id ? slotFor(keep, form.id) : x));
                rest = days.filter((d) => d !== keep);
            }
            const already = (d) => next.some((x) => x.group === base.group && Number(x.day) === d && x.start === timeOf(d));
            const added = rest.filter((d) => !already(d)).map((d) => slotFor(d, uid()));
            if (!form.id && !added.length) {
                setFormErr("That class is already on the schedule.");
                return;
            }
            saveSchedule([...next, ...added]);
            const n = (form.id ? 1 : 0) + added.length;
            setForm(null);
            setFormErr("");
            flash(n > 1 ? `${n} classes saved.` : "Class saved.");
        };
        /* Mark taught opens a short form: who came, notes, and a message for absent students' families. */
        const recOf = (key) => recordsOf(att, key, today);
        const taughtButton = (key, s, start) => {
            if (!markable || !roster.some((r) => forGroup(s.group, r.group)))
                return null;
            const rec = recOf(key);
            const logged = rec.taken.length + rec.absent.length > 0;
            return (React.createElement("button", { className: "btn sm" + (logged ? " done" : " ghost"), "aria-expanded": logFor === key, onClick: () => setLogFor(logFor === key ? null : key) }, logged ? React.createElement(React.Fragment, null,
                React.createElement(Icon, { name: "check", size: 16 }),
                logSummary(rec)) : "Mark taught"));
        };
        const logForm = (key, s, start) => (logFor === key && markable
            ? React.createElement(ClassLog, { occ: { s, key, date: today, start }, people: roster, att: att, lessons: lessons, flash: flash, onClose: () => setLogFor(null) }) : null);
        const saveChange = (s, existing, v) => {
            const c = existing ? Object.assign(Object.assign({}, existing), { makeup: v.makeup }) : { id: uid(), slot: s.id, date: v.date, note: v.note, makeup: v.makeup, resolved: false };
            saveChanges(existing ? changes.map((x) => (x.id === c.id ? c : x)) : [...changes, c]);
            const until = c.makeup && c.makeup.date > c.date ? c.makeup.date : c.date;
            saveNotices([{ id: uid(), text: changeNotice(c, s), group: s.group, until, change: c.id }, ...notices.filter((n) => n.change !== c.id)]);
            setChangeFor(null);
            flash(c.makeup ? "Class moved, and the group has an announcement." : "Class cancelled, and the group has an announcement.");
        };
        const undoChange = (c) => { saveChanges(changes.filter((x) => x.id !== c.id)); saveNotices(notices.filter((n) => n.change !== c.id)); flash("Change removed."); };
        const visibleChanges = myChanges.filter((c) => c.date >= today || (c.makeup && c.makeup.date >= today))
            .sort((a, b) => (a.makeup && a.makeup.date >= today ? a.makeup.date : a.date).localeCompare(b.makeup && b.makeup.date >= today ? b.makeup.date : b.date));
        const owed = isTeacher ? changes.filter((c) => !c.makeup && !c.resolved && slotIds.has(c.slot)) : [];
        const dayOrder = [0, 1, 2, 3, 4, 5, 6].map((k) => (ti + k) % 7);
        const thisMonth = monthKey(now);
        const showSt = !isTeacher && st && (st.k === "pack" || st.m === thisMonth) && st.total > 0;
        const changeSlot = changeFor && schedule.find((s) => s.id === changeFor.slot);
        return (React.createElement("section", null,
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, isTeacher ? "Classes" : t("myClasses")),
                isTeacher && !form && !changeFor && (React.createElement("button", { className: "btn sm", onClick: () => { setFormErr(""); setForm({ id: null, group: groups[1] || EVERYONE, days: [ti], times: { [ti]: "16:00" }, start: "16:00", minutes: 60, place: "", link: "" }); } },
                    React.createElement(Icon, { name: "plus", size: 16 }),
                    "Add class"))),
            form && (React.createElement("div", { className: "form" },
                React.createElement(Field, { label: "Group" },
                    React.createElement("select", { id: "class-group", className: "inp", value: form.group, onChange: upd("group") },
                        React.createElement(GroupOptions, { groups: groups, extra: form.group === NEW_GROUP ? null : form.group }),
                        React.createElement("option", { value: NEW_GROUP }, "+ New group\u2026"))),
                form.group === NEW_GROUP && (React.createElement(Field, { label: "Name of the new group" },
                    React.createElement("input", { id: "class-new-group", className: "inp", maxLength: 40, placeholder: "Adultes du samedi", value: form.newGroup || "", onChange: (e) => { setFormErr(""); setForm(Object.assign(Object.assign({}, form), { newGroup: e.target.value })); } }))),
                form.group === NEW_GROUP && React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Students join it when you type the same group name for them in Students. You can show its free places on your Join page (Business \u2192 Join page)."),
                React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "class-days-label" }, "Days"),
                    React.createElement("div", { className: "day-pick", role: "group", "aria-labelledby": "class-days-label" }, DAYS.en.map((d, k) => (React.createElement("button", { key: d, type: "button", "aria-label": d, "aria-pressed": form.days.includes(k), onClick: () => toggleDay(k) }, d.slice(0, 3))))),
                    React.createElement("span", { className: "hint" }, form.id ? "Tap another day to add this class on that day too, with its own start time." : "Tap every day this group meets. Each day can have its own start time, and each becomes its own class, so you can still cancel or move one day alone.")),
                form.days.length > 1 && (React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "class-times-label" }, "Start time for each day"),
                    React.createElement("div", { className: "day-times", role: "group", "aria-labelledby": "class-times-label" }, [...form.days].sort((a, b) => a - b).map((k) => (React.createElement("label", { key: k, className: "day-time" },
                        React.createElement("span", null, DAYS.en[k]),
                        React.createElement("input", { id: "class-start-" + k, className: "inp", type: "time", value: timeOf(k), onChange: setTime(k) }))))))),
                React.createElement("div", { className: "grid2" },
                    form.days.length <= 1 && React.createElement(Field, { label: "Starts at" },
                        React.createElement("input", { id: "class-start", className: "inp", type: "time", value: form.days.length ? timeOf(form.days[0]) : form.start, onChange: form.days.length ? setTime(form.days[0]) : upd("start") })),
                    React.createElement(Field, { label: "Minutes" },
                        React.createElement("input", { id: "class-min", className: "inp", type: "number", inputMode: "numeric", min: "15", step: "15", value: form.minutes, onChange: upd("minutes") }))),
                React.createElement(Field, { label: "Where" },
                    React.createElement("input", { id: "class-place", className: "inp", placeholder: "School, home or online", value: form.place, onChange: upd("place") })),
                React.createElement(Field, { label: "Online class link (optional)" },
                    React.createElement("input", { id: "class-link", className: "inp", type: "url", inputMode: "url", placeholder: "https://meet.google.com/...", value: form.link, onChange: upd("link") })),
                React.createElement("p", { className: "hint" }, "Paste a Google Meet or Zoom link and students get a Join button."),
                formErr && React.createElement("p", { className: "err", role: "alert" }, formErr),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: submit }, form.days.length > 1 ? `Save ${form.days.length} classes` : "Save class"),
                    React.createElement("button", { className: "btn ghost", onClick: () => { setForm(null); setFormErr(""); } }, "Cancel")))),
            changeSlot && (React.createElement(ChangeForm, { key: changeFor.slot + (changeFor.change ? changeFor.change.id : ""), slot: changeSlot, change: changeFor.change, onSave: (v) => saveChange(changeSlot, changeFor.change, v), onCancel: () => setChangeFor(null) })),
            showSt && (React.createElement("div", { className: "status-card" },
                React.createElement("strong", { className: st.left <= 0 || st.fin ? "out" : "" }, st.k === "pack"
                    ? (st.fin ? t("packDone", st.total) : t("packLeft", st.left, st.total))
                    : st.left >= 0 ? t("classesLeft", st.left, st.total, monthLabel(st.m, lang)) : t("extraClasses", -st.left, monthLabel(st.m, lang))),
                updated && React.createElement("span", { className: "muted small" }, t("updatedOn", fmtShort(updated.slice(0, 10), lang))))),
            next ? (React.createElement("div", { className: "panel rings next" },
                React.createElement("p", { className: "muted small" },
                    isTeacher ? "Next class" : t("nextClass"),
                    next.makeup ? ` (${isTeacher ? "make-up" : t("makeupLabel").toLowerCase()})` : ""),
                React.createElement("p", { className: "next-when" }, whenLabel(next.at, t, lang)),
                React.createElement("p", { className: "muted" }, [isTeacher ? next.s.group : null, placeOf(next.s)].filter(Boolean).join(", ")),
                next.s.link && React.createElement("a", { className: "btn join", href: next.s.link, target: "_blank", rel: "noopener noreferrer" },
                    React.createElement(Icon, { name: "video", size: 18 }),
                    t("joinClass")))) : (!form && React.createElement(Empty, { text: isTeacher ? "Add your weekly classes so you and your students always know what's next." : t("noClasses") })),
            visibleChanges.length > 0 && (React.createElement("div", { className: "changes" },
                React.createElement("p", { className: "sub-h" }, isTeacher ? "Cancelled and moved classes" : t("changesTitle")),
                React.createElement("ul", null, visibleChanges.map((c) => {
                    const s = schedule.find((x) => x.id === c.slot);
                    if (!s)
                        return null;
                    return (React.createElement("li", { key: c.id },
                        React.createElement("div", { className: "row-main" },
                            isTeacher && React.createElement("span", { className: "row-title" }, s.group),
                            React.createElement("span", { className: isTeacher ? "row-sub" : "change-line" }, t("cancelledOn", fmtDate(c.date, lang), s.start)),
                            c.makeup && React.createElement("span", { className: isTeacher ? "row-sub" : "change-line" }, t("makeupOn", fmtDate(c.makeup.date, lang), c.makeup.start)),
                            !isTeacher && c.note && React.createElement("span", { className: "row-sub" }, c.note)),
                        isTeacher && (React.createElement("span", { className: "slot-actions" },
                            c.makeup && c.makeup.date === today && taughtButton(c.id, s, c.makeup.start),
                            React.createElement(ConfirmButton, { iconOnly: true, label: "Undo this change", onConfirm: () => undoChange(c) }))),
                        isTeacher && c.makeup && c.makeup.date === today && logForm(c.id, s, c.makeup.start)));
                })))),
            owed.length > 0 && (React.createElement("div", { className: "changes" },
                React.createElement("p", { className: "sub-h" }, "Make-up classes you owe"),
                React.createElement("ul", null, owed.map((c) => {
                    const s = schedule.find((x) => x.id === c.slot);
                    if (!s)
                        return null;
                    return (React.createElement("li", { key: c.id },
                        React.createElement("div", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, s.group),
                            React.createElement("span", { className: "row-sub" },
                                "Cancelled ",
                                fmtDate(c.date),
                                " at ",
                                s.start)),
                        React.createElement("span", { className: "slot-actions" },
                            React.createElement("button", { className: "btn ghost sm", onClick: () => { setForm(null); setChangeFor({ slot: s.id, change: c }); window.scrollTo(0, 0); } }, "Schedule make-up"),
                            React.createElement("button", { className: "btn ghost sm", onClick: () => saveChanges(changes.map((x) => (x.id === c.id ? Object.assign(Object.assign({}, x), { resolved: true }) : x))) }, "Done"))));
                })))),
            markable && slots.length > 0 && React.createElement("p", { className: "hint" }, "Tap Mark taught after today's class to note who came and what you did. To log a class on another day, use Today or open the student in Students."),
            dayOrder.map((d) => {
                const list = slots.filter((s) => Number(s.day) === d).sort((a, b) => a.start.localeCompare(b.start));
                if (!list.length)
                    return null;
                const dayName = isTeacher ? DAYS.en[d] : cap(DAYS[lang][d]);
                return (React.createElement("div", { key: d, className: "day-block" },
                    React.createElement("p", { className: "day-name" + (d === ti ? " today" : "") }, d === ti ? t("todayDay", isTeacher ? DAYS.en[d] : DAYS[lang][d]) : dayName),
                    list.map((s) => {
                        const cancelledToday = d === ti && changes.some((c) => c.slot === s.id && c.date === today);
                        return (React.createElement(React.Fragment, { key: s.id },
                            React.createElement("div", { className: "slot" },
                                React.createElement("span", { className: "slot-time" }, t("timeRange", s.start, addMin(s.start, s.minutes))),
                                React.createElement("span", { className: "slot-main" },
                                    isTeacher && React.createElement("span", { className: "row-title" }, s.group),
                                    React.createElement("span", { className: "row-sub" }, placeOf(s))),
                                React.createElement("span", { className: "slot-actions" },
                                    s.link && React.createElement("a", { className: "btn ghost sm", href: s.link, target: "_blank", rel: "noopener noreferrer" },
                                        React.createElement(Icon, { name: "video", size: 16 }),
                                        t("join")),
                                    d === ti && !cancelledToday && taughtButton(s.id, s, s.start),
                                    isTeacher && React.createElement("button", { className: "btn ghost sm", onClick: () => { setForm(null); setChangeFor({ slot: s.id, change: null }); window.scrollTo(0, 0); } }, "Cancel or move"),
                                    isTeacher && React.createElement("button", { className: "icon-btn sm-icon", "aria-label": "Edit class", onClick: () => { setChangeFor(null); setFormErr(""); setForm({ id: s.id, group: s.group, days: [Number(s.day)], times: { [Number(s.day)]: s.start }, start: s.start, minutes: s.minutes, place: s.place || "", link: s.link || "" }); window.scrollTo(0, 0); } },
                                        React.createElement(Icon, { name: "pencil", size: 15 })),
                                    isTeacher && React.createElement(ConfirmButton, { iconOnly: true, label: "Delete class", onConfirm: () => saveSchedule(schedule.filter((x) => x.id !== s.id)) }))),
                            d === ti && !cancelledToday && logForm(s.id, s, s.start)));
                    })));
            })));
    }
    /* ---------- paying the teacher ---------- */
    const KINDS = ["Wave", "Orange Money", "MTN MoMo", "Moov Money", "Other"];
    function PayStudent({ pay, me, st }) {
        const { t, lang } = useT();
        const methods = pay.methods.filter((m) => m.number || m.link);
        const guest = me.id === "guest";
        const [name, setName] = useState(guest ? "" : me.name);
        const [amount, setAmount] = useState(st && st.owed > 0 ? String(st.owed) : me.due ? String(me.due) : "");
        const [method, setMethod] = useState(methods[0] ? methods[0].kind : "cash");
        const wa = waDigits(pay.whatsapp);
        const thisMonth = monthKey(new Date());
        const month = monthLabel(thisMonth, lang);
        const methodName = method === "cash" ? t("cash") : method;
        const per = (st && st.k === "pack" && st.total) || me.per || DEFAULT_CLASSES;
        const msg = t("payMsg", name.trim() || t("aStudent"), Number(amount) > 0 ? fcfa(amount) : t("myFee"), t("nClasses", per), methodName);
        const showSt = st && (st.k === "pack" || st.m === thisMonth) && st.pay && st.pay !== "none";
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h" }, t("payTitle")),
            showSt && React.createElement("p", { className: "pay-status " + st.pay }, st.k === "pack" ? t((st.fin ? "next_" : "pack_") + st.pay, st.total) : t(st.pay, month)),
            me.due > 0 && (React.createElement("div", { className: "panel rings next" },
                React.createElement("p", { className: "muted small" }, t("yourFee")),
                React.createElement("p", { className: "next-when" }, fcfa(me.due)),
                React.createElement("p", { className: "muted" }, t("forClasses", per)),
                st && st.off > 0 && React.createElement("p", { className: "coin-line" },
                    React.createElement("span", { className: "coin on" }, "\uD83E\uDE99"),
                    t("rewLine", fcfa(st.off)),
                    st.owed > 0 ? ` ${t("rewOwed", fcfa(st.owed))}` : ""))),
            methods.length === 0 ? React.createElement(Empty, { text: t("noPayDetails") }) : (React.createElement(React.Fragment, null,
                React.createElement("p", { className: "sub-h" }, t("sendTo")),
                React.createElement("ul", { className: "rows", style: { marginBottom: 16 } }, methods.map((m) => (React.createElement("li", { key: m.id, className: "pay-method" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, m.kind),
                        m.number && React.createElement("span", { className: "row-sub sel" }, m.number),
                        pay.accountName && React.createElement("span", { className: "row-sub" }, t("name", pay.accountName))),
                    React.createElement("div", { className: "pay-actions" },
                        m.link && React.createElement("a", { className: "btn sm", href: m.link, target: "_blank", rel: "noopener noreferrer" }, t("payWith", m.kind)),
                        m.number && React.createElement(CopyButton, { text: m.number, label: `${t("copy")} ${m.kind}` })))))),
                pay.note && React.createElement("p", { className: "note" }, pay.note))),
            wa ? (React.createElement("div", { className: "form" },
                React.createElement("p", { className: "form-title" }, t("afterPay")),
                guest && React.createElement(Field, { label: t("yourName") },
                    React.createElement("input", { id: "pay-me", className: "inp", value: name, onChange: (e) => setName(e.target.value) })),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: t("amount") },
                        React.createElement("input", { id: "pay-amount", className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", value: amount, onChange: (e) => setAmount(e.target.value) })),
                    React.createElement(Field, { label: t("paidWith") },
                        React.createElement("select", { id: "pay-method", className: "inp", value: method, onChange: (e) => setMethod(e.target.value) }, [...new Set([...methods.map((m) => m.kind), "cash"])].map((k) => React.createElement("option", { key: k, value: k }, k === "cash" ? t("cash") : k))))),
                React.createElement("p", { className: "msg sel" }, msg),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("a", { className: "btn", href: `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, target: "_blank", rel: "noopener noreferrer" },
                        React.createElement(Icon, { name: "chat", size: 16 }),
                        t("sendWa")),
                    React.createElement(CopyButton, { text: msg, label: t("copyMsg") })),
                React.createElement("p", { className: "hint", style: { margin: "10px 0 0" } }, t("waFallback", pay.whatsapp)))) : methods.length > 0 && React.createElement("p", { className: "hint" }, t("screenshot"))));
    }
    function PaySettings({ pay, savePay, flash }) {
        const [form, setForm] = useState(null);
        const [err, setErr] = useState("");
        const methods = pay.methods.filter((m) => m.number || m.link);
        const start = () => {
            setErr("");
            setForm({ whatsapp: pay.whatsapp, accountName: pay.accountName, note: pay.note,
                methods: methods.length ? methods.map((m) => (Object.assign({}, m))) : [{ id: uid(), kind: "Wave", number: "", link: "" }] });
        };
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        const updM = (id, k) => (e) => setForm(Object.assign(Object.assign({}, form), { methods: form.methods.map((m) => (m.id === id ? Object.assign(Object.assign({}, m), { [k]: e.target.value }) : m)) }));
        const save = () => {
            const list = form.methods.map((m) => ({ id: m.id, kind: m.kind, number: m.number.trim(), link: m.link.trim() })).filter((m) => m.number || m.link);
            if (list.some((m) => m.link && !isLink(m.link))) {
                setErr("A payment link must start with https:// and have no spaces.");
                return;
            }
            if (form.whatsapp.trim() && !waDigits(form.whatsapp)) {
                setErr("That WhatsApp number looks too short. Use the full number, like 07 00 00 00 00.");
                return;
            }
            savePay({ whatsapp: form.whatsapp.trim(), accountName: form.accountName.trim(), note: form.note.trim(), methods: list });
            setForm(null);
            flash("Payment details saved.");
        };
        return (React.createElement("section", { className: "pay-settings" },
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, "How students pay"),
                !form && React.createElement("button", { className: "btn ghost sm", onClick: start },
                    React.createElement(Icon, { name: "pencil", size: 15 }),
                    methods.length || pay.whatsapp ? "Edit" : "Set up")),
            React.createElement("p", { className: "hint" }, "Students see these details on their Pay screen, and anyone with the app link can see them too."),
            !form && (methods.length || pay.whatsapp ? (React.createElement("ul", { className: "rows" },
                methods.map((m) => (React.createElement("li", { key: m.id, className: "pay-method" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, m.kind),
                        React.createElement("span", { className: "row-sub" }, [m.number, m.link ? "Payment link added" : ""].filter(Boolean).join(", ")))))),
                pay.whatsapp && React.createElement("li", { className: "pay-method" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, "WhatsApp"),
                        React.createElement("span", { className: "row-sub" }, pay.whatsapp))))) : React.createElement(Empty, { text: "Add your Wave or mobile money number so students can pay you from the app." })),
            form && (React.createElement("div", { className: "form" },
                form.methods.map((m) => (React.createElement("div", { key: m.id, className: "method-edit" },
                    React.createElement("div", { className: "grid2" },
                        React.createElement(Field, { label: "Pay with" },
                            React.createElement("select", { id: "pm-kind-" + m.id, className: "inp", value: m.kind, onChange: updM(m.id, "kind") }, KINDS.map((k) => React.createElement("option", { key: k, value: k }, k)))),
                        React.createElement(Field, { label: "Number" },
                            React.createElement("input", { id: "pm-num-" + m.id, className: "inp", type: "tel", inputMode: "tel", placeholder: "07 00 00 00 00", value: m.number, onChange: updM(m.id, "number") }))),
                    React.createElement(Field, { label: "Payment link (optional)" },
                        React.createElement("input", { id: "pm-link-" + m.id, className: "inp", type: "url", inputMode: "url", placeholder: "https://", value: m.link, onChange: updM(m.id, "link") })),
                    form.methods.length > 1 && React.createElement("button", { className: "btn ghost sm danger", onClick: () => setForm(Object.assign(Object.assign({}, form), { methods: form.methods.filter((x) => x.id !== m.id) })) },
                        React.createElement(Icon, { name: "trash", size: 15 }),
                        "Remove")))),
                React.createElement("button", { className: "btn ghost sm", style: { marginBottom: 16 }, onClick: () => setForm(Object.assign(Object.assign({}, form), { methods: [...form.methods, { id: uid(), kind: "Orange Money", number: "", link: "" }] })) },
                    React.createElement(Icon, { name: "plus", size: 16 }),
                    "Add another way to pay"),
                React.createElement(Field, { label: "Name on the account" },
                    React.createElement("input", { id: "pay-name", className: "inp", value: form.accountName, onChange: upd("accountName") })),
                React.createElement(Field, { label: "Your WhatsApp number" },
                    React.createElement("input", { id: "pay-wa", className: "inp", type: "tel", inputMode: "tel", placeholder: "+225 07 00 00 00 00", value: form.whatsapp, onChange: upd("whatsapp") })),
                React.createElement("p", { className: "hint" }, "Students use it to tell you they've paid."),
                React.createElement(Field, { label: "Note for students (optional)" },
                    React.createElement("textarea", { id: "pay-note", className: "inp", placeholder: "Please pay before the first class of each pack of 8.", value: form.note, onChange: upd("note") })),
                err && React.createElement("p", { className: "err", role: "alert" }, err),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: save }, "Save payment details"),
                    React.createElement("button", { className: "btn ghost", onClick: () => setForm(null) }, "Cancel"))))));
    }
    /* ---------- students & payments ---------- */
    function StudentReport({ r, lessons, decks }) {
        const [comment, setComment] = useState("");
        const text = reportText(r, lessons, decks, comment);
        const myNotes = r.inPack.filter((x) => noteText(x));
        return (React.createElement("div", { className: "report" },
            React.createElement("p", { className: "form-title" },
                "Report on ",
                r.size ? `pack ${r.pack}` : "their classes",
                r.lang === "fr" ? ", in French" : ""),
            myNotes.length > 0 && (React.createElement("div", { className: "report-notes" },
                React.createElement("p", { className: "muted small" }, "Your class notes in this pack (only you see these)"),
                React.createElement("ul", { className: "visit-list" }, myNotes.map((x) => React.createElement("li", { key: x.id },
                    React.createElement("span", { className: "visit-date" }, fmtShort(x.date)),
                    React.createElement("span", { className: "visit-main" }, noteText(x))))))),
            React.createElement(Field, { label: "Your comment (optional)" },
                React.createElement("textarea", { id: "report-note-" + r.id, className: "inp", value: comment, placeholder: r.lang === "fr" ? "Très bons progrès !" : "Great progress!", onChange: (e) => setComment(e.target.value) })),
            React.createElement("p", { className: "msg sel pre" }, text),
            React.createElement("div", { className: "form-actions" },
                r.phone && React.createElement(WaButton, { phone: r.phone, text: text }, "Send on WhatsApp"),
                React.createElement(CopyButton, { text: text, label: "Copy the report", caption: "Copy report" })),
            !r.phone && React.createElement("p", { className: "hint", style: { margin: "10px 0 0" } }, "Add their WhatsApp number with Edit to send it in one tap.")));
    }
    function ShortCodes({ rows, onChange }) {
        const [fresh, setFresh] = useState({}); // id -> new code offered
        const [done, setDone] = useState([]); // changed while this screen is open, kept in the list to send again
        const list = rows.filter((r) => isShortCode(r.code) || done.includes(r.id));
        const need = list.filter((r) => !done.includes(r.id) && !fresh[r.id]).map((r) => r.id).join(",");
        useEffect(() => {
            if (!need)
                return;
            setFresh((f) => { const n = Object.assign({}, f); need.split(",").forEach((id) => { n[id] = newCode([...rows, ...Object.values(n).map((code) => ({ code }))], id); }); return n; });
        }, [need]);
        if (!list.length)
            return null;
        const left = list.filter((r) => !done.includes(r.id)).length;
        const change = (r) => { if (done.includes(r.id))
            return; setDone((d) => [...d, r.id]); onChange(r.id, fresh[r.id]); };
        return (React.createElement("div", { className: "remind" },
            React.createElement("p", { className: "sub-h" }, left ? `New codes to send: ${left}` : "All the codes are changed"),
            React.createElement("p", { className: "hint" }, "Short codes are easy to guess. Each tap gives that student a longer code and opens the message to send. Their old code stops working then, so send it straight away. Homework and progress stay."),
            React.createElement("ul", null, list.map((r) => {
                const isDone = done.includes(r.id);
                const code = fresh[r.id]; // not r.code: the link opens before the saved code comes back
                const text = newCodeText(Object.assign(Object.assign({}, r), { code }), r.lang);
                return (React.createElement("li", { key: r.id },
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, r.name),
                        React.createElement("span", { className: "row-sub" }, isDone ? `New code: ${code}` : r.phone ? "Short code" : "Short code, no WhatsApp number")),
                    code && (r.phone
                        ? React.createElement(WaButton, { phone: r.phone, text: text, ghost: isDone, onClick: () => change(r) }, isDone ? "Send again" : "Change and send")
                        : isDone ? React.createElement(CopyButton, { text: text, label: `Copy a message with the new code for ${r.name}`, caption: "Copy message" })
                            : React.createElement("button", { type: "button", className: "btn sm", onClick: () => change(r) }, "Change code"))));
            }))));
    }
    /* What the Students tab and a student's page can both do: packs, payments, classes, codes and details. */
    function useStudents({ roster, saveRoster, money, records, schedule = [], places = [], flash }) {
        const moneyOn = money.enabled && !money.failed && records.on;
        const ready = money.ready && records.ready;
        const saveFailed = (e) => flash(e && e.code === "quota_exceeded" ? "Your private storage is full. Delete some old records, then try again." : "That didn't save. Check your connection and try again.");
        const allNames = [...new Set([...roster.map((r) => r.group), ...schedule.map((c) => c.group)].filter((g) => g && g !== EVERYONE))];
        const solo = soloSet(roster, allNames);
        const groupNames = allNames.filter((g) => !solo.has(g));
        const row = (s) => (Object.assign(Object.assign({}, s), studentPack(s, money.fees, records.payments, records.taken, records.absent, (money.rewards || {})[s.id])));
        const placeOptions = useMemo(() => {
            const m = new Map();
            [...schedule.map(placeName), ...places.map((p) => p.name), "Home"].forEach((n) => { if (n && !m.has(placeKey(n)))
                m.set(placeKey(n), n); });
            return [...m.values()];
        }, [schedule, places]);
        const change = (id, part) => saveRoster(roster.map((x) => (x.id === id ? Object.assign(Object.assign({}, x), part) : x)));
        /* saves the form of a new or a known student; returns their id, or null when something is missing */
        const saveForm = (form) => {
            const name = form.name.trim();
            if (!name)
                return null;
            if (form.phone.trim() && !waDigits(form.phone)) {
                flash("That WhatsApp number looks too short. Use the full number.");
                return null;
            }
            const id = form.id || uid();
            const fee = Number(form.fee) || 0;
            const prev = roster.find((r) => r.id === id);
            const code = (prev && prev.code) || newCode(roster, id);
            /* "" is one to one (their group is their own name); a new group's name joins an existing group if it matches one */
            let group = form.group === NEW_GROUP ? String(form.newGroup || "").trim() : form.group.trim();
            if (form.group === NEW_GROUP && !group) {
                flash("Type a name for the new group.");
                return null;
            }
            const same = groupNames.find((g) => lowName(g) === lowName(group));
            if (same)
                group = same;
            /* one to one keeps the group they already had, so a renamed student keeps their class times and lessons */
            const entry = { id, name, group: group || (isSolo(prev) ? prev.group : name), code };
            if (!group)
                entry.solo = true;
            const size = String(form.classes).trim() === "" ? null : Math.max(0, Math.round(Number(form.classes) || 0));
            if (form.level)
                entry.level = form.level;
            if (prev && prev.rewards)
                entry.rewards = true;
            if (prev && Array.isArray(prev.hide))
                entry.hide = prev.hide;
            if (form.show && fee > 0) {
                entry.due = fee;
                entry.per = size === null ? DEFAULT_CLASSES : size;
            }
            saveRoster(form.id ? roster.map((r) => (r.id === id ? entry : r)) : [...roster, entry]);
            if (moneyOn) {
                const fees = Object.assign(Object.assign({}, money.fees), { [id]: Object.assign({ fee, share: (money.fees[id] && Number(money.fees[id].share)) || 0, classes: size, phone: form.phone.trim(), lang: form.lang }, (ISO_DAY.test(form.start) ? { start: form.start } : {})) });
                money.saveFees(fees).catch(saveFailed);
            }
            flash(prev ? "Student saved." : `${name} is added.`);
            return id;
        };
        return {
            moneyOn, ready, solo, allNames, groupNames, row, placeOptions, saveForm, change,
            defaultPlaceOf: (r) => placeName(schedule.find((s) => s.group === r.group)) || placeOptions[0] || "",
            remove: (id) => {
                saveRoster(roster.filter((r) => r.id !== id));
                if (moneyOn && money.fees[id]) {
                    const fees = Object.assign({}, money.fees);
                    delete fees[id];
                    money.saveFees(fees).catch(saveFailed);
                }
            },
            addPayment: (studentId, amount, date) => { records.addPayment({ id: uid(), studentId, amount, date }).then(() => flash("Payment saved."), saveFailed); },
            removePayment: (pid) => records.removePayment(pid).catch(saveFailed),
            logClass: (studentId, date, place) => records.addClass({ id: uid(), studentId, date, place }).then(() => flash(`Class on ${fmtDate(date)} logged.`), saveFailed),
            removeClass: (tid) => records.removeClass(tid).catch(saveFailed),
            setStart: (id, date) => {
                const f = Object.assign({}, (money.fees[id] || {}));
                if (ISO_DAY.test(date))
                    f.start = date;
                else
                    delete f.start;
                money.saveFees(Object.assign(Object.assign({}, money.fees), { [id]: f })).then(() => flash(ISO_DAY.test(date) ? `Counting from ${fmtDate(date)}.` : "Counting from the first record."), saveFailed);
            },
        };
    }
    const blankStudent = (group = "") => ({ id: null, name: "", group, fee: "", classes: "", start: todayISO(), level: "", show: true, phone: "", lang: "fr" });
    const studentForm = (r) => ({ id: r.id, name: r.name, group: isSolo(r) ? "" : r.group, fee: String(r.fee || r.due || ""), classes: r.classesCustom ? String(r.classes) : "", start: r.start || "", level: r.level || "", show: !!r.due, phone: r.phone || "", lang: r.lang || "fr" });
    /* The four things every student needs first; the rest waits under "More details". */
    function StudentForm({ start, groupNames, moneyOn, onSave, onCancel }) {
        const [form, setForm] = useState(start);
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        return (React.createElement("div", { className: "form" },
            React.createElement("p", { className: "form-title" }, form.id ? `Edit ${start.name}` : "New student"),
            React.createElement(Field, { label: "Name" },
                React.createElement("input", { id: "st-name", className: "inp", value: form.name, onChange: upd("name") })),
            React.createElement(Field, { label: "Group" },
                React.createElement("select", { id: "st-group", className: "inp", value: form.group, onChange: upd("group") },
                    React.createElement("option", { value: "" }, "One to one (no group)"),
                    (form.group && form.group !== NEW_GROUP && !groupNames.includes(form.group) ? [...groupNames, form.group] : groupNames).map((g) => React.createElement("option", { key: g, value: g }, g)),
                    React.createElement("option", { value: NEW_GROUP }, "+ New group\u2026"))),
            form.group === NEW_GROUP && React.createElement(Field, { label: "Name of the new group" },
                React.createElement("input", { id: "st-new-group", className: "inp", maxLength: 40, placeholder: "Adultes du samedi", value: form.newGroup || "", onChange: upd("newGroup") })),
            React.createElement(Field, { label: `Their price for ${String(form.classes).trim() || DEFAULT_CLASSES} classes (FCFA)` },
                React.createElement("input", { id: "st-fee", className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", placeholder: "40000", value: form.fee, onChange: upd("fee") })),
            React.createElement(Field, { label: "WhatsApp number (only you see it)" },
                React.createElement("input", { id: "st-phone", className: "inp", type: "tel", inputMode: "tel", placeholder: "07 00 00 00 00", value: form.phone, disabled: !moneyOn, onChange: upd("phone") })),
            React.createElement("details", { className: "earlier st-more" },
                React.createElement("summary", null, "More details"),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: "Messages in" },
                        React.createElement("select", { id: "st-lang", className: "inp", value: form.lang, disabled: !moneyOn, onChange: upd("lang") },
                            React.createElement("option", { value: "fr" }, "French"),
                            React.createElement("option", { value: "en" }, "English"))),
                    React.createElement(Field, { label: "Level" },
                        React.createElement("select", { id: "st-level", className: "inp", value: form.level, onChange: upd("level") },
                            React.createElement("option", { value: "" }, "Not set"),
                            LEVELS.map((l) => React.createElement("option", { key: l.id, value: l.id }, l.en)))),
                    React.createElement(Field, { label: "Classes in a pack" },
                        React.createElement("input", { id: "st-classes", className: "inp", type: "number", inputMode: "numeric", min: "0", step: "1", placeholder: String(DEFAULT_CLASSES), value: form.classes, disabled: !moneyOn, onChange: upd("classes") })),
                    React.createElement(Field, { label: "Count from" },
                        React.createElement("input", { id: "st-start", className: "inp", type: "date", max: todayISO(), value: form.start, disabled: !moneyOn, onChange: upd("start") }))),
                React.createElement("p", { className: "hint" }, "\"Count from\" is the day their pack started, or the day they paid for it."),
                React.createElement("label", { className: "check" },
                    React.createElement("input", { id: "st-show", type: "checkbox", checked: form.show, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { show: e.target.checked })) }),
                    "Show this price on their Pay screen"),
                React.createElement("p", { className: "hint" }, "Anyone with their code could see it, so turn it off for a price you'd rather keep private.")),
            React.createElement("div", { className: "form-actions" },
                React.createElement("button", { className: "btn", onClick: () => onSave(form), disabled: !form.name.trim() }, "Save student"),
                React.createElement("button", { className: "btn ghost", onClick: onCancel }, "Cancel"))));
    }
    function PayPill({ r }) {
        return React.createElement("span", { className: "pill " + r.status }, r.fee > 0 && r.owed > 0 ? `${num(r.owed)} to pay` : r.status === "none" ? "No price" : "Paid");
    }
    /* The Students tab, in three parts: the students by group, who has paid, and the settings. Tapping a
       student always opens their page (StudentFile): nothing unfolds inside the list. */
    function StudentsTeacher({ roster, saveRoster, pay, savePay, settings, saveSettings, schedule = [], changes = [], places = [], money, records, flash, mode, setMode, onFile }) {
        const month = monthKey(new Date());
        const S = useStudents({ roster, saveRoster, money, records, schedule, places, flash });
        const { moneyOn, ready } = S;
        const [adding, setAdding] = useState(null); // the blank form, while a student is being added
        const [added, setAdded] = useState(null); // the student just added: their code is the next thing to send
        const [closed, setClosed] = useState(() => { try {
            return arr(JSON.parse(ls.get("bm:stu-closed") || "[]"));
        }
        catch (e) {
            return [];
        } });
        const fold = (g) => { const n = closed.includes(g) ? closed.filter((x) => x !== g) : [...closed, g]; setClosed(n); ls.set("bm:stu-closed", JSON.stringify(n)); };
        const rows = roster.map(S.row).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        const inGroup = (r) => r.group && !S.solo.has(r.group);
        const sections = [...new Set(rows.filter(inGroup).map((r) => r.group))].sort((a, b) => a.localeCompare(b)).map((g) => ({ id: g, title: g, list: rows.filter((r) => r.group === g) }));
        const alone = rows.filter((r) => !inGroup(r));
        if (alone.length)
            sections.push({ id: EVERYONE, title: "One To One", list: alone });
        /* this month's money: what came in, and the shares for places, as in Business */
        const ctx = { schedule, changes, places };
        const collected = records.paysIn(month).reduce((a, p) => a + (Number(p.amount) || 0), 0);
        const cutTotals = {};
        roster.map((s) => studentMonth(s, money.fees, records.paysIn(month), records.forMonth(month).taken, ctx)).forEach((r) => Object.keys(r.cutByPlace).forEach((p) => { cutTotals[p] = (cutTotals[p] || 0) + r.cutByPlace[p]; }));
        const totalCut = Object.values(cutTotals).reduce((a, v) => a + v, 0);
        const toPay = rows.filter((r) => r.fee > 0 && r.owed > 0);
        const settled = rows.filter((r) => !toPay.includes(r));
        const noStart = rows.filter((r) => !r.start).length;
        const short = rows.filter((r) => isShortCode(r.code)).length;
        const money3 = moneyOn && ready;
        const newOne = added && rows.find((r) => r.id === added);
        const add = (group) => { setAdded(null); setMode("list"); setAdding(blankStudent(group)); window.scrollTo(0, 0); };
        const save = (form) => { const id = S.saveForm(form); if (!id)
            return; setAdding(null); setAdded(id); window.scrollTo(0, 0); };
        const pick = (m) => { setAdding(null); setMode(m); };
        return (React.createElement("section", null,
            React.createElement("div", { className: "h-row" },
                React.createElement("h2", { className: "h" }, "Students"),
                !adding && React.createElement("button", { className: "btn sm", onClick: () => add("") },
                    React.createElement(Icon, { name: "plus", size: 16 }),
                    "Add student")),
            !moneyOn && (React.createElement("p", { className: "note" }, money.enabled ? "Payments can't be loaded right now. Reload the page to try again." : "Sign in as the teacher to track fees and payments.")),
            React.createElement("div", { className: "seg seg-lessons" },
                React.createElement("button", { "aria-pressed": mode === "list", onClick: () => pick("list") }, "Students"),
                React.createElement("button", { "aria-pressed": mode === "turtles", onClick: () => pick("turtles") }, "Turtles"),
                moneyOn && React.createElement("button", { "aria-pressed": mode === "pay", onClick: () => pick("pay") },
                    "Payments",
                    ready && toPay.length > 0 && React.createElement("span", { className: "seg-count", "aria-label": `${toPay.length} to pay` }, toPay.length)),
                React.createElement("button", { "aria-pressed": mode === "set", onClick: () => pick("set") },
                    "Settings",
                    short > 0 && React.createElement("span", { className: "seg-count", "aria-label": `${short} codes to change` }, short))),
            mode === "list" && (React.createElement(React.Fragment, null,
                adding && React.createElement(StudentForm, { key: adding.group, start: adding, groupNames: S.groupNames, moneyOn: moneyOn, onSave: save, onCancel: () => setAdding(null) }),
                newOne && !adding && (React.createElement("div", { className: "one-step st-added" },
                    React.createElement("p", null,
                        React.createElement("strong", null,
                            newOne.name,
                            " is added."),
                        " Their code is ",
                        React.createElement("strong", { className: "sel" }, newOne.code),
                        "."),
                    newOne.phone ? React.createElement(WaButton, { phone: newOne.phone, text: codeText(newOne, newOne.lang) }, "Send code") : React.createElement(CopyButton, { text: codeText(newOne, newOne.lang), label: `Copy a message with the code for ${newOne.name}`, caption: "Copy message with the code" }),
                    React.createElement("button", { className: "btn ghost", onClick: () => add(inGroup(newOne) ? newOne.group : "") },
                        React.createElement(Icon, { name: "plus", size: 16 }),
                        inGroup(newOne) ? `Add another to ${newOne.group}` : "Add another student"),
                    React.createElement("button", { className: "link small", onClick: () => setAdded(null) }, "Done"))),
                roster.length === 0 && !adding && React.createElement(Empty, { text: "Add your students. Each one gets a code to open the app, and you track their payments here." }),
                !adding && sections.map((g, i) => {
                    const open = !closed.includes(g.id);
                    const owing = g.list.filter((r) => r.fee > 0 && r.owed > 0).length;
                    return (React.createElement("div", { key: g.id, className: "stu-group tint-" + (i % 6) },
                        React.createElement("button", { className: "folder slim", "aria-expanded": open, onClick: () => fold(g.id) },
                            React.createElement("span", { className: "row-main" },
                                React.createElement("span", { className: "row-title" }, g.title),
                                React.createElement("span", { className: "row-sub" },
                                    g.list.length,
                                    " ",
                                    g.list.length === 1 ? "student" : "students",
                                    money3 ? owing ? `, ${owing} to pay` : ", all paid" : "")),
                            React.createElement("span", { className: "ans-arrow" + (open ? " open" : ""), "aria-hidden": "true" }, "\u203A")),
                        open && (React.createElement("ul", { className: "stu-list" }, g.list.map((r) => (React.createElement("li", { key: r.id },
                            React.createElement("button", { className: "row-btn", onClick: () => onFile(r.id) },
                                React.createElement(TortMini, { r: r }),
                                React.createElement("span", { className: "row-main" },
                                    React.createElement("span", { className: "row-title" }, r.name),
                                    money3 && React.createElement("span", { className: "left-line" + (r.finished || (r.size > 0 && r.left <= 0) ? " out" : r.size > 0 && r.left <= 2 ? " low" : "") }, r.size <= 0 ? leftText(r) : r.finished ? "Pack finished" : `${r.left} of ${r.size} left`)),
                                money3 && React.createElement(PayPill, { r: r })))))))));
                }))),
            mode === "turtles" && React.createElement(TurtlesTeacher, { roster: roster, onFile: onFile }),
            mode === "pay" && moneyOn && (React.createElement(React.Fragment, null,
                React.createElement("div", { className: "sum" },
                    React.createElement("p", { className: "muted small" },
                        "Collected in ",
                        monthLabel(month),
                        ready ? "" : " (loading)"),
                    React.createElement("p", { className: "sum-big" }, fcfa(collected)),
                    React.createElement("div", { className: "sum-line" },
                        React.createElement("span", null, "Still owed for classes"),
                        React.createElement("strong", null, fcfa(toPay.reduce((a, r) => a + r.owed, 0)))),
                    Object.keys(cutTotals).map((p) => React.createElement("div", { key: p, className: "sum-line" },
                        React.createElement("span", null,
                            "Share for ",
                            p),
                        React.createElement("strong", null, fcfa(cutTotals[p])))),
                    totalCut > 0 && React.createElement("div", { className: "sum-line" },
                        React.createElement("span", null, "Yours after shares"),
                        React.createElement("strong", null, fcfa(collected - totalCut))),
                    money.slow && React.createElement("p", { className: "hint", style: { margin: "8px 0 0" } }, "Payments can't be reached yet. What you see may be out of date.")),
                ready && toPay.length > 0 && (React.createElement("div", { className: "remind" },
                    React.createElement("p", { className: "sub-h" }, "Still to pay"),
                    React.createElement("ul", null, toPay.map((r) => (React.createElement("li", { key: r.id },
                        React.createElement("button", { className: "row-main link-like", onClick: () => onFile(r.id, "pay") },
                            React.createElement("span", { className: "row-title" }, r.name),
                            React.createElement("span", { className: "row-sub" }, owedText(r))),
                        r.phone
                            ? React.createElement(WaButton, { phone: r.phone, text: reminderText(r, pay) }, "Remind")
                            : React.createElement("button", { className: "btn ghost sm", onClick: () => onFile(r.id, "edit") }, "Add number"))))),
                    React.createElement("p", { className: "hint" }, "Tap a name to save a payment."))),
                ready && settled.length > 0 && (React.createElement("div", { className: "remind" },
                    React.createElement("p", { className: "sub-h" }, "Nothing to pay"),
                    React.createElement("ul", null, settled.map((r) => React.createElement("li", { key: r.id },
                        React.createElement("button", { className: "row-main link-like", onClick: () => onFile(r.id, "pay") },
                            React.createElement("span", { className: "row-title" }, r.name)),
                        React.createElement(PayPill, { r: r })))))),
                ready && noStart > 0 && React.createElement("p", { className: "hint" },
                    noStart === 1 ? "1 student has" : `${noStart} students have`,
                    " no start day, so every class ever logged counts. Open them, tap Payments, and pick it under \"Count from\"."))),
            mode === "set" && (React.createElement("div", { className: "stu-set" },
                (!moneyOn || ready) && React.createElement(ShortCodes, { rows: rows, onChange: (id, code) => S.change(id, { code }) }),
                React.createElement(PaySettings, { pay: pay, savePay: savePay, flash: flash }),
                React.createElement("section", { className: "pay-settings" },
                    React.createElement("h2", { className: "h" }, "What students see"),
                    React.createElement("label", { className: "check" },
                        React.createElement("input", { id: "show-status", type: "checkbox", checked: settings.showStatus, onChange: (e) => saveSettings(Object.assign(Object.assign({}, settings), { showStatus: e.target.checked })) }),
                        "Their classes left, and if they've paid"),
                    React.createElement("p", { className: "hint" }, "They see it in Classes and Pay. Anyone with a student's code can see that student's numbers."))))));
    }
    /* ---------- business records (private to the teacher) ---------- */
    function useBiz(db, userId) {
        const path = db && userId ? "data/users/" + userId + "/biz" : "";
        const [biz, setBiz] = useState({ places: [], schools: [], teacher: { name: "", phone: "" } });
        const [ready, setReady] = useState(false);
        useEffect(() => {
            if (!path)
                return undefined;
            let un = () => { };
            try {
                un = db.doc(path).onSnapshot((s) => {
                    const d = (s.exists && s.data()) || {};
                    setBiz({ places: arr(d.places), schools: arr(d.schools), teacher: d.teacher && typeof d.teacher === "object" ? { name: d.teacher.name || "", phone: ownNumber(d.teacher.phone) } : { name: "", phone: "" } });
                    setReady(true);
                }, () => setReady(true));
            }
            catch (e) {
                setReady(true);
            }
            return () => un();
        }, [path]);
        const save = (next) => { setBiz(next); return queuedSet(db.doc(path), next); };
        return { on: !!path, ready, biz, save };
    }
    function useVisits(db, userId, month) {
        const path = db && userId ? "data/users/" + userId + "/money/visits/" + month : "";
        const [data, setData] = useState({ visits: [], paid: [] });
        useEffect(() => {
            if (!path)
                return undefined;
            setData({ visits: [], paid: [] });
            let un = () => { };
            try {
                un = db.doc(path).onSnapshot((s) => {
                    const d = (s.exists && s.data()) || {};
                    setData({ visits: arr(d.visits), paid: arr(d.paid) });
                }, () => { });
            }
            catch (e) { /* unavailable */ }
            return () => un();
        }, [path]);
        const save = (next) => { setData(next); return queuedSet(db.doc(path), next); };
        return { on: !!path, data, save };
    }
    function useLibrary(db, userId) {
        const path = db && userId ? "data/users/" + userId + "/money" : "";
        const [items, setItems] = useState([]);
        useEffect(() => {
            if (!path)
                return undefined;
            let un = () => { };
            try {
                un = db.doc(path).collection("library").onSnapshot((qs) => setItems(qs.docs.map((d) => (Object.assign({ id: d.id }, d.data())))), () => { });
            }
            catch (e) { /* unavailable */ }
            return () => un();
        }, [path]);
        const save = (plan) => db.doc(path).collection("library").doc(plan.id).set({ title: plan.title, level: plan.level, notes: plan.notes, homework: plan.homework, saved: todayISO() });
        const remove = (id) => db.doc(path).collection("library").doc(id).delete();
        return { on: !!path, items, save, remove };
    }
    /* ---------- homework written with Claude ---------- */
    /* The site can't talk to Claude itself: this opens claude.ai with the prompt ready, and the teacher pastes the answer back. */
    const homeworkPrompt = (topic, who) => `Write one homework task for an English student in Côte d'Ivoire who speaks French.
Level: ${who}
Topic: ${topic}
The student does it alone at home on a phone, in about 15 minutes, with nothing to print. They answer by typing or by recording their voice.
Give clear numbered steps in simple English that fits this level. For kids, add a short French line telling the parent what to do. Include at least one speaking step. Do not include the answers.
Reply in plain text with no introduction, exactly like this:
Title: (a short title)
Homework: (the task)`;
    function splitHomework(text) {
        const m = String(text).match(/^\s*[*#\s]*title\s*[*]*\s*:\s*[*]*\s*(.+?)\s*\n[\s*#]*homework\s*[*]*\s*:\s*[*]*\s*([\s\S]+)$/i);
        return m ? { title: m[1].replace(/\*+/g, "").trim(), homework: m[2].trim() } : null;
    }
    function HomeworkPrompt() {
        const [topic, setTopic] = useState("");
        const [who, setWho] = useState("Kids");
        const text = homeworkPrompt(topic.trim(), who);
        const ready = !!topic.trim();
        return (React.createElement("div", { className: "ask" },
            React.createElement("p", { className: "form-title" },
                React.createElement(Icon, { name: "spark", size: 16 }),
                "Write it with Claude"),
            React.createElement(Field, { label: "What should they practice?" },
                React.createElement("input", { id: "ask-topic", className: "inp", value: topic, placeholder: "Colors and clothes", onChange: (e) => setTopic(e.target.value) })),
            React.createElement("div", { className: "chip-pick ask-who", role: "group", "aria-label": "Level" }, AUDIENCES.map((x) => React.createElement("button", { key: x, type: "button", "aria-pressed": who === x, onClick: () => setWho(x) }, x))),
            ready && (React.createElement("div", { className: "ask-go" },
                React.createElement("a", { className: "btn sm", href: "https://claude.ai/new?q=" + encodeURIComponent(text), target: "_blank", rel: "noopener noreferrer" },
                    React.createElement(Icon, { name: "spark", size: 15 }),
                    "Open Claude"),
                React.createElement(CopyButton, { text: text, label: "Copy the homework prompt", caption: "Copy prompt" }),
                React.createElement("span", { className: "hint" }, "Copy Claude's answer and paste it in Homework below. The title fills in by itself.")))));
    }
    /* ---------- lesson library ---------- */
    function Library({ items, onUse, onRemove }) {
        if (!items.length)
            return React.createElement(Empty, { text: "Your library is empty. Open a lesson and tap Save to library, then reuse it with any group." });
        const levelOf = (p) => (AUDIENCES.includes(p.level) ? p.level : "Other");
        return (React.createElement(React.Fragment, null, [...AUDIENCES, "Other"].map((level) => {
            const list = items.filter((p) => levelOf(p) === level).sort((a, b) => String(a.title).localeCompare(String(b.title)));
            if (!list.length)
                return null;
            return (React.createElement("div", { key: level, className: "day-block" },
                React.createElement("p", { className: "day-name" }, level),
                React.createElement("ul", { className: "rows" }, list.map((p) => (React.createElement("li", { key: p.id, className: "lib-row" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, p.title),
                        p.notes && React.createElement("span", { className: "row-sub clamp" }, p.notes)),
                    React.createElement("div", { className: "pay-actions" },
                        React.createElement("button", { className: "btn sm", onClick: () => onUse(p) }, "Use"),
                        React.createElement(ConfirmButton, { iconOnly: true, label: `Delete ${p.title}`, onConfirm: () => onRemove(p.id) }))))))));
        })));
    }
    /* ---------- lesson plans (courses.json at the site root, written from the teacher's Claude docs) ---------- */
    let coursesCache = null;
    function useCourses() {
        const [state, setState] = useState(() => (coursesCache ? { status: "ready", data: coursesCache } : { status: "loading", data: null }));
        const [tries, setTries] = useState(0);
        useEffect(() => {
            if (coursesCache)
                return undefined;
            let live = true;
            setState({ status: "loading", data: null });
            fetch(window.BM_COURSES || "courses.json")
                .then((r) => { if (!r.ok)
                throw new Error("http " + r.status); return r.json(); })
                .then((d) => {
                coursesCache = { courses: arr(d && d.courses).filter((c) => c && c.id), wordLists: arr(d && d.wordLists).filter((w) => w && w.id) };
                if (live)
                    setState({ status: "ready", data: coursesCache });
            })
                .catch(() => { if (live)
                setState({ status: "error", data: null }); });
            return () => { live = false; };
        }, [tries]);
        return Object.assign(Object.assign({}, state), { retry: () => setTries((n) => n + 1) });
    }
    /* A small reader for the lesson text: ### headings, **bold**, _italic_, lists, nested lists and | tables |. */
    const MD_INLINE = /\*\*([^*]+)\*\*|(^|[\s(“"'])_([^_\n]+)_(?=[\s.,;:!?)”"']|$)/g;
    function mdInline(text, key) {
        const src = String(text || "");
        const out = [];
        let last = 0;
        let n = 0;
        let m;
        MD_INLINE.lastIndex = 0;
        while ((m = MD_INLINE.exec(src))) {
            if (m[1] !== undefined) {
                out.push(src.slice(last, m.index));
                out.push(React.createElement("strong", { key: key + "-" + n++ }, m[1]));
            }
            else {
                out.push(src.slice(last, m.index) + m[2]);
                out.push(React.createElement("em", { key: key + "-" + n++ }, m[3]));
            }
            last = MD_INLINE.lastIndex;
        }
        out.push(src.slice(last));
        return out;
    }
    function mdBlocks(text) {
        const lines = String(text || "").split("\n");
        const blocks = [];
        const itemRe = /^(\d+\.|-|\[ \])\s+(.*)$/;
        let i = 0;
        while (i < lines.length) {
            const line = lines[i].trim();
            if (!line) {
                i++;
                continue;
            }
            const h = /^(#{2,4})\s+(.*)$/.exec(line);
            if (h) {
                blocks.push({ t: "h", level: h[1].length, text: h[2] });
                i++;
                continue;
            }
            if (line.startsWith("|")) {
                const rows = [];
                while (i < lines.length && lines[i].trim().startsWith("|")) {
                    const r = lines[i].trim();
                    if (!/^\|[\s:|-]+\|$/.test(r))
                        rows.push(r.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
                    i++;
                }
                if (rows.length)
                    blocks.push({ t: "table", rows });
                continue;
            }
            const first = itemRe.exec(line);
            if (first) {
                const ordered = /^\d+\./.test(first[1]);
                const items = [];
                while (i < lines.length) {
                    const raw = lines[i];
                    const tr = raw.trim();
                    if (!tr)
                        break;
                    const indent = raw.length - raw.replace(/^\s+/, "").length;
                    const mm = itemRe.exec(tr);
                    if (indent >= 2 && items.length) {
                        const lastItem = items[items.length - 1];
                        if (mm)
                            lastItem.sub.push(mm[2]);
                        else
                            lastItem.text += " " + tr;
                        i++;
                        continue;
                    }
                    if (!mm || /^\d+\./.test(mm[1]) !== ordered)
                        break;
                    items.push({ text: mm[2], sub: [] });
                    i++;
                }
                blocks.push({ t: ordered ? "ol" : "ul", items });
                continue;
            }
            blocks.push({ t: "p", text: line });
            i++;
        }
        return blocks;
    }
    function Md({ text }) {
        const blocks = useMemo(() => mdBlocks(text), [text]);
        return (React.createElement("div", { className: "md" }, blocks.map((b, k) => {
            if (b.t === "h")
                return b.level <= 3 ? React.createElement("h4", { key: k }, mdInline(b.text, k)) : React.createElement("h5", { key: k }, mdInline(b.text, k));
            if (b.t === "p")
                return React.createElement("p", { key: k }, mdInline(b.text, k));
            if (b.t === "table") {
                return (React.createElement("div", { key: k, className: "md-table" },
                    React.createElement("table", null,
                        React.createElement("thead", null,
                            React.createElement("tr", null, b.rows[0].map((c, j) => React.createElement("th", { key: j, scope: "col" }, mdInline(c, k + "h" + j))))),
                        React.createElement("tbody", null, b.rows.slice(1).map((r, ri) => React.createElement("tr", { key: ri }, r.map((c, j) => React.createElement("td", { key: j }, mdInline(c, k + "r" + ri + "c" + j)))))))));
            }
            const List = b.t === "ol" ? "ol" : "ul";
            return (React.createElement(List, { key: k }, b.items.map((it, j) => (React.createElement("li", { key: j },
                mdInline(it.text, k + "i" + j),
                it.sub.length > 0 && React.createElement("ul", null, it.sub.map((x, si) => React.createElement("li", { key: si }, mdInline(x, k + "i" + j + "s" + si)))))))));
        })));
    }
    /* Each student's own list of lessons: data/users/{uid}/plans/{studentId} = { items: [{ id, course, item } | { id, custom: { title, notes, homework } }, used?] } */
    /* Each student's lesson list: data/users/{uid}/money/plans/{studentId} (a collection needs an odd number of path parts). */
    function usePlans(db, userId) {
        const path = db && userId ? "data/users/" + userId + "/money/plans" : "";
        const [plans, setPlans] = useState({});
        const [ready, setReady] = useState(false);
        useEffect(() => {
            if (!path)
                return undefined;
            let un = () => { };
            try {
                un = db.collection(path).onSnapshot((qs) => {
                    const next = {};
                    qs.docs.forEach((d) => { next[d.id] = arr((d.data() || {}).items); });
                    setPlans(next);
                    setReady(true);
                }, () => setReady(true));
            }
            catch (e) {
                setReady(true);
            }
            return () => un();
        }, [path]);
        const save = (studentId, items) => {
            setPlans((cur) => (Object.assign(Object.assign({}, cur), { [studentId]: items })));
            return queuedSet(db.collection(path).doc(studentId), { items, updated: new Date().toISOString() });
        };
        return { on: !!path, ready, plans, save };
    }
    const PLAN_SKIP = ["Start here", "Checklists", "Extras"];
    const isLessonItem = (it) => !PLAN_SKIP.includes(it.section);
    /* these handouts get a box to draw each word instead of a line to write it in French */
    const KID_LEVELS = ["Little kids", "Kids"];
    /* the Library's headings, youngest first */
    /* a course with "retired" in courses.json is out of the Library, but its lessons still open for a student who has them */
    function coursesByLevel(courses) {
        const levelOf = (c) => (AUDIENCES.includes(c.level) ? c.level : "Other");
        return [...AUDIENCES, "Other"].map((level) => ({ level, list: courses.filter((c) => !c.retired && levelOf(c) === level) })).filter((g) => g.list.length);
    }
    const lessonTopic = (title) => String(title || "").replace(/^(Lesson \d+|Bonus [A-Z]|Week \d+)\s*[–:-]\s*/, "");
    /* ---------- printing ---------- */
    /* Everything in courses.json has a ready PDF in print/, made by src/pdfs.js from the Print* components below.
       A PDF opens on any phone; window.print() does nothing inside home-screen apps and many in-app browsers. */
    const pdfHref = (file) => `${file.startsWith("sheets/") ? "" : "print/"}${file}.pdf${(/\?v=.*$/.exec(window.BM_COURSES || "") || [""])[0]}`;
    /* PDFs are fetched before the tap (when a lesson opens, or as the finger lands), so printing starts at once on a slow connection */
    const pdfCache = {};
    function loadPdf(file) {
        if (!pdfCache[file]) {
            const entry = { blob: null };
            entry.ready = fetch(pdfHref(file))
                .then((r) => { if (!r.ok)
                throw new Error("http " + r.status); return r.blob(); })
                .then((b) => { entry.blob = b; return b; });
            entry.ready.catch(() => { delete pdfCache[file]; });
            pdfCache[file] = entry;
        }
        return pdfCache[file];
    }
    const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    function PrintLink({ file, name, label, early = false, main = false, children }) {
        const [busy, setBusy] = useState(false);
        useEffect(() => { if (early)
            loadPdf(file).ready.catch(() => { }); }, [file, early]);
        /* iPhones: the share sheet has Print in it, with no page to open first. Home-screen apps need it too, as a PDF there has no toolbar.
           Everything else, and an iPhone tab whose PDF isn't loaded yet, follows the link. */
        const open = (e) => {
            const installed = navigator.standalone || window.matchMedia("(display-mode: standalone)").matches;
            if (!(IS_IOS || installed) || !navigator.canShare)
                return;
            const asFile = (b) => new File([b], `${name.replace(/[\\/:*?"<>|]/g, "")}.pdf`, { type: "application/pdf" });
            if (!navigator.canShare({ files: [asFile("")] }))
                return;
            const entry = loadPdf(file);
            if (!entry.blob && !installed) {
                entry.ready.catch(() => { });
                return;
            }
            e.preventDefault();
            const share = (b) => navigator.share({ files: [asFile(b)] });
            if (!entry.blob)
                setBusy(true);
            (entry.blob ? share(entry.blob) : entry.ready.then(share))
                .catch((err) => { if (!err || err.name !== "AbortError")
                window.location.href = pdfHref(file); })
                .finally(() => setBusy(false));
        };
        return (React.createElement("a", { className: main ? "btn" : "btn ghost sm", href: pdfHref(file), target: "_blank", rel: "noopener", "aria-label": label, "aria-busy": busy, onPointerDown: () => loadPdf(file).ready.catch(() => { }), onClick: open },
            React.createElement(Icon, { name: "print", size: 16 }),
            busy ? "Opening..." : children));
    }
    const PRINT_HINT = IS_IOS ? "Tap Print in the list that opens. If a PDF page opens instead, tap Share, then Print." : "Opens as a PDF. Then choose Print from the menu.";
    /* lessons the teacher typed have no ready PDF, so they use the browser's own print screen */
    let printRoot = null;
    function printPage(title, content) {
        if (!printRoot) {
            const el = document.createElement("div");
            el.className = "print-root";
            document.body.appendChild(el);
            printRoot = ReactDOM.createRoot(el);
        }
        ReactDOM.flushSync(() => printRoot.render(content));
        const pageTitle = document.title;
        document.title = title; /* the name a saved PDF gets */
        document.body.classList.add("printing");
        /* phones draw the preview after print() returns, so the page is only put back on the next tap or key */
        const events = ["pointerdown", "keydown"];
        const restore = () => {
            document.body.classList.remove("printing");
            document.title = pageTitle;
            events.forEach((e) => window.removeEventListener(e, restore, true));
        };
        events.forEach((e) => window.addEventListener(e, restore, true));
        window.print();
    }
    function PrintLesson({ kicker, title, body }) {
        return (React.createElement("section", { className: "print-page" },
            kicker && React.createElement("p", { className: "print-kicker" }, kicker),
            React.createElement("h1", null, title),
            React.createElement(Md, { text: body })));
    }
    /* every PDF src/pdfs.js makes, as { file, title, page } */
    const printables = ({ courses, wordLists }) => [
        ...courses.flatMap((c) => [
            { file: c.id, title: c.title, page: React.createElement(React.Fragment, null, c.items.map((it) => React.createElement(PrintLesson, { key: it.id, kicker: it.section, title: it.title, body: it.body }))) },
            ...c.items.flatMap((it) => [
                { file: `${c.id}/${it.id}`, title: it.title, page: React.createElement(PrintLesson, { kicker: it.section, title: it.title, body: it.body }) },
                ...(it.send && !it.sheets ? [{ file: `${c.id}/${it.id}-handout`, title: `${it.send.title} handout`, page: React.createElement(PrintHandout, { send: it.send, draw: KID_LEVELS.includes(c.level) }) }] : []),
            ]),
        ]),
        ...wordLists.map((w) => ({ file: `lists/${w.id}`, title: w.title, page: React.createElement(PrintWordList, { list: w }) })),
    ];
    /* splits "a, b (c, d); e" at the commas and semicolons that aren't inside brackets */
    const splitWords = (text) => text.split(/[,;]\s*(?![^(]*\))/).map((w) => w.trim().replace(/\.$/, "")).filter(Boolean);
    /* a lesson's notes as handout parts: words for the table, sentences to say, and anything else as it is */
    function handoutParts(notes) {
        const words = [], sentences = [], other = [];
        String(notes || "").split("\n").map((l) => l.trim()).filter(Boolean).forEach((line) => {
            const m = line.match(/^(New words|Words|Key sentences|Phrases):\s*(.+)$/);
            if (!m) {
                other.push(line);
                return;
            }
            const quoted = m[2].match(/"[^"]+"|“[^”]+”/g) || [];
            if (/words/i.test(m[1])) {
                splitWords(m[2].replace(/"[^"]+"|“[^”]+”/g, ",")).filter((w) => w.split(/\s+/).length <= 4).forEach((w) => words.push(w));
                quoted.forEach((x) => sentences.push(x.slice(1, -1)));
            }
            else if (quoted.length)
                quoted.forEach((x) => sentences.push(x.slice(1, -1)));
            else
                other.push(m[2]);
        });
        return { words, sentences, other };
    }
    function PrintHandout({ send, draw }) {
        const { words, sentences, other } = send.handout ? { words: arr(send.handout.words), sentences: arr(send.handout.say), other: [] } : handoutParts(send.notes);
        /* long lists go two words to a row, so the handout stays on one sheet */
        const cols = words.length > (draw ? 6 : 10) ? 2 : 1;
        const perCol = Math.ceil(words.length / cols);
        const colNums = [0, 1].slice(0, cols);
        return (React.createElement("section", { className: "print-page print-handout" },
            React.createElement("p", { className: "print-who" },
                React.createElement("span", null, "Name / Nom :"),
                React.createElement("span", null, "Date :")),
            React.createElement("h1", null, send.title),
            words.length > 0 && (React.createElement(React.Fragment, null,
                React.createElement("h2", null, "Words / Mots"),
                React.createElement("table", { className: "print-words" },
                    React.createElement("thead", null,
                        React.createElement("tr", null, colNums.map((c) => React.createElement(React.Fragment, { key: c },
                            React.createElement("th", { scope: "col" }, "English"),
                            React.createElement("th", { scope: "col" }, draw ? "Draw it / Dessine" : "Français"))))),
                    React.createElement("tbody", null, words.slice(0, perCol).map((_, k) => (React.createElement("tr", { key: k, className: draw ? "print-draw" : "" }, colNums.map((c) => React.createElement(React.Fragment, { key: c },
                        React.createElement("td", null, words[c * perCol + k] || ""),
                        React.createElement("td", null)))))))))),
            sentences.length > 0 && React.createElement(React.Fragment, null,
                React.createElement("h2", null, "Say it / \u00C0 dire"),
                React.createElement("ul", { className: sentences.length > 4 ? "print-two" : "" }, sentences.map((x, k) => React.createElement("li", { key: k }, x)))),
            other.length > 0 && React.createElement(React.Fragment, null,
                React.createElement("h2", null, "Remember / \u00C0 retenir"),
                other.map((x, k) => React.createElement("p", { key: k }, x))),
            send.homework && React.createElement(React.Fragment, null,
                React.createElement("h2", null, "Homework / Devoirs"),
                React.createElement("p", null, send.homework)),
            !draw && React.createElement(React.Fragment, null,
                React.createElement("h2", null, "My sentences / Mes phrases"),
                [1, 2, 3].map((n) => React.createElement("div", { key: n, className: "print-line" })))));
    }
    function PrintWordList({ list }) {
        const cards = arr(list.cards);
        if (list.kids) {
            return (React.createElement("section", { className: "print-page" },
                React.createElement("div", { className: "print-cards" }, cards.map((c, k) => React.createElement("div", { key: k, className: "print-card" },
                    React.createElement("span", { className: "print-pic", "aria-hidden": "true" }, c.pic),
                    React.createElement("span", null, c.en))))));
        }
        const examples = cards.some((c) => c.ex);
        return (React.createElement("section", { className: "print-page" },
            React.createElement("h1", null, list.title),
            React.createElement("table", null,
                React.createElement("thead", null,
                    React.createElement("tr", null,
                        React.createElement("th", { scope: "col" }, "English"),
                        React.createElement("th", { scope: "col" }, "Fran\u00E7ais"),
                        examples && React.createElement("th", { scope: "col" }, "Example"))),
                React.createElement("tbody", null, cards.map((c, k) => React.createElement("tr", { key: k },
                    React.createElement("td", null,
                        React.createElement("strong", null, c.en)),
                    React.createElement("td", null, c.fr),
                    examples && React.createElement("td", null, c.ex)))))));
    }
    /* the teacher's own designed pages for a lesson (cards, coloring pages...), from sheets/ */
    function LessonSheets({ sheets, title }) {
        return (React.createElement("div", { className: "sheets" },
            React.createElement("h4", null, "Pages to print"),
            React.createElement("ul", { className: "sheet-row" }, arr(sheets.pages).map((label, k) => (React.createElement("li", { key: k },
                React.createElement("img", { src: `sheets/${sheets.file}-${k + 1}.webp`, alt: "", width: "360", height: "509" }),
                React.createElement("span", null, label))))),
            React.createElement(PrintLink, { early: true, main: true, file: `sheets/${sheets.file}`, name: title }, sheets.pages.length === 1 ? "Print this page" : `Print these ${sheets.pages.length} pages`)));
    }
    function LessonPage({ pdf = null, sheets = null, handout = null, backLabel, onBack, kicker, title, actions, body, prev, next, onPrev, onNext }) {
        return (React.createElement("article", { className: "lib-item" },
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                backLabel),
            kicker && React.createElement("p", { className: "muted small" }, kicker),
            React.createElement("h3", { className: "lib-title" }, title),
            actions && React.createElement("div", { className: "lib-use" }, actions),
            sheets && React.createElement(LessonSheets, { sheets: sheets, title: title }),
            React.createElement("div", { className: "lib-print" },
                pdf ? React.createElement(PrintLink, { early: true, file: pdf, name: title }, sheets ? "Print teacher's plan" : "Print lesson")
                    : React.createElement("button", { className: "btn ghost sm", onClick: () => printPage(title, React.createElement(PrintLesson, { kicker: kicker, title: title, body: body })) },
                        React.createElement(Icon, { name: "print", size: 16 }),
                        "Print lesson"),
                pdf && handout && !sheets && React.createElement(PrintLink, { early: true, file: `${pdf}-handout`, name: `${handout.title} handout` }, "Print student handout"),
                pdf && React.createElement("p", { className: "hint" }, PRINT_HINT)),
            React.createElement(Md, { text: body }),
            React.createElement("div", { className: "lib-nav" },
                prev ? React.createElement("button", { className: "btn ghost sm", onClick: onPrev },
                    React.createElement(Icon, { name: "left", size: 16 }),
                    "Previous") : React.createElement("span", null),
                next && React.createElement("button", { className: "btn ghost sm", onClick: onNext },
                    "Next",
                    React.createElement(Icon, { name: "right", size: 16 })))));
    }
    function AddToStudent({ roster, onAdd }) {
        const [open, setOpen] = useState(false);
        const [sid, setSid] = useState("");
        if (!roster.length)
            return null;
        if (!open)
            return React.createElement("button", { className: "btn ghost sm", onClick: () => { setSid(roster[0].id); setOpen(true); } },
                React.createElement(Icon, { name: "plus", size: 15 }),
                "Add to a student's lessons");
        return (React.createElement("div", { className: "inline-add lib-add" },
            React.createElement("select", { className: "inp", "aria-label": "Which student", value: sid, onChange: (e) => setSid(e.target.value) }, roster.map((r) => React.createElement("option", { key: r.id, value: r.id }, r.name))),
            React.createElement("button", { className: "btn sm", onClick: () => { onAdd(sid); setOpen(false); } }, "Add"),
            React.createElement("button", { className: "btn ghost sm", onClick: () => setOpen(false) }, "Cancel")));
    }
    function AddLessons({ student, courses, have, onAddItems, onAddCustom, onBack }) {
        const [openCourse, setOpenCourse] = useState(null);
        const [picked, setPicked] = useState(() => new Set());
        const [custom, setCustom] = useState({ title: "", notes: "", homework: "" });
        const toggle = (key) => setPicked((cur) => { const n = new Set(cur); if (n.has(key))
            n.delete(key);
        else
            n.add(key); return n; });
        const addPicked = () => {
            const list = [];
            courses.forEach((c) => arr(c.items).forEach((it) => { if (picked.has(c.id + "/" + it.id))
                list.push({ course: c.id, item: it.id }); }));
            onAddItems(list);
        };
        const addBtn = picked.size > 0 && React.createElement("button", { className: "btn", onClick: addPicked },
            "Add ",
            picked.size,
            " ",
            picked.size === 1 ? "lesson" : "lessons");
        return (React.createElement("section", null,
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                student.name,
                "'s lessons"),
            React.createElement("h3", { className: "lib-title" },
                "Add lessons for ",
                student.name),
            React.createElement("p", { className: "hint" },
                "Add a whole course, or tap Pick lessons and tick the ones you want. They go on ",
                student.name,
                "'s list in course order."),
            addBtn && React.createElement("div", { className: "lib-use" }, addBtn),
            React.createElement("ul", { className: "rows" }, coursesByLevel(courses).flatMap((g) => g.list).map((c) => {
                const lessons = arr(c.items).filter(isLessonItem);
                const fresh = lessons.filter((it) => !have.has(c.id + "/" + it.id));
                const isOpen = openCourse === c.id;
                return (React.createElement("li", { key: c.id },
                    React.createElement("div", { className: "lib-row" },
                        React.createElement("div", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, c.title),
                            React.createElement("span", { className: "row-sub" },
                                lessons.length,
                                " ",
                                lessons.length === 1 ? "lesson" : "lessons",
                                fresh.length < lessons.length ? `, ${lessons.length - fresh.length} already on the list` : "")),
                        React.createElement("div", { className: "pay-actions" },
                            fresh.length > 0 && React.createElement("button", { className: "btn sm", onClick: () => onAddItems(fresh.map((it) => ({ course: c.id, item: it.id }))) }, fresh.length === 1 ? "Add it" : `Add all ${fresh.length}`),
                            React.createElement("button", { className: "btn ghost sm", "aria-expanded": isOpen, onClick: () => setOpenCourse(isOpen ? null : c.id) }, isOpen ? "Close" : "Pick lessons"))),
                    isOpen && (React.createElement("div", { className: "pick-list" },
                        lessons.map((it) => {
                            const key = c.id + "/" + it.id;
                            const already = have.has(key);
                            return (React.createElement("label", { key: it.id, className: "check" },
                                React.createElement("input", { type: "checkbox", checked: already || picked.has(key), disabled: already, onChange: () => toggle(key) }),
                                React.createElement("span", null,
                                    it.title,
                                    already && React.createElement("span", { className: "muted small" }, " (on the list)"))));
                        }),
                        addBtn && React.createElement("div", { className: "lib-use" }, addBtn)))));
            })),
            React.createElement("div", { className: "day-block" },
                React.createElement("p", { className: "day-name" },
                    "Or write a lesson just for ",
                    student.name),
                React.createElement("div", { className: "form" },
                    React.createElement(Field, { label: "Title" },
                        React.createElement("input", { id: "own-title", className: "inp", value: custom.title, placeholder: "Talking about my weekend", onChange: (e) => setCustom(Object.assign(Object.assign({}, custom), { title: e.target.value })) })),
                    React.createElement(Field, { label: "The plan" },
                        React.createElement("textarea", { id: "own-notes", className: "inp", value: custom.notes, placeholder: "New words, phrases, what you'll do in class...", onChange: (e) => setCustom(Object.assign(Object.assign({}, custom), { notes: e.target.value })) })),
                    React.createElement(Field, { label: "Home practice (optional)" },
                        React.createElement("textarea", { id: "own-hw", className: "inp", value: custom.homework, placeholder: "Send me a voice note about your weekend.", onChange: (e) => setCustom(Object.assign(Object.assign({}, custom), { homework: e.target.value })) })),
                    React.createElement("div", { className: "form-actions" },
                        React.createElement("button", { className: "btn", disabled: !custom.title.trim(), onClick: () => onAddCustom({ title: custom.title.trim(), notes: custom.notes.trim(), homework: custom.homework.trim() }) },
                            "Add to ",
                            student.name,
                            "'s lessons"))))));
    }
    function CourseLibrary({ saved, onUse, onRemoveSaved, flash, roster = [], plansH, progressMap = {}, startNav = null }) {
        const { status, data, retry } = useCourses();
        const [nav, setNav] = useState(() => startNav || { view: "home" });
        const [q, setQ] = useState("");
        const go = (n) => { setNav(n); window.scrollTo(0, 0); };
        const fail = () => flash("That didn't save. Check your connection and try again.");
        const savedBlock = saved.length > 0 && (React.createElement("div", { className: "day-block" },
            React.createElement("p", { className: "day-name" }, "Saved by you"),
            React.createElement(Library, { items: saved, onUse: onUse, onRemove: onRemoveSaved })));
        if (status === "loading")
            return React.createElement("p", { className: "muted" }, "Opening your lesson plans...");
        if (status === "error") {
            return (React.createElement(React.Fragment, null,
                React.createElement(Empty, { text: "Your lesson plans didn't load. Check your connection and try again." },
                    React.createElement("button", { className: "btn sm", onClick: retry }, "Try again")),
                savedBlock));
        }
        const courses = data.courses;
        const students = [...roster].sort((a, b) => String(a.name).localeCompare(String(b.name)));
        const plansOn = !!(plansH && plansH.on);
        const planOf = (sid) => (plansOn ? arr(plansH.plans[sid]) : []);
        const findItem = (cid, iid) => {
            const c = courses.find((x) => x.id === cid);
            const it = c && arr(c.items).find((x) => x.id === iid);
            return c && it ? { c, it } : null;
        };
        const entriesOf = (sid) => planOf(sid).map((p) => {
            if (p.custom) {
                const cu = p.custom;
                return { p, title: cu.title, from: "Your own lesson", body: [cu.notes, cu.homework ? "**Home practice:** " + cu.homework : ""].filter(Boolean).join("\n\n") || "_No plan written yet._", send: { title: cu.title, notes: cu.notes || "", homework: cu.homework || "" } };
            }
            const f = findItem(p.course, p.item);
            if (!f)
                return { p, missing: true, title: "A lesson that's no longer in the library", from: "" };
            return { p, title: f.it.title, from: f.c.title, body: f.it.body, pdf: `${f.c.id}/${f.it.id}`, sheets: f.it.sheets, handout: f.it.send, send: Object.assign(Object.assign({}, (f.it.send || { title: lessonTopic(f.it.title), notes: "", homework: "" })), { plan: `${f.c.id}/${f.it.id}` }) };
        });
        const savePlan = (sid, items, msg) => plansH.save(sid, items).then(() => { if (msg)
            flash(msg); }, fail);
        const appendTo = (sid, list) => {
            const cur = planOf(sid);
            const have = new Set(cur.filter((x) => !x.custom).map((x) => x.course + "/" + x.item));
            const add = list.filter((x) => x.custom || !have.has(x.course + "/" + x.item)).map((x) => (Object.assign({ id: uid() }, x)));
            const who = (roster.find((r) => r.id === sid) || {}).name || "the student";
            if (!add.length) {
                flash(`That's already on ${who}'s list.`);
                return;
            }
            savePlan(sid, [...cur, ...add], add.length === 1 ? `Added to ${who}'s lessons.` : `Added ${add.length} lessons to ${who}'s list.`);
        };
        const studentLine = (r) => {
            const es = entriesOf(r.id);
            const done = es.filter((e) => e.p.used).length;
            const nextE = es.find((e) => !e.p.used && !e.missing);
            const grp = r.group && r.group !== r.name ? r.group + ". " : "";
            if (!es.length)
                return grp + "No lessons yet";
            return grp + `${done} of ${es.length} taught` + (nextE ? `. Next: ${nextE.title}` : ". All taught");
        };
        /* the students, behind the Library's My students button */
        if (nav.view === "students" && plansOn) {
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go({ view: "home" }) },
                    React.createElement(Icon, { name: "left" }),
                    "Library"),
                React.createElement("h3", { className: "lib-title" }, "My students"),
                students.length === 0 ? React.createElement(Empty, { text: "Add your students in the Students tab, and each one gets a list of lessons here." }) : (React.createElement(React.Fragment, null,
                    React.createElement("p", { className: "hint" }, "Tap a student to add lessons or see their list."),
                    React.createElement("ul", { className: "rows" }, students.map((r) => (React.createElement("li", { key: r.id },
                        React.createElement("button", { className: "row-btn", onClick: () => go({ view: "student", studentId: r.id }) },
                            React.createElement("span", { className: "row-main" },
                                React.createElement("span", { className: "row-title" }, r.name),
                                React.createElement("span", { className: "row-sub" }, studentLine(r))),
                            React.createElement(Icon, { name: "right" }))))))))));
        }
        /* one student's list */
        if ((nav.view === "student" || nav.view === "add" || nav.view === "plan" || nav.view === "skills") && plansOn) {
            const r = roster.find((x) => x.id === nav.studentId);
            if (!r) {
                setTimeout(() => go({ view: "home" }), 0);
                return null;
            }
            const entries = entriesOf(r.id);
            if (nav.view === "skills") {
                const planCourseIds = [...new Set(planOf(r.id).filter((x) => !x.custom).map((x) => x.course))];
                return React.createElement(SkillsEditor, { student: r, courses: courses, planCourseIds: planCourseIds, prog: progressMap[r.id], flash: flash, onBack: () => go({ view: "student", studentId: r.id }) });
            }
            if (nav.view === "add") {
                const have = new Set(planOf(r.id).filter((x) => !x.custom).map((x) => x.course + "/" + x.item));
                return (React.createElement(AddLessons, { student: r, courses: courses, have: have, onBack: () => go({ view: "student", studentId: r.id }), onAddItems: (list) => { appendTo(r.id, list); go({ view: "student", studentId: r.id }); }, onAddCustom: (cu) => { appendTo(r.id, [{ custom: cu }]); go({ view: "student", studentId: r.id }); } }));
            }
            if (nav.view === "plan") {
                const live = entries.filter((e) => !e.missing);
                const k = live.findIndex((e) => e.p.id === nav.planId);
                const e = live[k];
                if (!e) {
                    setTimeout(() => go({ view: "student", studentId: r.id }), 0);
                    return null;
                }
                const setUsed = (val) => savePlan(r.id, planOf(r.id).map((x) => (x.id === e.p.id ? Object.assign(Object.assign({}, x), { used: val || null }) : x)), val ? "Marked as taught." : "Marked as not taught yet.");
                return (React.createElement(LessonPage, { pdf: e.pdf, sheets: e.sheets, handout: e.handout, backLabel: `${r.name}'s lessons`, onBack: () => go({ view: "student", studentId: r.id }), kicker: e.from + (e.p.used ? `. Taught ${fmtDate(e.p.used)}` : ""), title: e.title, body: e.body, actions: (React.createElement(React.Fragment, null,
                        React.createElement("button", { className: "btn", onClick: () => onUse(e.send, { group: r.group, studentId: r.id, planId: e.p.id }) }, e.p.used ? `Use again for ${r.name}` : `Use for ${r.name}'s class`),
                        React.createElement("p", { className: "hint" },
                            "Opens a new lesson for ",
                            r.group || r.name,
                            " with the words and home practice filled in. Saving it marks this lesson as taught."),
                        React.createElement("div", { className: "pay-actions" },
                            e.p.used ? React.createElement("button", { className: "btn ghost sm", onClick: () => setUsed(null) }, "Mark as not taught")
                                : React.createElement("button", { className: "btn ghost sm", onClick: () => setUsed(todayISO()) },
                                    React.createElement(Icon, { name: "check", size: 15 }),
                                    "Mark as taught"),
                            React.createElement(ConfirmButton, { label: `Remove from ${r.name}'s lessons`, onConfirm: () => { savePlan(r.id, planOf(r.id).filter((x) => x.id !== e.p.id), "Removed from the list."); go({ view: "student", studentId: r.id }); } })))), prev: live[k - 1], next: live[k + 1], onPrev: () => go({ view: "plan", studentId: r.id, planId: live[k - 1].p.id }), onNext: () => go({ view: "plan", studentId: r.id, planId: live[k + 1].p.id }) }));
            }
            const done = entries.filter((e) => e.p.used).length;
            const nextIdx = entries.findIndex((e) => !e.p.used && !e.missing);
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go({ view: "students" }) },
                    React.createElement(Icon, { name: "left" }),
                    "My students"),
                React.createElement("h3", { className: "lib-title" }, r.name),
                React.createElement("p", { className: "muted lib-about" },
                    r.group && r.group !== r.name ? `Group: ${r.group}. ` : "",
                    entries.length ? `${done} of ${entries.length} lessons taught.` : "No lessons on the list yet."),
                React.createElement("div", { className: "lib-use pay-actions" },
                    React.createElement("button", { className: "btn", onClick: () => go({ view: "add", studentId: r.id }) },
                        React.createElement(Icon, { name: "plus", size: 16 }),
                        "Add lessons"),
                    React.createElement("button", { className: "btn ghost", onClick: () => go({ view: "skills", studentId: r.id }) },
                        React.createElement(Icon, { name: "award", size: 16 }),
                        "What ",
                        r.name,
                        " can do",
                        (() => { const n = Object.keys(((progressMap[r.id] || {}).skills) || {}).length; return n ? ` (${n})` : ""; })())),
                entries.length === 0 ? React.createElement(Empty, { text: `Add a whole course for ${r.name}, pick single lessons, or write your own.` }) : (React.createElement("ul", { className: "rows" }, entries.map((e, k) => (React.createElement("li", { key: e.p.id }, e.missing ? (React.createElement("div", { className: "lib-row" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-sub" }, e.title)),
                    React.createElement(ConfirmButton, { iconOnly: true, label: "Remove it", onConfirm: () => savePlan(r.id, planOf(r.id).filter((x) => x.id !== e.p.id)) }))) : (React.createElement("button", { className: "row-btn", onClick: () => go({ view: "plan", studentId: r.id, planId: e.p.id }) },
                    React.createElement("span", { className: "plan-num" + (e.p.used ? " is-done" : k === nextIdx ? " is-next" : ""), "aria-hidden": "true" }, e.p.used ? React.createElement(Icon, { name: "check", size: 14 }) : k + 1),
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, e.title),
                        React.createElement("span", { className: "row-sub" }, e.p.used ? `Taught ${fmtDate(e.p.used)}` : k === nextIdx ? `Next. ${e.from}` : e.from)),
                    React.createElement(Icon, { name: "right" }))))))))));
        }
        /* a course and its lessons */
        const course = courses.find((c) => c.id === nav.courseId);
        const items = course ? arr(course.items) : [];
        if (nav.view === "item" && course) {
            const k = items.findIndex((x) => x.id === nav.itemId);
            const item = items[k];
            if (item) {
                return (React.createElement(LessonPage, { pdf: `${course.id}/${item.id}`, sheets: item.sheets, handout: item.send, backLabel: course.title, onBack: () => go({ view: "course", courseId: course.id }), kicker: item.section, title: item.title, body: item.body, actions: (React.createElement(React.Fragment, null,
                        item.send && React.createElement("button", { className: "btn", onClick: () => onUse(Object.assign(Object.assign({}, item.send), { plan: `${course.id}/${item.id}` })) }, "Give as homework"),
                        item.send && React.createElement("p", { className: "hint" }, "Opens a new lesson with the words and home practice filled in, ready to pick the group and save for your students. They can print its pages too, but not your teacher page."),
                        plansOn && isLessonItem(item) && React.createElement(AddToStudent, { roster: students, onAdd: (sid) => appendTo(sid, [{ course: course.id, item: item.id }]) }))), prev: items[k - 1], next: items[k + 1], onPrev: () => go({ view: "item", courseId: course.id, itemId: items[k - 1].id }), onNext: () => go({ view: "item", courseId: course.id, itemId: items[k + 1].id }) }));
            }
        }
        if ((nav.view === "course" || nav.view === "item") && course) {
            const sections = [];
            items.forEach((it) => {
                let sec = sections.find((x) => x.name === it.section);
                if (!sec) {
                    sec = { name: it.section || "", intro: "", list: [] };
                    sections.push(sec);
                }
                if (it.sectionIntro)
                    sec.intro = it.sectionIntro;
                sec.list.push(it);
            });
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go({ view: "home" }) },
                    React.createElement(Icon, { name: "left" }),
                    "Library"),
                React.createElement("h3", { className: "lib-title" }, course.title),
                course.about && React.createElement("p", { className: "muted lib-about" }, course.about),
                React.createElement("div", { className: "lib-print" },
                    React.createElement(PrintLink, { early: true, file: course.id, name: course.title },
                        "Print all ",
                        items.length,
                        " lessons and pages")),
                sections.map((sec, si) => (React.createElement("div", { key: sec.name, className: "day-block unit " + tint(si) },
                    React.createElement("p", { className: "day-name unit-name" }, sec.name),
                    sec.intro && React.createElement("p", { className: "hint" }, sec.intro),
                    React.createElement("ul", { className: "rows" }, sec.list.map((it) => (React.createElement("li", { key: it.id },
                        React.createElement("button", { className: "row-btn", onClick: () => go({ view: "item", courseId: course.id, itemId: it.id }) },
                            React.createElement("span", { className: "num", "aria-hidden": "true" }, (it.title.match(/^(?:Lesson|Week|Bonus) (\d+|[A-Z])\b/) || [])[1] || "★"),
                            React.createElement("span", { className: "row-main" },
                                React.createElement("span", { className: "row-title" }, it.title),
                                it.sheets && React.createElement("span", { className: "row-sub sheet-tag" },
                                    React.createElement(Icon, { name: "print", size: 14 }),
                                    it.sheets.pages.length === 1 ? "1 page to print" : `${it.sheets.pages.length} pages to print`)),
                            React.createElement(Icon, { name: "right" })))))))))));
        }
        /* the Library's first page */
        const ql = q.trim().toLowerCase();
        const hits = ql.length >= 2
            ? courses.filter((c) => !c.retired).flatMap((c) => arr(c.items).filter((it) => (it.title + "\n" + it.body).toLowerCase().includes(ql)).map((it) => ({ c, it }))).slice(0, 40)
            : [];
        return (React.createElement(React.Fragment, null,
            React.createElement("input", { className: "inp lib-search", type: "search", "aria-label": "Search your lesson plans", placeholder: "Search, e.g. colors or airport", value: q, onChange: (e) => setQ(e.target.value) }),
            ql.length >= 2 ? (hits.length ? (React.createElement("ul", { className: "rows" }, hits.map(({ c, it }) => (React.createElement("li", { key: c.id + it.id },
                React.createElement("button", { className: "row-btn", onClick: () => { setQ(""); go({ view: "item", courseId: c.id, itemId: it.id }); } },
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, it.title),
                        React.createElement("span", { className: "row-sub" }, c.title)),
                    React.createElement(Icon, { name: "right" }))))))) : React.createElement(Empty, { text: `Nothing in your lesson plans matches "${q.trim()}".` })) : (React.createElement(React.Fragment, null,
                plansOn && React.createElement("button", { className: "btn ghost lib-students", onClick: () => go({ view: "students" }) },
                    React.createElement(Icon, { name: "users", size: 18 }),
                    "My students"),
                courses.length === 0 ? React.createElement(Empty, { text: "No lesson plans yet." }) : (React.createElement("ul", { className: "folders" }, coursesByLevel(courses).flatMap(({ level, list }) => list.map((c) => ({ level, c }))).map(({ level, c }, k) => (React.createElement("li", { key: c.id },
                    React.createElement("button", { className: "folder " + tint(k), onClick: () => go({ view: "course", courseId: c.id }) },
                        React.createElement("span", { className: "folder-pic", "aria-hidden": "true" }, LEVEL_PIC[level] || "📚"),
                        React.createElement("span", { className: "row-main" },
                            React.createElement("span", { className: "folder-kicker" }, level),
                            React.createElement("span", { className: "row-title" }, c.title)),
                        React.createElement(Icon, { name: "right" }))))))),
                savedBlock))));
    }
    /* ---------- "What I can do": skills from the lesson plans, ticked by the teacher ---------- */
    function skillRows(courses, skills, extraIds = []) {
        const ticked = Object.keys(skills || {});
        const ids = new Set(extraIds);
        ticked.forEach((k) => ids.add(k.split("/")[0]));
        return courses.filter((c) => ids.has(c.id) && arr(c.skills).length);
    }
    function ProgressStudent({ me, prog }) {
        const { t, lang } = useT();
        const { status, data } = useCourses();
        const skills = (prog && prog.skills) || {};
        const replies = Object.values((prog && prog.replies) || {});
        const stars = replies.reduce((s, r) => s + (Number(r.stars) || 0), 0);
        const done = Object.keys(skills).length;
        const courses = status === "ready" ? skillRows(data.courses, skills, arr(prog && prog.courses)) : [];
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h" }, t("progressTitle")),
            React.createElement("div", { className: "panel rings progress-sum" },
                React.createElement("p", { className: "progress-big" }, done),
                React.createElement("p", null, t("skillsCount", done)),
                stars > 0 && React.createElement("p", { className: "progress-stars" },
                    React.createElement(Icon, { name: "star", size: 18 }),
                    t("starsFromTeacher", stars))),
            prog === null || status === "loading" ? React.createElement("p", { className: "muted" }, t("loadingProgress"))
                : courses.length === 0 ? React.createElement(Empty, { text: t("noSkillsYet") }) : courses.map((c) => {
                    const units = [];
                    arr(c.skills).forEach((s) => { let u = units.find((x) => x.name === s.unit); if (!u) {
                        u = { name: s.unit, fr: s.unitFr || s.unit, list: [] };
                        units.push(u);
                    } u.list.push(s); });
                    return units.map((u) => (React.createElement("div", { key: c.id + u.name, className: "day-block" },
                        React.createElement("p", { className: "day-name" }, lang === "fr" ? u.fr : u.name),
                        React.createElement("ul", { className: "skill-list" }, u.list.map((s) => {
                            const when = skills[c.id + "/" + s.id];
                            return (React.createElement("li", { key: s.id, className: when ? "got" : "" },
                                React.createElement("span", { className: "skill-mark", "aria-hidden": "true" }, when ? React.createElement(Icon, { name: "check", size: 15 }) : null),
                                React.createElement("span", { className: "skill-text" },
                                    lang === "fr" ? s.fr : s.en,
                                    React.createElement("span", { className: "muted small skill-when" }, when ? t("canDoSince", fmtDate(when, lang)) : t("comingNext")))));
                        })))));
                })));
    }
    function SkillsEditor({ student, courses, planCourseIds, prog, onBack, flash }) {
        const skills = (prog && prog.skills) || {};
        const [extra, setExtra] = useState([]);
        const shownIds = [...new Set([...planCourseIds, ...arr(prog && prog.courses), ...extra])];
        const shown = skillRows(courses, skills, shownIds);
        const others = courses.filter((c) => !c.retired && arr(c.skills).length && !shown.some((x) => x.id === c.id));
        const save = (nextSkills, ids) => FB.db.doc("progress/" + student.id).set({ skills: nextSkills, courses: ids, updated: new Date().toISOString() }, { mergeFields: ["skills", "courses", "updated"] })
            .catch(() => flash("That didn't save. Check your connection and try again."));
        const toggle = (key) => {
            const next = Object.assign({}, skills);
            if (next[key])
                delete next[key];
            else
                next[key] = todayISO();
            save(next, shown.map((c) => c.id));
        };
        const total = shown.reduce((n, c) => n + arr(c.skills).length, 0);
        const got = shown.reduce((n, c) => n + arr(c.skills).filter((s) => skills[c.id + "/" + s.id]).length, 0);
        return (React.createElement("section", null,
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                student.name,
                "'s lessons"),
            React.createElement("h3", { className: "lib-title" },
                "What ",
                student.name,
                " can do"),
            React.createElement("p", { className: "hint" },
                "Tick a skill when ",
                student.name,
                " can do it without help. ",
                student.name,
                " and their family see the list, in English or French, in the Progress tab with their code."),
            shown.length > 0 && React.createElement("p", { className: "muted lib-about" },
                got,
                " of ",
                total,
                " ticked."),
            shown.length === 0 && React.createElement(Empty, { text: `Add a course to ${student.name}'s lessons, or pick one below, to see its skills.` }),
            shown.map((c) => {
                const units = [];
                arr(c.skills).forEach((s) => { let u = units.find((x) => x.name === s.unit); if (!u) {
                    u = { name: s.unit, list: [] };
                    units.push(u);
                } u.list.push(s); });
                return (React.createElement("div", { key: c.id, className: "day-block" },
                    React.createElement("p", { className: "day-name" }, c.title),
                    units.map((u) => (React.createElement("div", { key: u.name, className: "skill-unit" },
                        React.createElement("p", { className: "sub-h" }, u.name),
                        u.list.map((s) => {
                            const key = c.id + "/" + s.id;
                            return (React.createElement("label", { key: s.id, className: "check skill-check" },
                                React.createElement("input", { type: "checkbox", checked: !!skills[key], onChange: () => toggle(key) }),
                                React.createElement("span", null,
                                    s.en,
                                    skills[key] && React.createElement("span", { className: "muted small" },
                                        " \u00B7 ",
                                        fmtDate(skills[key])))));
                        }))))));
            }),
            others.length > 0 && (React.createElement("div", { className: "inline-add" },
                React.createElement("select", { className: "inp", "aria-label": "Show skills from another course", value: "", onChange: (e) => { if (e.target.value)
                        setExtra((x) => [...x, e.target.value]); } },
                    React.createElement("option", { value: "" }, "Show skills from another course..."),
                    others.map((c) => React.createElement("option", { key: c.id, value: c.id }, c.title)))))));
    }
    /* ---------- the teacher's answers inbox: voice notes and written answers ---------- */
    function HandInNote({ v, reply, student = null, replies = {}, flash }) {
        const isText = v.kind === "text";
        const [url, setUrl] = useState("");
        const [failed, setFailed] = useState(false);
        const [stars, setStars] = useState(reply ? reply.stars || 0 : 0);
        const [note, setNote] = useState(reply ? reply.note || "" : "");
        const rec = useRecorder(120);
        const [say, setSay] = useState((reply && reply.say) || null); // the spoken reply already sent, null once taken away
        const [busy, setBusy] = useState(false);
        const [off, setOff] = useState(reply && reply.stars === 3 ? Number(reply.off) || 0 : REWARDS[0]);
        /* this homework was already rewarded through their other answer to it */
        const already = v.lessonId && Object.entries(replies).some(([id, x]) => id !== v.id && x && x.lessonId === v.lessonId && x.stars === 3 && Number(x.off) > 0);
        const canReward = !!(student && student.rewards) && !already;
        useEffect(() => {
            let live = true;
            let made = "";
            if (!isText)
                loadVoice(v).then((u) => { made = u; if (live)
                    setUrl(u);
                else
                    URL.revokeObjectURL(u); }, () => { if (live)
                    setFailed(true); });
            if (!v.heard)
                FB.db.doc(handInPath(v)).set({ heard: true }, { merge: true }).catch(() => { });
            return () => { live = false; if (made)
                URL.revokeObjectURL(made); };
        }, [v.id]);
        const send = async () => {
            setBusy(true);
            let spoken = say;
            if (rec.blob) {
                try {
                    spoken = await saveSay(rec.blob, rec.secs);
                }
                catch (e) {
                    flash(e && e.message === "too-long" ? "That recording is too long. Try a shorter one." : "The recording didn't save. Check your connection and try again.");
                    setBusy(false);
                    return;
                }
            }
            const r = { stars, say: spoken, note: note.trim(), title: v.title || "", lessonId: v.lessonId || "", at: todayISO() };
            if (canReward || (reply && reply.off)) {
                r.off = canReward && stars === 3 ? off : 0;
                r.offAt = (reply && Number(reply.off) > 0 && reply.offAt) || todayISO();
            }
            Promise.all([saveReply(v.sid, v.id, r), FB.db.doc(handInPath(v)).set({ heard: true, replied: true }, { merge: true })])
                .then(() => {
                const was = reply && reply.say;
                if (was && (!spoken || spoken.id !== was.id))
                    dropSay(was);
                setSay(spoken);
                rec.reset();
                const done = r.off > 0 ? `Reply sent, and ${fcfa(r.off)} off for ${v.name}.` : "Reply sent.";
                flash(done);
                /* tapping again without changing anything doesn't ring their phone twice */
                const same = reply && (reply.stars || 0) === r.stars && (reply.note || "") === r.note && ((reply.say || {}).id || "") === ((spoken || {}).id || "") && (Number(reply.off) || 0) === (r.off || 0);
                const uid = FB.auth.currentUser && FB.auth.currentUser.uid;
                if (same || !uid)
                    return;
                notifyReply(uid, v, r).then((n) => flash(n ? `${done} ${v.name} got a notification.` : n === 0 ? `${done} ${v.name} sees it in the app, but hasn't turned on notifications.` : `${done} ${v.name} sees it under that homework.`), () => flash(`${done} The notification didn't go out.`));
            }, () => flash("That didn't save. Check your connection and try again."))
                .then(() => setBusy(false));
        };
        const remove = () => (isText ? FB.db.doc(handInPath(v)).delete() : deleteVoice(v))
            .then(() => flash(isText ? "Answer deleted." : "Recording deleted."), () => flash("That didn't delete. Try again."));
        return (React.createElement("div", { className: "voice-open" },
            isText ? React.createElement("p", { className: "written-text sel" }, v.text)
                : failed ? React.createElement("p", { className: "say-result error" }, "This recording didn't load. Check your connection and try again.")
                    : url ? React.createElement("audio", { controls: true, src: url, className: "voice-audio" }) : React.createElement("p", { className: "muted small" }, "Loading the recording..."),
            React.createElement("p", { className: "sub-h" }, "Your reply"),
            React.createElement("div", { className: "star-pick", role: "group", "aria-label": "Stars" }, [1, 2, 3].map((n) => (React.createElement("button", { key: n, className: "star-btn" + (stars >= n ? " on" : ""), "aria-label": `${n} ${n === 1 ? "star" : "stars"}`, "aria-pressed": stars === n, onClick: () => setStars(stars === n ? 0 : n) },
                React.createElement(Icon, { name: "star", size: 26 }))))),
            stars === 3 && React.createElement("p", { className: "hint" },
                "\uD83C\uDF43 3 stars feed ",
                v.name,
                "'s tortoise 2 leaves."),
            student && student.rewards && stars === 3 && (already ? React.createElement("p", { className: "hint" }, "This homework already earned its reward.") : (React.createElement("div", { className: "off-pick" },
                React.createElement("p", { className: "sub-h" }, "Take off their payment"),
                React.createElement("div", { className: "chip-pick", role: "group", "aria-label": "Take off their payment" }, [...REWARDS, 0].map((x) => React.createElement("button", { key: x, type: "button", "aria-pressed": off === x, onClick: () => setOff(x) }, x ? fcfa(x) : "Nothing")))))),
            React.createElement(Field, { label: "A short note (optional)" },
                React.createElement("textarea", { className: "inp", rows: 2, value: note, placeholder: isText ? "Well done! Remember: she goes, he goes, with an s." : "Great pronunciation! Next time, say 'three' with your tongue between your teeth.", onChange: (e) => setNote(e.target.value) })),
            canRecord && (React.createElement("div", { className: "say-reply" },
                React.createElement("p", { className: "sub-h" }, "Voice message (optional)"),
                rec.state === "recording" ? React.createElement("button", { className: "btn rec", onClick: rec.stop },
                    React.createElement(Icon, { name: "stop", size: 16 }),
                    "Stop \u00B7 ",
                    mmss(rec.secs))
                    : rec.state === "done" ? React.createElement(React.Fragment, null,
                        React.createElement("audio", { controls: true, src: rec.url, className: "voice-audio" }),
                        React.createElement("button", { className: "btn ghost sm", onClick: rec.reset, disabled: busy }, "Remove"))
                        : say ? React.createElement("div", { className: "pay-actions" },
                            React.createElement(SayPlayer, { say: say, label: "Your voice message", wait: "Opening...", fail: "It didn't open. Try again." }),
                            React.createElement("button", { className: "btn ghost sm", onClick: () => setSay(null) }, "Remove"))
                            : React.createElement("button", { className: "btn ghost", onClick: rec.start },
                                React.createElement(Icon, { name: "mic", size: 16 }),
                                "Record a voice message"),
                rec.error && React.createElement("p", { className: "say-result error", role: "alert" }, rec.error))),
            React.createElement("div", { className: "pay-actions" },
                React.createElement("button", { className: "btn", onClick: send, disabled: busy || rec.state === "recording" || (!stars && !note.trim() && !rec.blob && !say) }, busy ? "Sending..." : reply ? "Update reply" : "Send reply"),
                React.createElement(ConfirmButton, { label: isText ? "Delete answer" : "Delete recording", onConfirm: remove }))));
    }
    const snippet = (x, n = 60) => { const s = String(x || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
    const FOLDER_TINTS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--star)", "#7B57B8", "#D06A2B"];
    /* [{ day, items }] in the order given */
    const byDay = (list, dayOf) => {
        const days = [];
        list.forEach((x) => { const day = dayOf(x), d = days.find((y) => y.day === day); if (d)
            d.items.push(x);
        else
            days.push({ day, items: [x] }); });
        return days;
    };
    /* a student's answers, each opening to read or play it and reply */
    function AnswerRows({ items, progressMap, student, flash, dated = false }) {
        const [openId, setOpenId] = useState(null);
        return (React.createElement("ul", { className: "rows voice-list" }, items.map((v) => {
            const key = v.kind + ":" + v.id;
            const replies = (progressMap[v.sid] || {}).replies || {}, reply = replies[v.id];
            const isOpen = openId === key;
            const what = v.kind === "text" ? `Wrote: “${snippet(v.text)}”` : `Voice note, ${mmss(v.secs || 0)}`;
            const at = v.at ? new Date(v.at) : null;
            return (React.createElement("li", { key: key },
                React.createElement("button", { className: "row-btn", "aria-expanded": isOpen, onClick: () => setOpenId(isOpen ? null : key) },
                    React.createElement("span", { className: "row-main" },
                        React.createElement("span", { className: "row-title" },
                            dated && at ? fmtDate(isoOf(at)) : v.title || "Homework",
                            !v.heard && React.createElement("span", { className: "new-chip" }, "New")),
                        React.createElement("span", { className: "row-sub" },
                            at ? at.toTimeString().slice(0, 5) + ". " : "",
                            what),
                        reply && React.createElement("span", { className: "row-sub" },
                            "Replied",
                            reply.stars ? " " + "★".repeat(reply.stars) : "",
                            reply.off > 0 ? `, ${fcfa(reply.off)} off` : "")),
                    React.createElement(Icon, { name: isOpen ? "x" : v.kind === "text" ? "pencil" : "play", size: 16 })),
                isOpen && React.createElement(HandInNote, { v: v, reply: reply, student: student, replies: replies, flash: flash })));
        })));
    }
    /* One folder per student, by name; inside, their answers under the day they sent them, newest first (the teacher asked, 24 Dec 2026). */
    function VoiceInbox({ notes, progressMap, roster = [], flash }) {
        const [who, setWho] = useState(null);
        const list = Object.values(notes).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
        if (!list.length)
            return React.createElement(Empty, { text: "When students write or record their homework, their answers show up here." });
        const byName = (a, b) => String(a.name).localeCompare(String(b.name));
        const people = [...new Set(list.map((v) => v.sid))].map((sid) => {
            const mine = list.filter((v) => v.sid === sid), r = roster.find((x) => x.id === sid) || null;
            return { sid, r, name: (r && r.name) || mine[0].name || "Student", mine, days: byDay(mine, (v) => (v.at ? isoOf(new Date(v.at)) : "")), fresh: mine.filter((v) => !v.heard).length };
        }).sort(byName);
        const none = roster.filter((r) => !people.some((p) => p.sid === r.id)).sort(byName);
        return (React.createElement(React.Fragment, null,
            React.createElement("ul", { className: "folders ans-folders" }, people.map((p, k) => {
                const open = who === p.sid || people.length === 1;
                const last = p.days[0].day;
                return (React.createElement("li", { key: p.sid, style: { "--t": FOLDER_TINTS[k % FOLDER_TINTS.length] } },
                    React.createElement("button", { className: "folder slim", "aria-expanded": open, onClick: () => { setWho(open ? null : p.sid); } },
                        React.createElement("span", { className: "row-main" },
                            React.createElement("span", { className: "row-title" },
                                p.name,
                                p.fresh > 0 && React.createElement("span", { className: "new-chip" },
                                    p.fresh,
                                    " new")),
                            React.createElement("span", { className: "row-sub" },
                                p.mine.length,
                                " ",
                                p.mine.length === 1 ? "answer" : "answers",
                                last ? `. Last one ${fmtDate(last)}` : "")),
                        React.createElement("span", { className: "ans-arrow" + (open ? " open" : ""), "aria-hidden": "true" }, "\u203A")),
                    open && p.days.map((d) => (React.createElement("div", { key: d.day, className: "ans-day" },
                        React.createElement("p", { className: "day-name" }, d.day ? longDate(d.day) : "No date"),
                        React.createElement(AnswerRows, { items: d.items, progressMap: progressMap, student: p.r, flash: flash }))))));
            })),
            none.length > 0 && React.createElement("p", { className: "hint" },
                "No answers yet: ",
                none.map((r) => r.name).join(", "),
                ".")));
    }
    /* ---------- cancelling and moving a class ---------- */
    function upcomingClasses(slots, changes, now, days = 14) {
        const out = [];
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        for (let k = 0; k < days; k++) {
            const d = new Date(start);
            d.setDate(start.getDate() + k);
            const iso = isoOf(d);
            const wd = (d.getDay() + 6) % 7;
            slots.forEach((s) => {
                if (Number(s.day) !== wd)
                    return;
                if (changes.some((c) => c.slot === s.id && c.date === iso))
                    return;
                const [h, m] = (s.start || "00:00").split(":").map(Number);
                const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
                if (at.getTime() + (Number(s.minutes) || 60) * 60000 <= now.getTime())
                    return;
                out.push({ s, at, date: iso, key: s.id });
            });
        }
        changes.forEach((c) => {
            if (!c.makeup)
                return;
            const s = slots.find((x) => x.id === c.slot);
            if (!s)
                return;
            const [h, m] = (c.makeup.start || "00:00").split(":").map(Number);
            const md = parseISO(c.makeup.date);
            const at = new Date(md.getFullYear(), md.getMonth(), md.getDate(), h, m);
            if (at.getTime() + (Number(s.minutes) || 60) * 60000 <= now.getTime())
                return;
            out.push({ s, at, date: c.makeup.date, key: c.id, makeup: true });
        });
        return out.sort((a, b) => a.at - b.at);
    }
    function nextDatesOf(slot, count = 6) {
        const out = [];
        const now = new Date();
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        for (let k = 0; k < 60 && out.length < count; k++) {
            if ((d.getDay() + 6) % 7 === Number(slot.day))
                out.push(isoOf(d));
            d.setDate(d.getDate() + 1);
        }
        return out;
    }
    function changeNotice(c, s) {
        const fr = `Cours du ${fmtDate(c.date, "fr")} à ${s.start} annulé.` + (c.makeup ? ` Rattrapage le ${fmtDate(c.makeup.date, "fr")} à ${c.makeup.start}.` : "");
        const en = `The class on ${fmtDate(c.date, "en")} at ${s.start} is cancelled.` + (c.makeup ? ` Make-up class on ${fmtDate(c.makeup.date, "en")} at ${c.makeup.start}.` : "");
        return fr + "\n" + en + (c.note ? "\n" + c.note : "");
    }
    function ChangeForm({ slot, change, onSave, onCancel }) {
        const dates = change ? [change.date] : nextDatesOf(slot);
        const [date, setDate] = useState(dates[0]);
        const [note, setNote] = useState(change ? change.note || "" : "");
        const [withMakeup, setWithMakeup] = useState(!!change);
        const [mDate, setMDate] = useState(change && change.makeup ? change.makeup.date : "");
        const [mStart, setMStart] = useState(change && change.makeup ? change.makeup.start : slot.start);
        const [err, setErr] = useState("");
        const save = () => {
            if (withMakeup && (!mDate || mDate < todayISO() || !mStart)) {
                setErr("Pick a make-up date from today on, and a start time.");
                return;
            }
            onSave({ date, note: note.trim(), makeup: withMakeup ? { date: mDate, start: mStart } : null });
        };
        return (React.createElement("div", { className: "form" },
            React.createElement("p", { className: "form-title" },
                change ? "Schedule the make-up class" : "Cancel or move a class",
                ": ",
                slot.group,
                ", ",
                DAYS.en[slot.day],
                " ",
                slot.start),
            !change && (React.createElement(Field, { label: "Which class" },
                React.createElement("select", { id: "chg-date", className: "inp", value: date, onChange: (e) => setDate(e.target.value) }, dates.map((d) => React.createElement("option", { key: d, value: d }, fmtDate(d)))))),
            !change && React.createElement(Field, { label: "Note for students (optional)" },
                React.createElement("input", { id: "chg-note", className: "inp", value: note, placeholder: "Sorry, I have a football match.", onChange: (e) => setNote(e.target.value) })),
            !change && React.createElement("label", { className: "check" },
                React.createElement("input", { id: "chg-makeup", type: "checkbox", checked: withMakeup, onChange: (e) => setWithMakeup(e.target.checked) }),
                "Move it: schedule a make-up class now"),
            withMakeup && (React.createElement("div", { className: "grid2" },
                React.createElement(Field, { label: "Make-up date" },
                    React.createElement("input", { id: "chg-mdate", className: "inp", type: "date", min: todayISO(), value: mDate, onChange: (e) => setMDate(e.target.value) })),
                React.createElement(Field, { label: "Starts at" },
                    React.createElement("input", { id: "chg-mstart", className: "inp", type: "time", value: mStart, onChange: (e) => setMStart(e.target.value) })))),
            !change && !withMakeup && React.createElement("p", { className: "hint" }, "The class goes on your list of make-ups you owe. Students won't be counted for it."),
            React.createElement("p", { className: "hint" }, "The group gets an announcement in French and English automatically."),
            err && React.createElement("p", { className: "err", role: "alert" }, err),
            React.createElement("div", { className: "form-actions" },
                React.createElement("button", { className: "btn", onClick: save }, change ? "Save make-up class" : withMakeup ? "Move class" : "Cancel class"),
                React.createElement("button", { className: "btn ghost", onClick: onCancel }, "Go back"))));
    }
    /* ---------- receipts, school invoices, certificates ---------- */
    function receiptText(r, p) {
        const fr = r.lang === "fr";
        const n = r.size || DEFAULT_CLASSES;
        const no = `${String(p.date || todayISO()).slice(0, 7).replace("-", "")}-${String(p.id).slice(0, 4).toUpperCase()}`;
        if (fr)
            return [`Reçu Bright Minds N° ${no}`, `Élève : ${r.name}`, `Montant reçu : ${fcfa(p.amount)}`, `Pour : ${n} cours`, `Date : ${fmtDate(p.date, "fr")}`, r.fee ? (r.owed > 0 ? `Reste à payer : ${fcfa(r.owed)}` : `Ces ${n} cours sont réglés.`) : "", "Merci !"].filter(Boolean).join("\n");
        return [`Bright Minds receipt No. ${no}`, `Student: ${r.name}`, `Amount received: ${fcfa(p.amount)}`, `For: ${n} classes`, `Date: ${fmtDate(p.date, "en")}`, r.fee ? (r.owed > 0 ? `Still to pay: ${fcfa(r.owed)}` : `These ${n} classes are fully paid.`) : "", "Thank you!"].filter(Boolean).join("\n");
    }
    function schoolSummary(r, month) {
        const fr = r.lang !== "en";
        const m = monthLabel(month, fr ? "fr" : "en");
        const who = r.contact || r.name;
        const rest = Math.max(0, r.due - r.paid);
        if (fr)
            return `Bonjour ${who}, voici le récapitulatif des cours d'anglais Bright Minds pour ${m} : ${r.vs.length} séance${r.vs.length > 1 ? "s" : ""}, ${plainNum(r.hours, 2)} heure${r.hours > 1 ? "s" : ""}. Total : ${fcfa(r.due)}${r.paid > 0 ? `, déjà payé ${fcfa(r.paid)}, reste ${fcfa(rest)}` : ""}. Je vous envoie la facture N° ${r.number}. Merci !`;
        return `Hello ${who}, here is the Bright Minds English classes summary for ${m}: ${r.vs.length} visit${r.vs.length === 1 ? "" : "s"}, ${plainNum(r.hours, 2)} hours. Total: ${fcfa(r.due)}${r.paid > 0 ? `, already paid ${fcfa(r.paid)}, balance ${fcfa(rest)}` : ""}. I'm sending invoice No. ${r.number}. Thank you!`;
    }
    function winAnsi(s) {
        return Array.from(String(s)).map((ch) => {
            const c = ch.charCodeAt(0);
            if (c < 256)
                return ch;
            if (c === 0x2018 || c === 0x2019)
                return "'";
            if (c === 0x201c || c === 0x201d)
                return '"';
            if (c === 0x2013 || c === 0x2014)
                return "-";
            if (c === 0x2026)
                return "...";
            if (c === 0x202f || c === 0x2009)
                return " ";
            return "?";
        }).join("");
    }
    async function invoicePdf({ school, visits, hours, due, paid, month, number, teacher, pay }) {
        const PDFLib = await loadScript(PDF_LIB, "PDFLib");
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const L = school.lang === "en" ? "en" : "fr";
        const fr = L === "fr";
        const doc = await PDFDocument.create();
        doc.setTitle(winAnsi(`${fr ? "Facture" : "Invoice"} ${number}`));
        const W = 595.28, H = 841.89;
        const page = doc.addPage([W, H]);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const bold = await doc.embedFont(StandardFonts.HelveticaBold);
        const ink = rgb(0.11, 0.16, 0.42), soft = rgb(0.35, 0.38, 0.55), red = rgb(0.86, 0.23, 0.33), rule = rgb(0.85, 0.86, 0.94), band = rgb(0.95, 0.96, 0.99);
        const text = (s, x, y, size = 11, f = font, color = ink) => page.drawText(winAnsi(s), { x, y, size, font: f, color });
        const right = (s, xr, y, size = 11, f = font, color = ink) => text(s, xr - f.widthOfTextAtSize(winAnsi(s), size), y, size, f, color);
        const wrap = (s, x, y, maxW, size = 10, f = font, color = ink) => {
            let line = "", yy = y;
            winAnsi(s).split(" ").forEach((w) => {
                const tryLine = line ? line + " " + w : w;
                if (f.widthOfTextAtSize(tryLine, size) > maxW && line) {
                    text(line, x, yy, size, f, color);
                    yy -= size + 4;
                    line = w;
                }
                else
                    line = tryLine;
            });
            if (line) {
                text(line, x, yy, size, f, color);
                yy -= size + 4;
            }
            return yy;
        };
        const X = 78, R = W - 52;
        page.drawRectangle({ x: 58, y: 0, width: 1.5, height: H, color: red });
        let y = H - 64;
        text("Bright Minds", X, y, 24, bold);
        right(fr ? "FACTURE" : "INVOICE", R, y + 2, 18, bold);
        y -= 18;
        text(fr ? "Cours d'anglais" : "English classes", X, y, 11, font, soft);
        right(`${fr ? "N°" : "No."} ${number}`, R, y, 11);
        y -= 16;
        if (teacher.name)
            text(teacher.name, X, y);
        right(`Date : ${new Date().toLocaleDateString(LOCALE[L], { day: "numeric", month: "long", year: "numeric" })}`, R, y);
        y -= 14;
        if (teacher.phone)
            text(teacher.phone, X, y);
        y -= 42;
        text(fr ? "Facturé à" : "Billed to", X, y, 10, bold, soft);
        y -= 17;
        text(school.name, X, y, 13, bold);
        if (school.contact) {
            y -= 15;
            text(`${fr ? "À l'attention de" : "Attention:"} ${school.contact}`, X, y);
        }
        y -= 26;
        text(`${fr ? "Période :" : "Period:"} ${monthLabel(month, L)}`, X, y, 11, bold);
        y -= 34;
        page.drawRectangle({ x: X - 8, y: y - 7, width: R - X + 14, height: 24, color: band });
        text("Description", X, y, 10, bold);
        right(fr ? "Quantité" : "Quantity", 350, y, 10, bold);
        right(fr ? "Prix (FCFA)" : "Price (FCFA)", 445, y, 10, bold);
        right("Total (FCFA)", R, y, 10, bold);
        y -= 26;
        const row = (desc, qty, price, total) => {
            text(desc, X, y);
            right(qty, 350, y);
            right(price, 445, y);
            right(total, R, y);
            y -= 9;
            page.drawLine({ start: { x: X - 8, y }, end: { x: R + 6, y }, thickness: 0.6, color: rule });
            y -= 17;
        };
        row(fr ? "Cours d'anglais (heures)" : "English classes (hours)", plainNum(hours, 2), plainNum(school.rate), plainNum(hours * school.rate));
        if (school.transport)
            row(fr ? "Transport (déplacements)" : "Transport (visits)", String(visits.length), plainNum(school.transport), plainNum(visits.length * school.transport));
        y -= 4;
        right(`TOTAL : ${plainNum(due)} FCFA`, R, y, 13, bold);
        if (paid > 0) {
            y -= 18;
            right(`${fr ? "Déjà payé :" : "Already paid:"} ${plainNum(paid)} FCFA`, R, y, 11, font, soft);
            y -= 16;
            right(`${fr ? "Reste à payer :" : "Balance due:"} ${plainNum(Math.max(0, due - paid))} FCFA`, R, y, 11, bold);
        }
        y -= 36;
        text(fr ? "Détail des séances" : "Sessions", X, y, 10, bold, soft);
        y -= 16;
        y = wrap(visits.map((x) => `${fmtShort(x.date, L)} (${plainNum(x.hours, 2)} h)`).join(", ") || "-", X, y, R - X);
        const methods = pay.methods.filter((m) => m.number);
        if (methods.length) {
            y -= 18;
            text(fr ? "Paiement" : "Payment", X, y, 10, bold, soft);
            y -= 16;
            methods.forEach((m) => { text(`${m.kind} : ${m.number}${pay.accountName ? ` (${fr ? "au nom de" : "name:"} ${pay.accountName})` : ""}`, X, y, 10); y -= 14; });
        }
        y -= 22;
        text(fr ? "Merci pour votre confiance." : "Thank you for your trust.", X, y, 11, font, soft);
        const bytes = await doc.save();
        return new Blob([bytes], { type: "application/pdf" });
    }
    async function drawCertificate({ name, level, lang, teacher }) {
        const W = 1600, H = 1131;
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const g = c.getContext("2d");
        const HEAD = '"Poppins", "DM Sans", sans-serif', BODY = '"DM Sans", sans-serif';
        try {
            await Promise.all([document.fonts.load('bold 64px "Poppins"'), document.fonts.load('bold 30px "DM Sans"'), document.fonts.load('34px "DM Sans"')]);
        }
        catch (e) { /* fallback fonts */ }
        const fr = lang === "fr";
        const ink = "#15233F", soft = "#56637B", accent = "#2A5AA6", flag = "#C2343F";
        g.fillStyle = "#F6F8FC";
        g.fillRect(0, 0, W, H);
        /* wax-print rings in two corners */
        const rings = (x, y) => { [[150, "#E7EEF9"], [128, "#F6F8FC"], [112, "#E7EEF9"], [92, "#F6F8FC"], [80, "#E7EEF9"]].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }); };
        rings(W - 62, H - 62);
        rings(62, 62);
        /* frame */
        g.strokeStyle = ink;
        g.lineWidth = 12;
        g.strokeRect(34, 34, W - 68, H - 68);
        g.lineWidth = 2;
        g.strokeRect(62, 62, W - 124, H - 124);
        /* woven strips along the top and bottom, in the app's blue, white and red */
        const weave = [["#2A5AA6", 36], ["#FFFFFF", 10], ["#C2343F", 30], ["#FFFFFF", 10], ["#15233F", 14], ["#A9C2E6", 6], ["#15233F", 6], ["#FFFFFF", 10]];
        const strip = (y) => {
            let x = 64;
            for (let k = 0; x < W - 64; k++) {
                const [col, w] = weave[k % weave.length];
                g.fillStyle = col;
                g.fillRect(x, y, Math.min(w, W - 64 - x), 18);
                x += w;
            }
            g.fillStyle = "rgba(0,0,0,.10)";
            for (let yy = y; yy < y + 18; yy += 3)
                g.fillRect(64, yy, W - 128, 1);
        };
        strip(64);
        strip(H - 82);
        const cx = W / 2;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillStyle = ink;
        g.font = "bold 64px " + HEAD;
        g.fillText(fr ? "Certificat de réussite" : "Certificate of Achievement", cx, 250);
        g.font = "bold 30px " + BODY;
        {
            const w = g.measureText("Bright Minds").width, bw = g.measureText("B").width;
            g.textAlign = "left";
            g.fillStyle = flag;
            g.fillText("B", cx - w / 2, 315);
            g.fillStyle = accent;
            g.fillText("right Minds", cx - w / 2 + bw, 315);
            g.textAlign = "center";
        }
        g.fillStyle = soft;
        g.font = "34px " + BODY;
        g.fillText(fr ? "Nous certifions que" : "This certifies that", cx, 430);
        let size = 96;
        g.font = `bold ${size}px ${HEAD}`;
        while (g.measureText(name).width > W - 420 && size > 48) {
            size -= 4;
            g.font = `bold ${size}px ${HEAD}`;
        }
        const nw = g.measureText(name).width;
        g.fillStyle = "#D9E5F6";
        g.fillRect(cx - nw / 2 - 16, 560 - size * 0.3, nw + 32, size * 0.36);
        g.fillStyle = ink;
        g.fillText(name, cx, 560);
        g.font = "38px " + BODY;
        g.fillText(fr ? `a terminé avec succès le niveau ${level} en anglais.` : `has successfully completed the ${level} level in English.`, cx, 670);
        g.textAlign = "left";
        g.fillStyle = soft;
        g.font = "30px " + BODY;
        const dateText = new Date().toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric" });
        g.fillText(fr ? `Fait le ${dateText}` : `Date: ${dateText}`, 160, 930);
        g.textAlign = "center";
        g.fillStyle = ink;
        g.fillRect(1020, 900, 420, 2);
        g.font = "bold 32px " + BODY;
        if (teacher)
            g.fillText(teacher, 1230, 950);
        g.fillStyle = soft;
        g.font = "28px " + BODY;
        g.fillText(fr ? "Professeur d'anglais" : "English teacher", 1230, teacher ? 990 : 950);
        return c;
    }
    function CertificatePanel({ r, teacherName, downloads }) {
        const [level, setLevel] = useState(r.level || "beginner");
        const [lang, setLang] = useState(r.lang);
        const [url, setUrl] = useState("");
        const [busy, setBusy] = useState(false);
        const [msg, setMsg] = useState("");
        const canvas = useRef(null);
        const make = async () => {
            setBusy(true);
            setMsg("");
            try {
                const c = await drawCertificate({ name: r.name, level: levelName(level, lang), lang, teacher: teacherName });
                canvas.current = c;
                setUrl(c.toDataURL("image/png"));
            }
            catch (e) {
                setMsg("The certificate couldn't be made. Try again.");
            }
            setBusy(false);
        };
        const save = () => {
            if (!canvas.current)
                return;
            if (!downloads) {
                setMsg("Saving files isn't available in this view. Press and hold the picture to save it.");
                return;
            }
            canvas.current.toBlob(async (blob) => {
                try {
                    await downloads.save({ filename: `Certificate-${fileSafe(r.name)}.png`, data: blob });
                    setMsg("Saved. Send it to the family on WhatsApp.");
                }
                catch (e) {
                    setMsg(e && e.code === "declined" ? "" : "The picture couldn't be saved. Try again.");
                }
            }, "image/png");
        };
        return (React.createElement("div", { className: "report" },
            React.createElement("p", { className: "form-title" }, "Certificate"),
            React.createElement("div", { className: "grid2" },
                React.createElement(Field, { label: "Level completed" },
                    React.createElement("select", { id: "cert-level-" + r.id, className: "inp", value: level, onChange: (e) => { setLevel(e.target.value); setUrl(""); } }, LEVELS.map((l) => React.createElement("option", { key: l.id, value: l.id }, l.en)))),
                React.createElement(Field, { label: "Language" },
                    React.createElement("select", { id: "cert-lang-" + r.id, className: "inp", value: lang, onChange: (e) => { setLang(e.target.value); setUrl(""); } },
                        React.createElement("option", { value: "fr" }, "French"),
                        React.createElement("option", { value: "en" }, "English")))),
            !teacherName && React.createElement("p", { className: "hint" }, "Add your name in Business, then Settings, to sign the certificate."),
            React.createElement("div", { className: "form-actions" },
                React.createElement("button", { className: "btn", onClick: make, disabled: busy }, busy ? "Making..." : url ? "Make it again" : "Make certificate"),
                url && React.createElement("button", { className: "btn ghost", onClick: save }, "Save picture")),
            url && React.createElement("img", { className: "cert-img", src: url, alt: `Certificate for ${r.name}` }),
            msg && React.createElement("p", { className: "hint", role: "status", style: { margin: "10px 0 0" } }, msg)));
    }
    /* ---------- Business tab: schools ---------- */
    function SchoolDetail({ r, month, v, teacher, pay, downloads, flash, fail, onEdit, onRemove }) {
        const [min, max] = monthRange(month);
        const [date, setDate] = useState(() => { const t = todayISO(); return t >= min && t <= max ? t : min; });
        const [hours, setHours] = useState("1.5");
        const rest = Math.max(0, r.due - r.paid);
        const [amountIn, setAmount] = useState(null);
        const amount = amountIn === null ? (rest ? String(rest) : "") : amountIn;
        const [busy, setBusy] = useState(false);
        const lang = r.lang === "en" ? "en" : "fr";
        const h = Number(String(hours).replace(",", "."));
        const logVisit = () => {
            if (!(h > 0) || date < min || date > max)
                return;
            v.save(Object.assign(Object.assign({}, v.data), { visits: [...v.data.visits, { id: uid(), schoolId: r.id, date, hours: h }] })).then(() => flash("Visit logged."), fail);
        };
        const recordPay = () => {
            const a = Number(amount);
            if (!(a > 0))
                return;
            v.save(Object.assign(Object.assign({}, v.data), { paid: [...v.data.paid, { id: uid(), schoolId: r.id, amount: a, date: todayISO() }] })).then(() => { flash("Payment recorded."); setAmount(null); }, fail);
        };
        const invoice = async () => {
            if (!downloads) {
                flash("Saving files isn't available in this browser.");
                return;
            }
            setBusy(true);
            try {
                const blob = await invoicePdf({ school: r, visits: r.vs, hours: r.hours, due: r.due, paid: r.paid, month, number: r.number, teacher, pay });
                await downloads.save({ filename: `${lang === "fr" ? "Facture" : "Invoice"}-${fileSafe(r.name)}-${month}.pdf`, data: blob });
                flash("Invoice saved. Send it to the school on WhatsApp.");
            }
            catch (e) {
                if (!(e && e.code === "declined"))
                    flash(e && e.message === "load failed" ? "The invoice maker couldn't load. Check your connection and try again." : "The invoice couldn't be made. Try again.");
            }
            setBusy(false);
        };
        const summary = schoolSummary(r, month);
        return (React.createElement("div", { className: "expand" },
            React.createElement("p", { className: "hint", style: { marginTop: 0 } },
                fcfa(r.rate),
                " an hour",
                r.transport ? `, plus ${fcfa(r.transport)} transport per visit` : "",
                ". Invoices in ",
                lang === "fr" ? "French" : "English",
                "."),
            React.createElement("div", { className: "code-box" },
                React.createElement("div", { className: "code-main" },
                    React.createElement("span", { className: "muted small" },
                        "Visits in ",
                        monthLabel(month)),
                    React.createElement("span", { className: "count-big" }, fcfa(r.due)),
                    React.createElement("span", { className: "muted small" },
                        r.vs.length,
                        " ",
                        r.vs.length === 1 ? "visit" : "visits",
                        ", ",
                        plainNum(r.hours, 2),
                        " hours",
                        r.paid ? `, ${fcfa(r.paid)} paid` : "")),
                React.createElement("div", { className: "pay-actions" },
                    React.createElement("input", { id: "visit-date-" + r.id, className: "inp log-date", type: "date", min: min, max: max, "aria-label": "Visit date", value: date, onChange: (e) => setDate(e.target.value) }),
                    React.createElement("input", { id: "visit-hours-" + r.id, className: "inp log-date hours-inp", type: "number", inputMode: "decimal", min: "0.5", step: "0.5", "aria-label": "Hours", value: hours, onChange: (e) => setHours(e.target.value) }),
                    React.createElement("button", { type: "button", className: "btn sm", disabled: !(h > 0), onClick: logVisit },
                        React.createElement(Icon, { name: "plus", size: 16 }),
                        "Log visit")),
                r.vs.length > 0 && (React.createElement("ul", { className: "pay-list taken-list", "aria-label": "Visits" }, r.vs.map((x) => (React.createElement("li", { key: x.id },
                    React.createElement("span", null, fmtDate(x.date)),
                    React.createElement("strong", null,
                        plainNum(x.hours, 2),
                        " h"),
                    React.createElement(ConfirmButton, { iconOnly: true, label: `Remove the visit on ${fmtDate(x.date)}`, onConfirm: () => v.save(Object.assign(Object.assign({}, v.data), { visits: v.data.visits.filter((y) => y.id !== x.id) })).catch(fail) }))))))),
            React.createElement("div", { className: "form-actions", style: { marginBottom: 14 } },
                React.createElement("button", { className: "btn", onClick: invoice, disabled: busy || !r.vs.length },
                    React.createElement(Icon, { name: "report", size: 16 }),
                    busy ? "Making invoice..." : "Invoice (PDF)"),
                r.phone ? React.createElement(WaButton, { phone: r.phone, text: summary, ghost: true }, "Send summary") : React.createElement(CopyButton, { text: summary, label: "Copy the summary", caption: "Copy summary" })),
            React.createElement("p", { className: "sub-h" }, "Payments from the school"),
            r.pays.length > 0 && (React.createElement("ul", { className: "pay-list" }, r.pays.map((p) => (React.createElement("li", { key: p.id },
                React.createElement("span", null, fmtDate(p.date)),
                React.createElement("strong", null, fcfa(p.amount)),
                React.createElement(ConfirmButton, { iconOnly: true, label: "Delete payment", onConfirm: () => v.save(Object.assign(Object.assign({}, v.data), { paid: v.data.paid.filter((y) => y.id !== p.id) })).catch(fail) })))))),
            React.createElement("div", { className: "inline-add" },
                React.createElement("input", { id: "school-pay-" + r.id, className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", "aria-label": "Amount paid (FCFA)", placeholder: "Amount (FCFA)", value: amount, onChange: (e) => setAmount(e.target.value) }),
                React.createElement("button", { className: "btn", onClick: recordPay, disabled: !(Number(amount) > 0) }, "Record payment")),
            React.createElement("div", { className: "form-actions" },
                React.createElement("button", { className: "btn ghost sm", onClick: onEdit },
                    React.createElement(Icon, { name: "pencil", size: 15 }),
                    "Edit school"),
                React.createElement(ConfirmButton, { label: "Remove school", onConfirm: onRemove }))));
    }
    function SchoolsSection({ biz, saveBiz, db, userId, flash, pay, downloads }) {
        const [month, setMonth] = useState(monthKey(new Date()));
        const v = useVisits(db, userId, month);
        const [form, setForm] = useState(null);
        const [err, setErr] = useState("");
        const [openId, setOpenId] = useState(null);
        const fail = () => flash("That didn't save. Check your connection and try again.");
        const teacher = { name: biz.teacher.name || pay.accountName, phone: biz.teacher.phone || pay.whatsapp };
        const upd = (k) => (e) => setForm(Object.assign(Object.assign({}, form), { [k]: e.target.value }));
        const submit = () => {
            const name = form.name.trim();
            if (!name) {
                setErr("Add the school's name.");
                return;
            }
            if (!(Number(form.rate) > 0)) {
                setErr("Add the hourly rate in FCFA.");
                return;
            }
            if (form.phone.trim() && !waDigits(form.phone)) {
                setErr("That WhatsApp number looks too short. Use the full number.");
                return;
            }
            const s = { id: form.id || uid(), name, contact: form.contact.trim(), phone: form.phone.trim(), rate: Number(form.rate), transport: Number(form.transport) || 0, lang: form.lang };
            saveBiz(Object.assign(Object.assign({}, biz), { schools: form.id ? biz.schools.map((x) => (x.id === s.id ? s : x)) : [...biz.schools, s] })).then(() => flash("School saved."), fail);
            setForm(null);
            setErr("");
        };
        const rows = biz.schools.map((s, i) => {
            const vs = v.data.visits.filter((x) => x.schoolId === s.id).sort((a, b) => a.date.localeCompare(b.date));
            const hours = vs.reduce((a, x) => a + (Number(x.hours) || 0), 0);
            const due = hours * s.rate + vs.length * (s.transport || 0);
            const pays = v.data.paid.filter((x) => x.schoolId === s.id);
            const paid = pays.reduce((a, x) => a + (Number(x.amount) || 0), 0);
            return Object.assign(Object.assign({}, s), { vs, hours, due, paid, pays, number: `BM-${month.replace("-", "")}-${pad(i + 1)}` });
        });
        const totalDue = rows.reduce((a, r) => a + r.due, 0);
        const totalPaid = rows.reduce((a, r) => a + r.paid, 0);
        return (React.createElement("div", null,
            React.createElement("div", { className: "h-row" },
                React.createElement("p", { className: "sub-h", style: { margin: 0 } }, "Schools you visit"),
                !form && React.createElement("button", { className: "btn sm", onClick: () => { setErr(""); setForm({ id: null, name: "", contact: "", phone: "", rate: "", transport: "", lang: "fr" }); } },
                    React.createElement(Icon, { name: "plus", size: 16 }),
                    "Add school")),
            form && (React.createElement("div", { className: "form" },
                React.createElement(Field, { label: "School name" },
                    React.createElement("input", { id: "sc-name", className: "inp", value: form.name, onChange: upd("name") })),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: "Contact person" },
                        React.createElement("input", { id: "sc-contact", className: "inp", value: form.contact, placeholder: "The director", onChange: upd("contact") })),
                    React.createElement(Field, { label: "Their WhatsApp" },
                        React.createElement("input", { id: "sc-phone", className: "inp", type: "tel", inputMode: "tel", placeholder: "07 00 00 00 00", value: form.phone, onChange: upd("phone") })),
                    React.createElement(Field, { label: "Rate per hour (FCFA)" },
                        React.createElement("input", { id: "sc-rate", className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", placeholder: "12500", value: form.rate, onChange: upd("rate") })),
                    React.createElement(Field, { label: "Transport per visit (FCFA)" },
                        React.createElement("input", { id: "sc-transport", className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", placeholder: "0", value: form.transport, onChange: upd("transport") }))),
                React.createElement(Field, { label: "Invoice language" },
                    React.createElement("select", { id: "sc-lang", className: "inp", value: form.lang, onChange: upd("lang") },
                        React.createElement("option", { value: "fr" }, "French"),
                        React.createElement("option", { value: "en" }, "English"))),
                err && React.createElement("p", { className: "err", role: "alert" }, err),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: submit }, "Save school"),
                    React.createElement("button", { className: "btn ghost", onClick: () => { setForm(null); setErr(""); } }, "Cancel")))),
            rows.length === 0 ? (!form && React.createElement(Empty, { text: "Add a school you teach at. Log each visit, and the app makes the monthly invoice for you." })) : (React.createElement(React.Fragment, null,
                React.createElement("div", { className: "month-nav" },
                    React.createElement("button", { className: "icon-btn", "aria-label": "Previous month", onClick: () => { setMonth((m) => shiftMonth(m, -1)); setOpenId(null); } },
                        React.createElement(Icon, { name: "left", size: 20 })),
                    React.createElement("strong", null, monthLabel(month)),
                    React.createElement("button", { className: "icon-btn", "aria-label": "Next month", onClick: () => { setMonth((m) => shiftMonth(m, 1)); setOpenId(null); } },
                        React.createElement(Icon, { name: "right", size: 20 }))),
                React.createElement("div", { className: "sum" },
                    React.createElement("p", { className: "muted small" }, "Due from schools"),
                    React.createElement("p", { className: "sum-big" }, fcfa(totalDue)),
                    React.createElement("div", { className: "sum-line" },
                        React.createElement("span", null, "Paid so far"),
                        React.createElement("strong", null, fcfa(totalPaid)))),
                React.createElement("ul", { className: "rows" }, rows.map((r) => (React.createElement("li", { key: r.id },
                    React.createElement("button", { className: "row-btn", "aria-expanded": openId === r.id, onClick: () => setOpenId(openId === r.id ? null : r.id) },
                        React.createElement("span", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, r.name),
                            React.createElement("span", { className: "row-sub" },
                                r.vs.length,
                                " ",
                                r.vs.length === 1 ? "visit" : "visits",
                                ", ",
                                plainNum(r.hours, 2),
                                " hours")),
                        React.createElement("span", { className: "amt" },
                            React.createElement("span", { className: "pill " + (r.due === 0 ? "none" : r.paid >= r.due ? "paid" : r.paid > 0 ? "partial" : "unpaid") }, r.due === 0 ? "No visits" : r.paid >= r.due ? "Paid" : r.paid > 0 ? "Part paid" : "Not paid"),
                            React.createElement("span", { className: "row-sub" },
                                num(r.due),
                                " FCFA"))),
                    openId === r.id && (React.createElement(SchoolDetail, { key: r.id + month, r: r, month: month, v: v, teacher: teacher, pay: pay, downloads: downloads, flash: flash, fail: fail, onEdit: () => { setErr(""); setForm({ id: r.id, name: r.name, contact: r.contact || "", phone: r.phone || "", rate: String(r.rate), transport: r.transport ? String(r.transport) : "", lang: r.lang || "fr" }); setOpenId(null); window.scrollTo(0, 0); }, onRemove: () => { saveBiz(Object.assign(Object.assign({}, biz), { schools: biz.schools.filter((x) => x.id !== r.id) })).catch(fail); setOpenId(null); } }))))))))));
    }
    /* ---------- Business tab: income ---------- */
    const SERIES = [{ k: "priv", label: "Private classes", cls: "c1" }, { k: "online", label: "Online groups", cls: "c2" }, { k: "schools", label: "Schools", cls: "c3" }];
    const shortMoney = (v) => (v >= 1e6 ? `${plainNum(v / 1e6, 1)} M` : v >= 1000 ? `${Math.round(v / 1000)} k` : String(Math.round(v)));
    function niceStep(x) { const p = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1)))); const n = x / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
    function IncomeChart({ months }) {
        const [hover, setHover] = useState(months.length - 1);
        const W = 520, H = 230, padL = 46, padR = 8, padT = 12, padB = 30;
        const max = Math.max(1, ...months.map((m) => m.total));
        const step = niceStep(max / 3);
        const top = Math.ceil(max / step) * step;
        const ticks = [];
        for (let v = 0; v <= top + 1; v += step)
            ticks.push(v);
        const bw = (W - padL - padR) / months.length;
        const barW = Math.min(46, bw * 0.56);
        const y = (v) => padT + (H - padT - padB) * (1 - v / top);
        const h = months[hover];
        return (React.createElement("div", { className: "chart" },
            React.createElement("div", { className: "legend" }, SERIES.map((s) => React.createElement("span", { key: s.k },
                React.createElement("i", { className: "sw " + s.cls }),
                s.label))),
            React.createElement("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Money collected each month for the last 6 months, by type of class" },
                ticks.map((v) => (React.createElement("g", { key: v },
                    React.createElement("line", { x1: padL, x2: W - padR, y1: y(v), y2: y(v), className: "grid" }),
                    React.createElement("text", { x: padL - 8, y: y(v) + 4, className: "tick", textAnchor: "end" }, shortMoney(v))))),
                months.map((m, i) => {
                    const cx = padL + bw * i + bw / 2;
                    let acc = 0;
                    const segs = SERIES.map((s) => { const val = m[s.k]; const y0 = y(acc); acc += val; return val > 0 ? { s, y0, y1: y(acc) } : null; }).filter(Boolean);
                    return (React.createElement("g", { key: m.m, className: "col" + (hover === i ? " on" : ""), tabIndex: 0, role: "button", "aria-label": `${monthLabel(m.m)}: ${fcfa(m.total)} collected`, onMouseEnter: () => setHover(i), onFocus: () => setHover(i), onClick: () => setHover(i) },
                        React.createElement("rect", { x: padL + bw * i, y: padT, width: bw, height: H - padT - padB, className: "hit" }),
                        segs.map((g, j) => (React.createElement("rect", { key: g.s.k, x: cx - barW / 2, y: g.y1, width: barW, height: Math.max(1, g.y0 - g.y1 - (j > 0 ? 2 : 0)), rx: j === segs.length - 1 ? 4 : 0, className: "seg-bar " + g.s.cls }))),
                        React.createElement("text", { x: cx, y: H - 10, textAnchor: "middle", className: "tick" + (hover === i ? " strong" : "") }, parseISO(m.m + "-01").toLocaleDateString("en-US", { month: "short" }))));
                })),
            h && (React.createElement("div", { className: "chart-detail", role: "status" },
                React.createElement("strong", null, monthLabel(h.m)),
                SERIES.map((s) => React.createElement("span", { key: s.k },
                    React.createElement("i", { className: "sw " + s.cls }),
                    s.label,
                    ": ",
                    fcfa(h[s.k]))),
                React.createElement("span", null,
                    "Total ",
                    fcfa(h.total),
                    ", yours after shares ",
                    fcfa(h.yours))))));
    }
    function IncomeSection({ db, userId, roster, schedule, changes, places }) {
        const [state, setState] = useState({ loading: true, slow: false, months: [] });
        useEffect(() => {
            if (!db || !userId)
                return undefined;
            let alive = true;
            const slowTimer = setTimeout(() => alive && setState((s) => (Object.assign(Object.assign({}, s), { slow: true }))), 10000);
            const base = "data/users/" + userId + "/money";
            const keys = [5, 4, 3, 2, 1, 0].map((k) => shiftMonth(monthKey(new Date()), -k));
            const get = (p) => db.doc(p).get().then((s) => (s.exists && s.data()) || {}).catch(() => ({}));
            Promise.all([get(base), ...keys.flatMap((m) => [get(base + "/months/" + m), get(base + "/attendance/" + m), get(base + "/visits/" + m)])]).then(([feesDoc, ...rest]) => {
                if (!alive)
                    return;
                clearTimeout(slowTimer);
                const fees = feesDoc.fees || {};
                const ctx = { schedule, changes, places };
                const months = keys.map((m, i) => {
                    const pays = arr(rest[i * 3].payments), taken = arr(rest[i * 3 + 1].taken), visits = rest[i * 3 + 2];
                    let priv = 0, online = 0, cut = 0;
                    const seen = new Set();
                    roster.forEach((r) => {
                        const sm = studentMonth(r, fees, pays, taken, ctx);
                        seen.add(r.id);
                        if (sm.online)
                            online += sm.paid;
                        else
                            priv += sm.paid;
                        cut += sm.cut;
                    });
                    pays.forEach((p) => { if (!seen.has(p.studentId))
                        priv += Number(p.amount) || 0; });
                    const schools = arr(visits.paid).reduce((a, p) => a + (Number(p.amount) || 0), 0);
                    const total = priv + online + schools;
                    return { m, priv, online, schools, total, cut, yours: total - cut };
                });
                setState({ loading: false, slow: false, months });
            });
            return () => { alive = false; clearTimeout(slowTimer); };
        }, [db, userId]);
        if (state.loading)
            return React.createElement("p", { className: "empty", role: "status" }, state.slow ? "Your records can't be reached yet. Check your connection." : "Adding up your last 6 months...");
        const sum = state.months.reduce((a, m) => a + m.yours, 0);
        return (React.createElement("div", null,
            React.createElement("div", { className: "sum" },
                React.createElement("p", { className: "muted small" }, "Yours after shares, last 6 months"),
                React.createElement("p", { className: "sum-big" }, fcfa(sum)),
                React.createElement("p", { className: "muted small" },
                    "About ",
                    fcfa(sum / 6),
                    " a month")),
            React.createElement(IncomeChart, { months: state.months }),
            React.createElement("div", { className: "table-wrap" },
                React.createElement("table", { className: "tbl" },
                    React.createElement("thead", null,
                        React.createElement("tr", null,
                            React.createElement("th", { scope: "col" }, "Month"),
                            React.createElement("th", { scope: "col" }, "Collected"),
                            React.createElement("th", { scope: "col" }, "Shares"),
                            React.createElement("th", { scope: "col" }, "Yours"))),
                    React.createElement("tbody", null, [...state.months].reverse().map((m) => (React.createElement("tr", { key: m.m },
                        React.createElement("th", { scope: "row" }, monthLabel(m.m)),
                        React.createElement("td", null, num(m.total)),
                        React.createElement("td", null, num(m.cut)),
                        React.createElement("td", null,
                            React.createElement("strong", null, num(m.yours))))))))),
            React.createElement("p", { className: "hint", style: { marginTop: 10 } }, "Amounts in FCFA, from the payments you record. Online groups are students whose classes have an online link or take place online.")));
    }
    /* ---------- Business tab: settings ---------- */
    function BizSettings({ biz, saveBiz, schedule, pay, flash, notify }) {
        const names = useMemo(() => {
            const seen = new Map();
            [...schedule.map((s) => placeName(s)), ...biz.places.map((p) => p.name), "Home"].forEach((n) => { if (n && !seen.has(placeKey(n)))
                seen.set(placeKey(n), n); });
            return [...seen.values()];
        }, [schedule, biz.places]);
        const [name, setName] = useState(biz.teacher.name || pay.accountName || "");
        const [phone, setPhone] = useState(biz.teacher.phone || pay.whatsapp || "");
        const [pcts, setPcts] = useState(() => {
            const o = {};
            names.forEach((n) => {
                const p = biz.places.find((x) => placeKey(x.name) === placeKey(n));
                o[n] = p ? String(p.pct) : !biz.places.length && placeKey(n) === "school" ? "40" : "";
            });
            return o;
        });
        const save = () => {
            const places = names.map((n) => ({ name: n, pct: Math.min(100, Math.max(0, Number(pcts[n]) || 0)) })).filter((p) => p.pct > 0);
            saveBiz(Object.assign(Object.assign({}, biz), { teacher: { name: name.trim(), phone: phone.trim() }, places })).then(() => flash("Settings saved."), () => flash("That didn't save. Check your connection and try again."));
        };
        return (React.createElement("div", null,
            React.createElement("p", { className: "sub-h" }, "Your details"),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Shown on invoices and certificates."),
            React.createElement("div", { className: "grid2" },
                React.createElement(Field, { label: "Your name" },
                    React.createElement("input", { id: "me-name", className: "inp", value: name, onChange: (e) => setName(e.target.value) })),
                React.createElement(Field, { label: "Your phone" },
                    React.createElement("input", { id: "me-phone", className: "inp", type: "tel", inputMode: "tel", value: phone, onChange: (e) => setPhone(e.target.value) }))),
            React.createElement("p", { className: "sub-h", style: { marginTop: 14 } }, "Shares by place"),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "The part of a student's fee that goes to the place where the class happens. The app works it out from where each class was actually taught."),
            React.createElement("ul", { className: "rows", style: { marginBottom: 16 } }, names.map((n) => (React.createElement("li", { key: n, className: "place-row" },
                React.createElement("span", { className: "row-title" }, n),
                React.createElement("span", { className: "pct" },
                    React.createElement("input", { id: "pct-" + placeKey(n).replace(/[^a-z0-9]+/g, "-"), className: "inp", type: "number", inputMode: "numeric", min: "0", max: "100", "aria-label": `Share for ${n} (%)`, placeholder: "0", value: pcts[n] || "", onChange: (e) => setPcts(Object.assign(Object.assign({}, pcts), { [n]: e.target.value })) }),
                    "%"))))),
            React.createElement("button", { className: "btn", onClick: save }, "Save settings"),
            notify,
            React.createElement(ImportBackup, null)));
    }
    /* ---------- join page ---------- */
    const DEFAULT_OFFERS = [
        { title: "Cours particuliers", price: 50000, per: "pack", note: "2 cours par semaine, 1 heure, à domicile ou à l'école" },
        { title: "Cours individuel en ligne", price: 40000, per: "pack", note: "2 cours par semaine" },
    ];
    function JoinSettings({ join, saveJoin, groups: allGroups, roster, pay, flash }) {
        const solo = soloSet(roster, allGroups);
        const groups = allGroups.filter((g) => !solo.has(g));
        const [form, setForm] = useState(() => ({
            intro: join.intro, contact: join.contact, about: join.about, place: join.place, highlights: join.highlights.join("\n"),
            reviews: join.reviews.map((r) => ({ id: r.id || uid(), text: r.text, who: r.who || "" })),
            offers: (join.offers.length ? join.offers : DEFAULT_OFFERS.map(fullOffer)).map((o) => ({ id: o.id || uid(), title: o.title, titleEn: o.titleEn || "", price: String(o.price || ""), priceHome: String(o.priceHome || ""), per: o.per || "pack", note: o.note || "", noteEn: o.noteEn || "" })),
            groups: groups.filter((g) => g !== EVERYONE).map((g) => { const j = join.groups.find((x) => x.group === g); return { group: g, show: !!j, capacity: j ? String(j.capacity) : "4" }; }),
        }));
        const [err, setErr] = useState("");
        const updO = (id, k) => (e) => setForm(Object.assign(Object.assign({}, form), { offers: form.offers.map((o) => (o.id === id ? Object.assign(Object.assign({}, o), { [k]: e.target.value }) : o)) }));
        const updG = (g, k, val) => setForm(Object.assign(Object.assign({}, form), { groups: form.groups.map((x) => (x.group === g ? Object.assign(Object.assign({}, x), { [k]: val }) : x)) }));
        const save = () => {
            if (form.contact.trim() && !waDigits(form.contact)) {
                setErr("That WhatsApp number looks too short. Use the full number.");
                return;
            }
            setErr("");
            saveJoin({
                intro: form.intro.trim(), contact: form.contact.trim(), about: form.about.trim(), place: form.place.trim(),
                highlights: form.highlights.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4),
                reviews: form.reviews.filter((r) => r.text.trim()).map((r) => ({ id: r.id, text: r.text.trim(), who: r.who.trim() })),
                offers: form.offers.filter((o) => o.title.trim()).map((o) => ({ id: o.id, title: o.title.trim(), titleEn: o.titleEn.trim(), price: Number(o.price) || 0, priceHome: Number(o.priceHome) || 0, per: o.per, note: o.note.trim(), noteEn: o.noteEn.trim() })),
                groups: form.groups.filter((g) => g.show).map((g) => ({ group: g.group, capacity: Math.max(1, Number(g.capacity) || 1) })),
            });
            flash("Join page saved.");
        };
        return (React.createElement("div", null,
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "A page for new families: your classes, prices, open spots and a button to book a free trial, which comes to your app. Anyone with your app link can open it from the first screen with \"New student? See classes and prices\". You can also add #join to the end of the link to open it directly."),
            React.createElement(Field, { label: "Welcome message" },
                React.createElement("textarea", { id: "join-intro", className: "inp", value: form.intro, placeholder: STR.fr.joinTagline, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { intro: e.target.value })) })),
            React.createElement(Field, { label: "WhatsApp for trial bookings" },
                React.createElement("input", { id: "join-contact", className: "inp", type: "tel", inputMode: "tel", placeholder: pay.whatsapp || "07 00 00 00 00", value: form.contact, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { contact: e.target.value })) })),
            React.createElement("p", { className: "hint" }, "Leave it empty to use the number from How students pay."),
            React.createElement("p", { className: "sub-h", style: { marginTop: 14 } }, "For the free trial's Discover page"),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Leave any of these empty to use the ready-made text. Visitors see your words as you write them, so write in French."),
            React.createElement(Field, { label: "About you" },
                React.createElement("textarea", { id: "join-about", className: "inp", value: form.about, placeholder: STR.fr.discTeacher, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { about: e.target.value })) })),
            React.createElement(Field, { label: "Highlights (one per line, up to 4)" },
                React.createElement("textarea", { id: "join-hl", className: "inp", value: form.highlights, placeholder: [STR.fr.hl1, STR.fr.hl2, STR.fr.hl3, STR.fr.hl4].join("\n"), onChange: (e) => setForm(Object.assign(Object.assign({}, form), { highlights: e.target.value })) })),
            React.createElement(Field, { label: "Where classes happen" },
                React.createElement("input", { id: "join-place", className: "inp", value: form.place, placeholder: STR.fr.faq4a, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { place: e.target.value })) })),
            React.createElement("p", { className: "sub-h", style: { marginTop: 14 } }, "What families say"),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Short quotes from parents or students, with their OK. Use a first name or \"Maman de Awa\", never a full name."),
            form.reviews.map((r) => (React.createElement("div", { key: r.id, className: "method-edit" },
                React.createElement(Field, { label: "Quote" },
                    React.createElement("textarea", { id: "rv-text-" + r.id, className: "inp", value: r.text, onChange: (e) => setForm(Object.assign(Object.assign({}, form), { reviews: form.reviews.map((x) => (x.id === r.id ? Object.assign(Object.assign({}, x), { text: e.target.value }) : x)) })) })),
                React.createElement(Field, { label: "Who said it" },
                    React.createElement("input", { id: "rv-who-" + r.id, className: "inp", value: r.who, placeholder: "Maman de Awa, 7 ans", onChange: (e) => setForm(Object.assign(Object.assign({}, form), { reviews: form.reviews.map((x) => (x.id === r.id ? Object.assign(Object.assign({}, x), { who: e.target.value }) : x)) })) })),
                React.createElement("button", { className: "btn ghost sm danger", onClick: () => setForm(Object.assign(Object.assign({}, form), { reviews: form.reviews.filter((x) => x.id !== r.id) })) },
                    React.createElement(Icon, { name: "trash", size: 15 }),
                    "Remove")))),
            React.createElement("button", { className: "btn ghost sm", style: { marginBottom: 16 }, onClick: () => setForm(Object.assign(Object.assign({}, form), { reviews: [...form.reviews, { id: uid(), text: "", who: "" }] })) },
                React.createElement(Icon, { name: "plus", size: 16 }),
                "Add a quote"),
            React.createElement("p", { className: "sub-h", style: { marginTop: 14 } }, "Classes and prices"),
            form.offers.map((o) => (React.createElement("div", { key: o.id, className: "method-edit" },
                React.createElement(Field, { label: "Class, in French" },
                    React.createElement("input", { id: "of-title-" + o.id, className: "inp", value: o.title, onChange: updO(o.id, "title") })),
                React.createElement(Field, { label: "Class, in English" },
                    React.createElement("input", { id: "of-title-en-" + o.id, className: "inp", value: o.titleEn, onChange: updO(o.id, "titleEn") })),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: "Price (FCFA)" },
                        React.createElement("input", { id: "of-price-" + o.id, className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", value: o.price, onChange: updO(o.id, "price") })),
                    React.createElement(Field, { label: "Per" },
                        React.createElement("select", { id: "of-per-" + o.id, className: "inp", value: o.per, onChange: updO(o.id, "per") },
                            React.createElement("option", { value: "pack" }, "8 classes"),
                            React.createElement("option", { value: "month" }, "Month"),
                            React.createElement("option", { value: "class" }, "Class"),
                            React.createElement("option", { value: "hour" }, "Hour")))),
                React.createElement(Field, { label: "Price at their home, if different (FCFA)" },
                    React.createElement("input", { id: "of-home-" + o.id, className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", value: o.priceHome, onChange: updO(o.id, "priceHome") })),
                React.createElement(Field, { label: "Details, in French (optional)" },
                    React.createElement("input", { id: "of-note-" + o.id, className: "inp", value: o.note, onChange: updO(o.id, "note") })),
                React.createElement(Field, { label: "Details, in English (optional)" },
                    React.createElement("input", { id: "of-note-en-" + o.id, className: "inp", value: o.noteEn, onChange: updO(o.id, "noteEn") })),
                React.createElement("button", { className: "btn ghost sm danger", onClick: () => setForm(Object.assign(Object.assign({}, form), { offers: form.offers.filter((x) => x.id !== o.id) })) },
                    React.createElement(Icon, { name: "trash", size: 15 }),
                    "Remove")))),
            React.createElement("button", { className: "btn ghost sm", style: { marginBottom: 16 }, onClick: () => setForm(Object.assign(Object.assign({}, form), { offers: [...form.offers, { id: uid(), title: "", titleEn: "", price: "", priceHome: "", per: "pack", note: "", noteEn: "" }] })) },
                React.createElement(Icon, { name: "plus", size: 16 }),
                "Add a class type"),
            React.createElement("p", { className: "sub-h" }, "Groups with open spots"),
            form.groups.length === 0 ? React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "Groups show up here once they have a class time or a student. To start a new group, go to Classes, then Add class, and pick \"+ New group\".") : (React.createElement("ul", { className: "rows", style: { marginBottom: 16 } }, form.groups.map((g) => {
                const count = roster.filter((r) => r.group === g.group).length;
                return (React.createElement("li", { key: g.group, className: "place-row" },
                    React.createElement("label", { className: "check", style: { margin: 0 } },
                        React.createElement("input", { type: "checkbox", checked: g.show, onChange: (e) => updG(g.group, "show", e.target.checked) }),
                        g.group,
                        React.createElement("span", { className: "muted small" },
                            count,
                            " now")),
                    React.createElement("span", { className: "pct" },
                        React.createElement("input", { className: "inp", type: "number", inputMode: "numeric", min: "1", "aria-label": `Places in ${g.group}`, value: g.capacity, disabled: !g.show, onChange: (e) => updG(g.group, "capacity", e.target.value) }),
                        "places")));
            }))),
            err && React.createElement("p", { className: "err", role: "alert" }, err),
            React.createElement("button", { className: "btn", onClick: save }, "Save join page")));
    }
    function JoinPage({ join, pay, schedule, counts = {}, onBack, onLang, backLabel }) {
        const { t } = useT();
        const [book, setBook] = useState(false);
        if (book) {
            return (React.createElement("div", { className: "welcome" },
                React.createElement("div", { className: "welcome-lang between" },
                    React.createElement("button", { className: "link", onClick: () => setBook(false) }, t("back"))),
                React.createElement(TrialSignup, { join: join, pay: pay, schedule: schedule, counts: counts })));
        }
        return (React.createElement("div", { className: "welcome" },
            React.createElement("div", { className: "welcome-lang between" },
                React.createElement("button", { className: "link", onClick: onBack }, backLabel || t("haveCode")),
                React.createElement("button", { className: "link", onClick: onLang, "aria-label": t("otherLangName") }, t("otherLang"))),
            React.createElement("div", { className: "panel rings welcome-page" },
                React.createElement("h1", { className: "welcome-title" }, "Bright Minds"),
                React.createElement("p", { className: "welcome-sub" }, join.intro || t("joinTagline"))),
            join.about && React.createElement(React.Fragment, null,
                React.createElement("h2", { className: "h" }, t("discTeacherH")),
                React.createElement("p", { className: "disc-p" }, join.about)),
            (join.offers.length > 0 || join.groups.length > 0) && React.createElement("h2", { className: "h" }, t("classesPrices")),
            React.createElement(JoinOffers, { join: join, schedule: schedule, counts: counts }),
            React.createElement(TrialReviews, { reviews: join.reviews }),
            React.createElement("div", { className: "join-cta" },
                React.createElement("button", { className: "btn", onClick: () => { setBook(true); window.scrollTo(0, 0); } }, t("bookTrial")),
                React.createElement("p", { className: "hint", style: { margin: "8px 0 0" } }, t("trialHint")))));
    }
    function BusinessTeacher({ notify, bizH, db, userId, flash, pay, downloads, roster, schedule, changes, join, saveJoin, groups, onBack }) {
        const [mode, setMode] = useState("schools");
        const modes = [["schools", "Schools"], ["income", "Income"], ["join", "Join page"], ["settings", "Settings"]];
        const placesNeedDb = mode !== "join" && !bizH.on;
        return (React.createElement("section", null,
            onBack && React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                "Back"),
            React.createElement("h2", { className: "h" }, "Business"),
            React.createElement("div", { className: "seg seg-lessons" }, modes.map(([id, label]) => React.createElement("button", { key: id, "aria-pressed": mode === id, onClick: () => setMode(id) }, label))),
            placesNeedDb ? React.createElement("p", { className: "note" }, "Sign in as the teacher to use this.")
                : !bizH.ready && mode !== "join" ? React.createElement("p", { className: "empty", role: "status" }, "Loading...")
                    : mode === "schools" ? React.createElement(SchoolsSection, { biz: bizH.biz, saveBiz: bizH.save, db: db, userId: userId, flash: flash, pay: pay, downloads: downloads })
                        : mode === "income" ? React.createElement(IncomeSection, { db: db, userId: userId, roster: roster, schedule: schedule, changes: changes, places: bizH.biz.places })
                            : mode === "join" ? React.createElement(React.Fragment, null,
                                React.createElement(TrialTestStats, null),
                                React.createElement(JoinSettings, { join: join, saveJoin: saveJoin, groups: groups, roster: roster, pay: pay, flash: flash }))
                                : React.createElement(BizSettings, { biz: bizH.biz, saveBiz: bizH.save, schedule: schedule, pay: pay, flash: flash, notify: notify })));
    }
    /* The teacher's header: Business opens as its own section; Student view and Sign out sit in a small menu. */
    /* Light and dark (asked on 28 Dec 2026): the phone's own setting until someone taps the button, then their choice, kept on that
       phone in bm:theme. index.html sets it before the page is drawn, so it doesn't flash. */
    const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const isDark = () => { const x = document.documentElement.dataset.theme; return x ? x === "dark" : !!(darkQuery && darkQuery.matches); };
    function setTheme(name) {
        document.documentElement.dataset.theme = name;
        ls.set("bm:theme", name);
        document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = name === "dark" ? "#0E1527" : "#F6F8FC"; });
    }
    function ThemeButton({ lang }) {
        const [dark, setDark] = useState(isDark);
        useEffect(() => {
            if (!darkQuery || !darkQuery.addEventListener)
                return undefined;
            const on = () => setDark(isDark());
            darkQuery.addEventListener("change", on);
            return () => darkQuery.removeEventListener("change", on);
        }, []);
        return React.createElement("button", { className: "theme-btn", "aria-label": STR[lang][dark ? "lightMode" : "darkMode"], onClick: () => { setTheme(dark ? "light" : "dark"); setDark(!dark); } },
            React.createElement(Icon, { name: dark ? "sun" : "moon", size: 20 }));
    }
    function TeacherHeaderActions({ bizOpen, onBusiness, onStudentView, onSignOut }) {
        const [open, setOpen] = useState(false);
        const ref = useRef(null);
        useEffect(() => {
            if (!open)
                return undefined;
            const close = (e) => { if (ref.current && !ref.current.contains(e.target))
                setOpen(false); };
            const esc = (e) => { if (e.key === "Escape")
                setOpen(false); };
            document.addEventListener("pointerdown", close);
            document.addEventListener("keydown", esc);
            return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
        }, [open]);
        return (React.createElement("div", { className: "head-actions", ref: ref },
            React.createElement(ThemeButton, { lang: "en" }),
            React.createElement("button", { className: "btn ghost sm biz-btn", "aria-pressed": bizOpen, onClick: () => { setOpen(false); onBusiness(); } },
                React.createElement(Icon, { name: "briefcase", size: 16 }),
                "Business"),
            React.createElement("button", { className: "icon-btn sm-icon", "aria-label": "More", "aria-expanded": open, "aria-haspopup": "true", onClick: () => setOpen(!open) },
                React.createElement(Icon, { name: "more", size: 20 })),
            open && (React.createElement("div", { className: "head-menu", role: "menu" },
                React.createElement("button", { role: "menuitem", onClick: () => { setOpen(false); onStudentView(); } },
                    React.createElement(Icon, { name: "users", size: 16 }),
                    "Student view"),
                React.createElement("button", { role: "menuitem", onClick: () => { setOpen(false); onSignOut(); } },
                    React.createElement(Icon, { name: "left", size: 16 }),
                    "Sign out")))));
    }
    /* ---------- live data from the database ---------- */
    /* ---------- free trial: what visitors without a code see. Sample content only, kept on the phone: nothing is saved to the database. ---------- */
    function trialLesson(lang) {
        const s = STR[lang];
        const today = todayISO();
        return { id: "trial-lesson", sample: true, date: today, due: addDays(today, 3), group: EVERYONE, title: s.trialLessonTitle, notes: s.trialLessonNotes, homework: s.trialLessonHw };
    }
    /* Recording works, but stays on the phone. A sample reply shows what the teacher sends back. */
    function TrialReply() {
        const { t } = useT();
        return (React.createElement("div", { className: "voice-reply trial-reply" },
            React.createElement("p", { className: "muted small" }, t("trialReplyLabel")),
            React.createElement("p", { className: "voice-stars", "aria-label": t("starsN", 3) }, [0, 1, 2].map((k) => React.createElement(Icon, { key: k, name: "star", size: 20 }))),
            React.createElement("p", { className: "voice-note" },
                "\u201C",
                t("trialReplyNote"),
                "\u201D")));
    }
    function TrialRecorder({ onClose }) {
        const { t } = useT();
        const rec = useRecorder(60);
        return (React.createElement("div", { className: "recorder" },
            React.createElement("p", { className: "hint" }, t("trialVoiceHint")),
            rec.state === "recording" ? (React.createElement("button", { className: "btn rec", onClick: rec.stop },
                React.createElement(Icon, { name: "stop", size: 16 }),
                t("stopRec"),
                " \u00B7 ",
                mmss(rec.secs))) : rec.state === "done" ? (React.createElement(React.Fragment, null,
                React.createElement("audio", { controls: true, src: rec.url, className: "voice-audio" }),
                React.createElement("div", { className: "pay-actions" },
                    React.createElement("button", { className: "btn ghost sm", onClick: rec.reset }, t("recordAgain")),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => { rec.reset(); onClose(); } }, t("cancel"))))) : (React.createElement("div", { className: "pay-actions" },
                React.createElement("button", { className: "btn", onClick: rec.start },
                    React.createElement(Icon, { name: "mic", size: 16 }),
                    t("startRec")),
                React.createElement("button", { className: "btn ghost sm", onClick: () => { rec.reset(); onClose(); } }, t("cancel")))),
            rec.error && React.createElement("p", { className: "say-result error", role: "alert" }, rec.error)));
    }
    function TrialBanner({ onAsk, onJoin }) {
        const { t } = useT();
        return (React.createElement("div", { className: "trial-banner", role: "region", "aria-label": t("trialBadge") },
            React.createElement("p", null,
                React.createElement("strong", null,
                    t("trialBadge"),
                    "."),
                " ",
                t("trialBanner")),
            React.createElement("div", { className: "trial-actions" },
                React.createElement("button", { className: "btn sm", onClick: onJoin }, t("bookTrial")),
                React.createElement("button", { className: "btn ghost sm", onClick: onAsk },
                    React.createElement(Icon, { name: "chat", size: 16 }),
                    t("trialWrite")))));
    }
    /* ---------- the free trial's showcase for new families: Découvrir (what a new client wants to know) and S'inscrire
       (a level test and a sign-up that becomes a WhatsApp message). Nothing here writes to the database. ---------- */
    const KIDS_TEST = [
        { say: "cat", opts: ["🐶", "🐱", "🐔", "🐟"], ans: 1, pics: true },
        { say: "red", opts: ["🔵", "🟢", "🔴", "🟡"], ans: 2, pics: true },
        { say: "three", opts: ["1", "2", "3", "4"], ans: 2, pics: true },
        { q: "What's your name?", opts: ["It's blue.", "My name is Awa.", "I'm six."], ans: 1 },
        { q: "How old are you?", opts: ["I'm seven.", "Good morning!", "I like rice."], ans: 0 },
        { q: "She ___ a big sister.", opts: ["have", "has", "is"], ans: 1 },
    ];
    const ADULT_TEST = [
        { q: "She ___ to the market every day.", opts: ["go", "going", "goes"], ans: 2 },
        { q: "Yesterday I ___ to Abidjan.", opts: ["went", "go", "gone"], ans: 0 },
        { q: "How ___ money do you need?", opts: ["many", "much", "few"], ans: 1 },
        { q: "This exercise is ___ than the last one.", opts: ["more easy", "easiest", "easier"], ans: 2 },
        { q: "I have lived here ___ 2019.", opts: ["for", "since", "from"], ans: 1 },
        { q: "If I ___ more time, I would travel more.", opts: ["have", "will have", "had"], ans: 2 },
        { q: "I'm looking forward to ___ you.", opts: ["seeing", "see", "saw"], ans: 0 },
        { q: "She asked me where ___.", opts: ["did I live", "I lived", "do I live"], ans: 1 },
        { q: "The meeting was ___ until Monday.", opts: ["put on", "put out", "put off"], ans: 2 },
        { q: "By the time we arrived, the bus ___.", opts: ["had left", "has left", "leaves"], ans: 0 },
    ];
    /* The teacher sees how many level tests are taken: one anonymous record per finished test (child or adult, and the level),
       at most once a day per phone. The rules accept only those three fields. */
    function countTest(r) {
        try {
            if (!FB || !FB.db || ls.get("bm:testCounted", "") === todayISO())
                return;
            FB.db.collection("tests").doc().set({ who: r.who, level: r.level, at: new Date().toISOString() })
                .then(() => ls.set("bm:testCounted", todayISO()), () => { });
        }
        catch (e) { /* counting is optional */ }
    }
    const savedLevel = () => { const r = ls.get("bm:trialLevel", null); return r && ["starter", "elem", "inter"].includes(r.level) ? r : null; };
    function useTestCounts(on) {
        const [list, setList] = useState(null);
        useEffect(() => {
            if (!on || !FB || !FB.db)
                return undefined;
            let un = () => { };
            try {
                un = FB.db.collection("tests").onSnapshot((qs) => setList(qs.docs.map((d) => d.data())), () => setList([]));
            }
            catch (e) {
                setList([]);
            }
            return () => un();
        }, [on]);
        return list;
    }
    function TrialTestStats() {
        const list = useTestCounts(true);
        if (list === null)
            return React.createElement("p", { className: "empty", role: "status" }, "Loading the level tests...");
        const now = new Date();
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
        const month = monthKey(now);
        const when = (x) => new Date(x.at || 0);
        const week = list.filter((x) => when(x) >= monday).length;
        const inMonth = list.filter((x) => String(x.at || "").slice(0, 7) === month).length;
        const n = (k, v) => list.filter((x) => x[k] === v).length;
        return (React.createElement("div", { className: "test-stats" },
            React.createElement("p", { className: "sub-h", style: { marginTop: 0 } }, "Level tests in the free trial"),
            React.createElement("div", { className: "stat-tiles" },
                React.createElement("div", null,
                    React.createElement("strong", null, week),
                    React.createElement("span", null, "This week")),
                React.createElement("div", null,
                    React.createElement("strong", null, inMonth),
                    React.createElement("span", null, monthLabel(month))),
                React.createElement("div", null,
                    React.createElement("strong", null, list.length),
                    React.createElement("span", null, "In all"))),
            list.length > 0 && (React.createElement("p", { className: "test-split" },
                "Children ",
                n("who", "child"),
                " \u00B7 Adults ",
                n("who", "adult"),
                React.createElement("br", null),
                "Beginner ",
                n("level", "starter"),
                " \u00B7 Elementary ",
                n("level", "elem"),
                " \u00B7 Intermediate ",
                n("level", "inter"))),
            React.createElement("p", { className: "hint" }, "Counted without names, at most once a day per phone. People who sign up show on Today, under Sign-ups and messages.")));
    }
    /* Classes and prices, and groups with open spots: shared by the free trial and the #join page. */
    /* onPick: the trial's Discover page shows the prices as cards that open the sign-up */
    function JoinOffers({ join, schedule, counts = {}, onPick = null }) {
        const { t, lang } = useT();
        const per = { pack: t("perPack"), month: t("perMonth"), class: t("perClass"), hour: t("perHour") };
        const offers = join.offers.map((o) => (Object.assign(Object.assign({}, o), { name: (lang === "en" && o.titleEn) || o.title, info: (lang === "en" && o.noteEn) || o.note, two: o.priceHome > 0 ? `${num(o.price)} / ${num(o.priceHome)}` : "" })));
        const groups = join.groups.map((g) => {
            const slots = schedule.filter((s) => s.group === g.group).sort((a, b) => a.day - b.day);
            const left = Math.max(0, (Number(g.capacity) || 0) - (Number(counts[g.group]) || 0));
            return Object.assign(Object.assign({}, g), { slots, left });
        });
        return (React.createElement(React.Fragment, null,
            onPick && join.offers.length > 0 && (React.createElement("ul", { className: "price-cards" }, offers.map((o, k) => (React.createElement("li", { key: o.id },
                React.createElement("button", { className: "price-card " + tint(k), onClick: onPick },
                    React.createElement("span", { className: "price-t" }, o.name),
                    React.createElement("span", { className: "price-n" + (o.two ? " two" : "") }, o.two || fcfa(o.price)),
                    o.two && React.createElement("span", { className: "price-where" }, t("schoolHome")),
                    React.createElement("span", { className: "price-per" },
                        o.two ? "FCFA " : "",
                        per[o.per] || ""),
                    o.info && React.createElement("span", { className: "price-note" }, o.info))))))),
            !onPick && join.offers.length > 0 && (React.createElement("ul", { className: "rows", style: { marginBottom: 20 } }, offers.map((o) => (React.createElement("li", { key: o.id, className: "offer" },
                React.createElement("div", { className: "row-main" },
                    React.createElement("span", { className: "row-title" }, o.name),
                    o.info && React.createElement("span", { className: "row-sub" }, o.info)),
                React.createElement("span", { className: "offer-price" },
                    React.createElement("strong", null, o.two ? `${o.two} FCFA` : fcfa(o.price)),
                    o.two && React.createElement("span", { className: "small" }, t("schoolHome")),
                    React.createElement("span", { className: "muted small" }, per[o.per] || ""))))))),
            groups.length > 0 && (React.createElement(React.Fragment, null,
                React.createElement("h3", { className: "today-h" }, t("openGroups")),
                React.createElement("ul", { className: "rows", style: { marginBottom: 20 } }, groups.map((g) => (React.createElement("li", { key: g.group, className: "offer" },
                    React.createElement("div", { className: "row-main" },
                        React.createElement("span", { className: "row-title" }, g.group),
                        React.createElement("span", { className: "row-sub" }, g.slots.map((s) => `${cap(DAYS[lang][s.day])} ${s.start}`).join(", "))),
                    React.createElement("span", { className: "pill " + (g.left > 0 ? "paid" : "unpaid") }, g.left > 0 ? t("spotsLeft", g.left) : t("full"))))))))));
    }
    function TrialReviews({ reviews }) {
        const { t } = useT();
        if (!reviews.length)
            return null;
        return (React.createElement(React.Fragment, null,
            React.createElement("h2", { className: "h" }, t("discReviewsH")),
            React.createElement("ul", { className: "reviews" }, reviews.map((r) => (React.createElement("li", { key: r.id || r.text },
                React.createElement("p", { className: "review-text" },
                    "\u201C",
                    r.text,
                    "\u201D"),
                r.who && React.createElement("p", { className: "muted small" }, r.who)))))));
    }
    function TrialDiscover({ join, pay, schedule, counts, onTab, onSignup, onTest, onAsk }) {
        const { t, lang } = useT();
        const [more, setMore] = useState("");
        /* the panel opens under the buttons, often below the screen: bring it into view */
        useEffect(() => { const el = more && document.querySelector(".disc-tabs"); if (el)
            el.scrollIntoView({ behavior: "smooth", block: "start" }); }, [more]);
        const highlights = join.highlights.length ? join.highlights : [t("hl1"), t("hl2"), t("hl3"), t("hl4")];
        const methods = pay.methods.map((m) => m.label || m.kind).filter(Boolean);
        const or = lang === "fr" ? " ou " : " or ";
        const methodText = methods.length > 1 ? methods.slice(0, -1).join(", ") + or + methods[methods.length - 1] : methods.join("");
        const faqs = [
            [t("faq1q"), t("faq1a")], [t("faq2q"), t("faq2a")], [t("faq3q"), t("faq3a")],
            [t("faq4q"), join.place || t("faq4a")], [t("faq5q"), t("faq5a")], [t("faq6q"), t("faq6a", methodText)],
            [t("faq7q"), t("faq7a")], [t("faq8q"), t("faq8a")],
        ];
        const feats = [["words", "book", "appWords"], ["words", "spark", "appGames"], ["homework", "mic", "appHw"]];
        return (React.createElement("section", { className: "disc" },
            React.createElement("p", { className: "disc-kicker" }, t("discKicker")),
            React.createElement("h1", { className: "disc-title" }, join.intro || t("trialTagline")),
            React.createElement("p", { className: "disc-who" }, join.highlights.length ? join.highlights.slice(0, 2).join(" · ") : `${t("hl1")} · ${t("hl2")}`),
            join.offers.length > 0 || join.groups.length > 0 ? React.createElement(JoinOffers, { join: join, schedule: schedule, counts: counts, onPick: onSignup }) : (React.createElement("ul", { className: "aud-cards" }, [["audLittle", "audLittleTxt"], ["audKids", "audKidsTxt"], ["audAdults", "audAdultsTxt"]].map(([h, x]) => (React.createElement("li", { key: h },
                React.createElement("p", { className: "aud-h" }, t(h)),
                React.createElement("p", { className: "row-sub" }, t(x)),
                React.createElement("p", { className: "aud-price" }, t("priceAsk"))))))),
            React.createElement("div", { className: "disc-cta" },
                React.createElement("button", { className: "btn disc-book", onClick: onSignup }, t("bookTrial")),
                React.createElement("button", { className: "btn ghost sm", onClick: onAsk },
                    React.createElement(Icon, { name: "chat", size: 16 }),
                    t("discWa")),
                React.createElement("button", { className: "btn ghost sm", onClick: onTest }, t("discTest"))),
            React.createElement(TrialReviews, { reviews: join.reviews.slice(0, 2) }),
            React.createElement("h2", { className: "disc-more-h" }, t("discMoreH")),
            React.createElement("div", { className: "disc-tabs" }, ["discTeacherH", "discHowH", "discProgH", "discAppH", "discFaqH"].map((key) => (React.createElement("button", { key: key, type: "button", "aria-expanded": more === key, onClick: () => setMore(more === key ? "" : key) }, t(key))))),
            more === "discTeacherH" && (React.createElement("div", { className: "disc-panel" },
                React.createElement("img", { className: "teacher-pic", src: "teacher.webp", width: "132", height: "132", alt: t("discTeacherH") }),
                React.createElement("p", { className: "disc-p" }, join.about || t("discTeacher")))),
            more === "discHowH" && (React.createElement("div", { className: "disc-panel" },
                React.createElement("ol", { className: "disc-steps" }, [1, 2, 3, 4].map((k) => React.createElement("li", { key: k },
                    React.createElement("span", { className: "step-n" }, k),
                    React.createElement("span", null, t("discHow" + k))))))),
            more === "discProgH" && (React.createElement("div", { className: "disc-panel" },
                React.createElement("ul", { className: "learn" }, [["🧸", "audLittle", "audLittleTxt"], ["🎨", "audKids", "audKidsTxt"], ["💼", "audAdults", "audAdultsTxt"]].map(([pic, h, x]) => (React.createElement("li", { key: h },
                    React.createElement("span", { className: "learn-pic", "aria-hidden": "true" }, pic),
                    React.createElement("span", null,
                        React.createElement("strong", null, t(h)),
                        React.createElement("span", { className: "row-sub" }, t(x))))))))),
            more === "discAppH" && (React.createElement("div", { className: "disc-panel" },
                React.createElement("ul", { className: "app-feats" }, feats.map(([tab, icon, key]) => (React.createElement("li", { key: key },
                    React.createElement("span", { className: "app-feat-ic" },
                        React.createElement(Icon, { name: icon, size: 20 })),
                    React.createElement("span", { className: "app-feat-t" }, t(key)),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => onTab(tab) }, t("discTry")))))))),
            more === "discFaqH" && (React.createElement("div", { className: "disc-panel" },
                React.createElement("dl", { className: "faq-list" }, faqs.map(([q, ans]) => React.createElement("div", { key: q },
                    React.createElement("dt", null, q),
                    React.createElement("dd", null, ans))))))));
    }
    /* A short placement test: pictures and sound for children, sentences for adults. The result stays on the phone. */
    function LevelTest({ onUse, onCancel, onFinish }) {
        const { t } = useT();
        const [who, setWho] = useState(null);
        const [i, setI] = useState(0);
        const [score, setScore] = useState(0);
        const [picked, setPicked] = useState(null);
        const [done, setDone] = useState(null);
        const list = who === "child" ? KIDS_TEST : ADULT_TEST;
        const q = who && !done ? list[i] : null;
        useEffect(() => { if (q && q.say)
            speak(q.say); }, [who, i]);
        const reset = () => { setWho(null); setI(0); setScore(0); setPicked(null); setDone(null); };
        const choose = (k) => {
            if (picked !== null)
                return;
            setPicked(k);
            const total = score + (k === q.ans ? 1 : 0);
            setTimeout(() => {
                setPicked(null);
                if (i + 1 < list.length) {
                    setScore(total);
                    setI(i + 1);
                    return;
                }
                const cut = who === "child" ? [3, 5] : [4, 8];
                const r = { who, level: total >= cut[1] ? "inter" : total >= cut[0] ? "elem" : "starter", score: total, total: list.length };
                setScore(total);
                setDone(r);
                ls.set("bm:trialLevel", r);
                if (onFinish)
                    onFinish(r);
            }, 650);
        };
        if (!who) {
            return (React.createElement("div", { className: "panel lt" },
                React.createElement("p", { className: "lt-h" }, t("testFor")),
                React.createElement("div", { className: "lt-who" },
                    React.createElement("button", { className: "btn", onClick: () => setWho("child") }, t("suChild")),
                    React.createElement("button", { className: "btn", onClick: () => setWho("adult") }, t("suMe"))),
                React.createElement("p", { className: "hint lt-anon" }, t("testAnon")),
                React.createElement("button", { className: "link small", onClick: onCancel }, t("cancel"))));
        }
        if (done) {
            return (React.createElement("div", { className: "panel rings lt lt-done" },
                React.createElement("p", { className: "muted small" }, t("testResultH")),
                React.createElement("p", { className: "lt-level" }, t("lvl_" + done.level)),
                React.createElement("p", { className: "muted" }, t("testScore", done.score, done.total)),
                React.createElement("p", { className: "lt-txt" }, t("lvlTxt_" + done.level)),
                React.createElement("div", { className: "disc-cta" },
                    React.createElement("button", { className: "btn", onClick: () => onUse(done) }, t("testUse")),
                    React.createElement("button", { className: "btn ghost", onClick: reset }, t("testAgain")))));
        }
        return (React.createElement("div", { className: "panel lt" },
            React.createElement("p", { className: "muted small" }, t("testQ", i + 1, list.length)),
            React.createElement("div", { className: "bar lt-bar", "aria-hidden": "true" },
                React.createElement("i", { style: { width: `${(i / list.length) * 100}%` } })),
            React.createElement("p", { className: "lt-prompt" }, q.pics ? t("testTap") : t("testChoose")),
            q.q && React.createElement("p", { className: "lt-q", lang: "en" }, q.q),
            q.pics && React.createElement("p", { className: "lt-word", lang: "en" }, q.say),
            React.createElement("button", { className: "btn ghost sm", onClick: () => speak(q.say || q.q.replace("___", "blank")) },
                React.createElement(Icon, { name: "volume", size: 16 }),
                t("testListen")),
            React.createElement("div", { className: "lt-opts" + (q.pics ? " pics" : "") }, q.opts.map((o, k) => (React.createElement("button", { key: k, type: "button", lang: "en", className: "lt-opt" + (picked !== null && k === q.ans ? " is-right" : "") + (picked === k && k !== q.ans ? " is-wrong" : ""), onClick: () => choose(k) }, o))))));
    }
    /* When the teacher is free (their words, 28 Dec 2026): Monday to Friday from 3:30 pm, or earlier only at the student's home;
       Saturday and Sunday only in the morning, before 1 pm. m, a, e are morning, afternoon and evening, Monday to Friday. */
    const slotsFor = (where) => (where === "home" ? ["m", "a", "e"] : ["a", "e"]);
    const slotName = (k, where, T) => (k === "m" ? T.tMorning : k === "e" ? T.tEvening : where === "home" ? T.tAfternoon : T.tFrom);
    function whenText(x, lang) {
        const T = STR[lang], low = (v) => (lang === "fr" ? v.toLowerCase() : v);
        const names = (list) => list.map((k) => low(cap(DAYS[lang][k]))).join(", ");
        const days = arr(x.days).slice().sort((a, b) => a - b), week = days.filter((k) => k < 5), end = days.filter((k) => k > 4);
        const times = slotsFor(x.where).filter((k) => arr(x.time).includes(k)).map((k) => slotName(k, x.where, T).replace(/^./, (c) => c.toLowerCase())).join(", ");
        const colon = lang === "fr" ? " : " : ": ";
        return [week.length ? names(week) + (times ? colon + times : "") : end.length ? "" : times, end.length ? names(end) + colon + T.tBefore1 : ""].filter(Boolean).join(" · ");
    }
    /* A question from the trial page is saved with the sign-ups; its id says it is only a message. */
    const MSG_ID = "msg-";
    const isMsg = (x) => String(x.id || "").startsWith(MSG_ID);
    const placeOf = (where, T) => (where === "home" ? T.plHome : where === "online" ? T.plOnline : T.plSchool);
    function TrialSignup({ join, pay, schedule, counts, start = null, onTestDone = null }) {
        const { t, lang } = useT();
        const contact = join.contact || pay.whatsapp;
        const [testing, setTesting] = useState(start === "test");
        const [lvl, setLvl] = useState(savedLevel);
        const [form, setForm] = useState(() => {
            const r = savedLevel();
            return { who: r && r.who === "adult" ? "adult" : "child", name: "", age: "", level: r ? r.level : "", phone: "", where: "school", days: [], time: [], msg: "" };
        });
        const [err, setErr] = useState("");
        const ask = start === "ask"; // only a message to the teacher: name, phone number and message
        const set = (k, v) => { setForm((f) => (Object.assign(Object.assign({}, f), { [k]: v }))); setErr(""); };
        const flip = (k, v) => { setErr(""); setForm((f) => (Object.assign(Object.assign({}, f), { [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }))); };
        const dayName = (k) => cap(DAYS[lang][k]);
        const T = STR[lang];
        const [state, setState] = useState("form"); // form, busy, sent, or wa when it couldn't be saved
        const onlyWeekend = form.days.length > 0 && form.days.every((k) => k > 4);
        const lines = [t("waHello")];
        if (form.name.trim()) {
            const bits = [form.name.trim()];
            if (form.age)
                bits.push(t("waYears", form.age));
            lines.push(`${t("waStudent")}${lang === "fr" ? " : " : ": "}${bits.join(", ")} (${form.who === "adult" ? t("waMe") : t("waChild")})`);
        }
        if (form.level)
            lines.push(`${t("waLevel")}${lang === "fr" ? " : " : ": "}${t("lvl_" + form.level)}${lvl && lvl.level === form.level ? " " + t("waFromTest") : ""}`);
        const when = whenText(form, lang);
        lines.push(`${T.suPhone.replace(" (WhatsApp)", "")}${lang === "fr" ? " : " : ": "}${form.phone.trim()}`, placeOf(form.where, T));
        if (when)
            lines.push(`${t("waWhen")}${lang === "fr" ? " : " : ": "}${when}`);
        if (form.msg.trim())
            lines.push(form.msg.trim());
        const text = (ask ? [t("trialWaMsg"), form.name.trim(), form.phone.trim(), form.msg.trim()] : lines).join("\n");
        /* saved for the teacher (Today, Sign-ups and messages; a message's id starts with MSG_ID). If that fails, the same details go by WhatsApp, so no one is lost. */
        const send = () => {
            /* everything but the reason is needed before it goes to the teacher (asked on 28 Dec 2026) */
            const missing = [[!form.name.trim(), ask ? "askName" : "suName"], [!ask && !form.age, "suAge"], [!form.phone.trim(), "suPhone"], [!ask && !form.days.length, "suDays"],
                [!ask && !onlyWeekend && !slotsFor(form.where).some((k) => form.time.includes(k)), "suTime"], [ask && !form.msg.trim(), "askMsg"]].filter(([no]) => no).map(([, k]) => t(k).replace(" (WhatsApp)", "").split(",")[0].toLowerCase());
            if (missing.length) {
                setErr(t("suMissing", missing.join(", ")));
                return;
            }
            const digits = form.phone.replace(/\D/g, "");
            if (digits.length < 8 || digits.length > 15) {
                setErr(t("suNeedPhone"));
                return;
            }
            setErr("");
            setState("busy");
            const time = onlyWeekend ? [] : slotsFor(form.where).filter((k) => form.time.includes(k));
            const rec = { who: form.who, name: form.name.trim().slice(0, 80), age: form.age, phone: form.phone.trim().slice(0, 30), level: form.level, tested: !!(lvl && form.level && lvl.level === form.level),
                where: form.where, days: form.days.slice().sort((x, y) => x - y), time, msg: form.msg.trim().slice(0, 600), lang, at: new Date().toISOString() };
            let done;
            try {
                const all = FB.db.collection("signups"), id = all.doc().id;
                done = within(all.doc(ask ? MSG_ID + id : id).set(rec), 15000);
            }
            catch (e) {
                done = Promise.reject(e);
            }
            done.then(() => setState("sent"), () => setState("wa")).then(() => window.scrollTo(0, 0));
        };
        if (testing) {
            return (React.createElement("section", null,
                React.createElement("h2", { className: "h" }, t("discTest")),
                React.createElement(LevelTest, { onFinish: onTestDone, onCancel: () => setTesting(false), onUse: (r) => { setLvl(r); setForm((f) => (Object.assign(Object.assign({}, f), { who: r.who, level: r.level }))); setTesting(false); window.scrollTo(0, 0); } })));
        }
        if (state === "sent" || state === "wa") {
            const again = () => { setForm((f) => (Object.assign(Object.assign({}, f), { name: "", age: "", msg: "" }))); setState("form"); };
            return (React.createElement("section", null,
                React.createElement("div", { className: "panel result su-done", role: "status" },
                    React.createElement("p", { className: "game-big", "aria-hidden": "true" }, state === "sent" ? "🎉" : "💬"),
                    React.createElement("h2", { className: "h" }, t(state === "sent" ? "suThanksH" : "suLastH")),
                    React.createElement("p", null, state === "sent" ? t(ask ? "askThanks" : "suThanks", form.phone.trim().replace(/\s+/g, "\u00a0")) : contact ? t("suLast") : t("suNoContact"))),
                state === "wa" && React.createElement("p", { className: "su-preview" }, text),
                state === "wa" && (contact
                    ? React.createElement("a", { className: "btn su-send", href: waLink(contact, text), target: "_blank", rel: "noopener noreferrer" },
                        React.createElement(Icon, { name: "chat", size: 18 }),
                        t("suSend"))
                    : React.createElement(CopyButton, { text: text, label: t("suSend"), caption: t("copy") })),
                state === "sent" && !ask && React.createElement("button", { className: "btn ghost", onClick: again }, t("suAgain"))));
        }
        const phoneField = React.createElement(Field, { label: t("suPhone") },
            React.createElement("input", { id: "su-phone", className: "inp", type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 30, value: form.phone, placeholder: "07 00 00 00 00", onChange: (e) => { set("phone", e.target.value); setErr(""); } }));
        const foot = (React.createElement(React.Fragment, null,
            err && React.createElement("p", { className: "err", role: "alert" }, err),
            React.createElement("button", { className: "btn su-send", onClick: send, disabled: state === "busy" }, t(state === "busy" ? "suGoing" : "suGo")),
            React.createElement("p", { className: "hint su-private" }, t("suPrivate"))));
        if (ask) {
            return (React.createElement("section", null,
                React.createElement("h2", { className: "h" }, t("trialWrite")),
                React.createElement("div", { className: "form su-form" },
                    React.createElement(Field, { label: t("askName") },
                        React.createElement("input", { id: "su-name", className: "inp", autoComplete: "name", maxLength: 80, value: form.name, onChange: (e) => { set("name", e.target.value); setErr(""); } })),
                    phoneField,
                    React.createElement(Field, { label: t("askMsg") },
                        React.createElement("textarea", { id: "su-msg", className: "inp", maxLength: 600, value: form.msg, onChange: (e) => { set("msg", e.target.value); setErr(""); } })),
                    foot)));
        }
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h" }, t("signupH")),
            React.createElement("p", { className: "hint", style: { marginTop: -6 } }, t("signupIntro")),
            React.createElement("div", { className: "test-card" },
                React.createElement("div", { className: "row-main" },
                    React.createElement("span", { className: "row-title" }, lvl ? t("testSaved", t("lvl_" + lvl.level)) : t("testCardH")),
                    !lvl && React.createElement("span", { className: "row-sub" }, t("testCardTxt"))),
                React.createElement("button", { className: "btn ghost sm", onClick: () => setTesting(true) }, lvl ? t("testAgain") : t("testStart"))),
            React.createElement("div", { className: "form su-form" },
                React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "su-for" }, t("suFor")),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "su-for" },
                        React.createElement("button", { type: "button", "aria-pressed": form.who === "child", onClick: () => set("who", "child") }, t("suChild")),
                        React.createElement("button", { type: "button", "aria-pressed": form.who === "adult", onClick: () => set("who", "adult") }, t("suMe")))),
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: t("suName") },
                        React.createElement("input", { id: "su-name", className: "inp", value: form.name, autoComplete: "given-name", onChange: (e) => { set("name", e.target.value); setErr(""); } })),
                    React.createElement(Field, { label: t("suAge") },
                        React.createElement("input", { id: "su-age", className: "inp", type: "number", inputMode: "numeric", min: "2", max: "99", value: form.age, onChange: (e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 2)) }))),
                phoneField,
                React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "su-level" }, t("suLevel")),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "su-level" }, ["starter", "elem", "inter", ""].map((l) => React.createElement("button", { key: l || "x", type: "button", "aria-pressed": form.level === l, onClick: () => set("level", l) }, t(l ? "lvl_" + l : "lvl_unknown"))))),
                React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "su-where" }, t("suWhere")),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "su-where" }, ["school", "home", "online"].map((k) => React.createElement("button", { key: k, type: "button", "aria-pressed": form.where === k, onClick: () => set("where", k) }, placeOf(k, T))))),
                React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "su-days" }, t("suDays")),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "su-days" }, [0, 1, 2, 3, 4, 5, 6].map((k) => React.createElement("button", { key: k, type: "button", "aria-pressed": form.days.includes(k), onClick: () => flip("days", k) }, dayName(k)))),
                    form.days.some((k) => k > 4) && React.createElement("p", { className: "hint", role: "status" }, t("tWeekend"))),
                !onlyWeekend && React.createElement("div", { className: "field" },
                    React.createElement("span", { id: "su-time" }, t("suTime")),
                    React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "su-time" }, slotsFor(form.where).map((k) => React.createElement("button", { key: k, type: "button", "aria-pressed": form.time.includes(k), onClick: () => flip("time", k) }, slotName(k, form.where, T))))),
                React.createElement(Field, { label: t("suMsg") },
                    React.createElement("textarea", { id: "su-msg", className: "inp", maxLength: 600, value: form.msg, onChange: (e) => set("msg", e.target.value) })),
                foot),
            (join.offers.length > 0 || join.groups.length > 0) && (React.createElement(React.Fragment, null,
                React.createElement("h2", { className: "h" }, t("classesPrices")),
                React.createElement(JoinOffers, { join: join, schedule: schedule, counts: counts })))));
    }
    /* ---------- the teacher's day: Today, class logs, homework checks, messages, student pages, to-do ---------- */
    const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return isoOf(d); };
    const longDate = (iso, lang = "en") => parseISO(iso).toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" });
    const studentsIn = (group, people) => people.filter((r) => forGroup(group, r.group));
    const noteText = (x) => [x.note, x.own].filter(Boolean).join(" — ");
    /* Every class on one date: weekly classes not cancelled that day, plus make-up classes moved to it. */
    function classesOn(iso, schedule, changes) {
        const wd = (parseISO(iso).getDay() + 6) % 7;
        const out = [];
        schedule.forEach((s) => {
            if (Number(s.day) === wd && !changes.some((c) => c.slot === s.id && c.date === iso))
                out.push({ s, key: s.id, date: iso, start: s.start });
        });
        changes.forEach((c) => {
            if (!c.makeup || c.makeup.date !== iso)
                return;
            const s = schedule.find((x) => x.id === c.slot);
            if (s)
                out.push({ s, key: c.id, date: iso, start: c.makeup.start, makeup: true });
        });
        return out.sort((a, b) => String(a.start).localeCompare(String(b.start)));
    }
    const recordsOf = (att, key, date) => ({
        taken: att.taken.filter((x) => x.slot === key && x.date === date),
        absent: arr(att.absent).filter((x) => x.slot === key && x.date === date),
    });
    const logSummary = (rec) => {
        if (!rec.absent.length)
            return "Taught";
        return `${rec.taken.length} came, ${rec.absent.length} absent`;
    };
    /* A student's lesson list from the Library, with titles and plan text. */
    function planEntries(items, courses) {
        return arr(items).map((p) => {
            if (p.custom)
                return { p, key: "own/" + p.id, title: p.custom.title, from: "Your own lesson", body: p.custom.notes || "" };
            const c = courses.find((x) => x.id === p.course);
            const it = c && arr(c.items).find((x) => x.id === p.item);
            if (!it)
                return { p, missing: true, title: "" };
            return { p, key: c.id + "/" + it.id, title: it.title, from: c.title, body: it.body || "" };
        });
    }
    const nextPlanEntry = (items, courses) => planEntries(items, courses).find((e) => !e.p.used && !e.missing) || null;
    /* "Materials:" and "Print before class:" lines from a lesson plan. */
    const PREP_RE = /^\s*(?:[-*]\s+)?\*\*((?:Materials|Print before class|Not printable|Before the lesson|Bring|You need)[^*]*?):?\*\*:?\s*(.+)$/i;
    const prepLines = (body) => String(body || "").split("\n").map((l) => l.match(PREP_RE)).filter(Boolean).map((m) => ({ label: m[1].trim(), text: m[2].trim() }));
    /* Messages for families, in each family's language. */
    function absentText(r, date, lessonTitle) {
        const fr = r.lang === "fr";
        const when = date === todayISO() ? (fr ? "aujourd'hui" : "today") : fr ? "le " + longDate(date, "fr") : "on " + longDate(date, "en");
        if (fr)
            return `Bonjour ! ${r.name} n'était pas au cours d'anglais ${when}.` + (lessonTitle ? ` Nous avons travaillé sur : ${lessonTitle}.` : "") + " Les notes et les devoirs sont dans l'application Bright Minds, onglet Devoirs. À bientôt !";
        return `Hello! ${r.name} missed English class ${when}.` + (lessonTitle ? ` We worked on: ${lessonTitle}.` : "") + " The notes and homework are in the Bright Minds app, under Homework. See you soon!";
    }
    function hwReminderText(r, l, end = "") {
        const fr = r.lang === "fr";
        const due = l.due ? (fr ? ` pour ${longDate(l.due, "fr")}` : ` for ${longDate(l.due, "en")}`) : "";
        const what = [l.onlyPlay ? "" : l.homework, playFor(l, r) ? playText(l, fr ? "fr" : "en") : ""].filter(Boolean).join("\n");
        const title = l.autoTitle ? "" : fr ? ` « ${l.title} »` : ` "${l.title}"`;
        const how = l.onlyPlay ? (fr ? "C'est dans l'application Bright Minds, onglet Devoirs. Merci !" : "It's in the Bright Minds app, under Homework. Thank you!")
            : fr ? "On peut aussi envoyer un message vocal dans l'application Bright Minds, onglet Devoirs. Merci !" : "You can also send a voice note in the Bright Minds app, under Homework. Thank you!";
        return (fr ? `Bonjour ! Petit rappel pour ${r.name} : les devoirs d'anglais${title}${due}.` : `Hello! A quick reminder for ${r.name}: the English homework${title}${due}.`) + `\n${what}\n${how}${end}`;
    }
    function classWhen(o, lang) {
        const fr = lang === "fr";
        const today = todayISO();
        const start = o.start || (o.at ? `${pad(o.at.getHours())}:${pad(o.at.getMinutes())}` : "");
        const day = o.date === today ? (fr ? "aujourd'hui" : "today") : o.date === addDays(today, 1) ? (fr ? "demain" : "tomorrow") : fr ? longDate(o.date, "fr") : "on " + longDate(o.date, "en");
        return `${day} ${fr ? "à" : "at"} ${start}`;
    }
    /* ---------- logging a class: who came, notes, and a message for absent students' families ---------- */
    function ClassLog({ occ, people, att, lessons = [], flash, onClose }) {
        const who = studentsIn(occ.s.group, people);
        const rec = recordsOf(att, occ.key, occ.date);
        const logged = rec.taken.length + rec.absent.length > 0;
        const [here, setHere] = useState(() => new Set(logged ? rec.taken.map((x) => x.studentId) : who.map((r) => r.id)));
        const [note, setNote] = useState(() => (rec.taken.find((x) => x.note) || {}).note || "");
        const [own, setOwn] = useState(() => { const o = {}; rec.taken.forEach((x) => { if (x.own)
            o[x.studentId] = x.own; }); return o; });
        const [missed, setMissed] = useState(null);
        const fail = () => flash("That didn't save. Check your connection and try again.");
        const toggle = (id) => setHere((cur) => { const n = new Set(cur); if (n.has(id))
            n.delete(id);
        else
            n.add(id); return n; });
        const others = (list) => list.filter((x) => !(x.slot === occ.key && x.date === occ.date));
        const place = placeName(occ.s);
        const save = () => {
            const came = who.filter((r) => here.has(r.id));
            const away = who.filter((r) => !here.has(r.id));
            const t = came.map((r) => {
                const x = { id: uid(), studentId: r.id, date: occ.date, slot: occ.key, place };
                if (note.trim())
                    x.note = note.trim();
                if ((own[r.id] || "").trim())
                    x.own = own[r.id].trim();
                return x;
            });
            const ab = away.map((r) => ({ id: uid(), studentId: r.id, date: occ.date, slot: occ.key, place }));
            att.save([...others(att.taken), ...t], [...others(arr(att.absent)), ...ab]).then(() => {
                flash(came.length ? `Saved: ${came.length} came${away.length ? `, ${away.length} absent` : ""}.` : "Saved: nobody came.");
                if (away.length)
                    setMissed(away);
                else
                    onClose();
            }, fail);
        };
        const unmark = () => att.save(others(att.taken), others(arr(att.absent))).then(() => { flash("Class unmarked."); onClose(); }, fail);
        if (missed) {
            return (React.createElement("div", { className: "form log-form" },
                React.createElement("p", { className: "form-title" }, "Let the families know"),
                React.createElement("p", { className: "hint" }, "A short message in their language, with what the class worked on."),
                React.createElement("ul", { className: "msg-rows" }, missed.map((r) => {
                    const l = lessons.find((x) => x.date === occ.date && givenTo(x, r));
                    const text = absentText(r, occ.date, l ? l.title : "");
                    return (React.createElement("li", { key: r.id },
                        React.createElement("div", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, r.name),
                            React.createElement("span", { className: "row-sub" }, text)),
                        r.phone ? React.createElement(WaButton, { phone: r.phone, text: text }, "Send") : React.createElement(CopyButton, { text: text, label: `Copy the message for ${r.name}`, caption: "Copy" })));
                })),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: onClose }, "Done"))));
        }
        const present = who.filter((r) => here.has(r.id));
        return (React.createElement("div", { className: "form log-form" },
            React.createElement("p", { className: "form-title" },
                occ.s.group,
                ", ",
                fmtDate(occ.date),
                " at ",
                occ.start),
            React.createElement("div", { className: "field" },
                React.createElement("span", { id: "came-" + occ.key }, "Who came?"),
                React.createElement("div", { className: "chip-pick came-pick", role: "group", "aria-labelledby": "came-" + occ.key }, who.map((r) => (React.createElement("button", { key: r.id, type: "button", "aria-pressed": here.has(r.id), onClick: () => toggle(r.id) },
                    React.createElement(Icon, { name: here.has(r.id) ? "check" : "x", size: 15 }),
                    React.createElement("span", null, r.name))))),
                React.createElement("span", { className: "hint" }, who.length > 1 ? "Tap anyone who was absent. An absent student doesn't use up a class." : "Tap the name if they were absent. An absent class isn't counted.")),
            React.createElement(Field, { label: who.length > 1 ? "Class notes (only you see these)" : "Notes (only you see these)" },
                React.createElement("textarea", { id: "log-note-" + occ.key, className: "inp", value: note, placeholder: "What you did, what to review next time...", onChange: (e) => setNote(e.target.value) })),
            who.length > 1 && present.map((r) => (React.createElement(Field, { key: r.id, label: `Just for ${r.name} (optional)` },
                React.createElement("input", { id: "log-own-" + r.id, className: "inp", value: own[r.id] || "", placeholder: "Mixes up 12 and 20", onChange: (e) => setOwn(Object.assign(Object.assign({}, own), { [r.id]: e.target.value })) })))),
            React.createElement("div", { className: "form-actions" },
                React.createElement("button", { className: "btn", onClick: save }, logged ? "Save changes" : "Save"),
                React.createElement("button", { className: "btn ghost", onClick: onClose }, "Cancel"),
                logged && React.createElement(ConfirmButton, { label: "Unmark this class", onConfirm: unmark }))));
    }
    /* ---------- homework: who did it ---------- */
    function useHomeworkChecks(db, userId) {
        const path = db && userId ? "data/users/" + userId + "/homework" : "";
        const [checks, setChecks] = useState({});
        const [ready, setReady] = useState(false);
        const cur = useRef({});
        useEffect(() => {
            if (!path)
                return undefined;
            let un = () => { };
            try {
                un = db.doc(path).onSnapshot((s) => {
                    const d = s.exists ? s.data() : null;
                    const c = d && d.checks && typeof d.checks === "object" ? d.checks : {};
                    cur.current = c;
                    setChecks(c);
                    setReady(true);
                }, () => { });
            }
            catch (e) { /* unavailable */ }
            return () => un();
        }, [path]);
        /* value: "done", "missing", or null to clear */
        const set = (lessonId, studentId, value) => {
            const forLesson = Object.assign({}, (cur.current[lessonId] || {}));
            if (value)
                forLesson[studentId] = value;
            else
                delete forLesson[studentId];
            const next = Object.assign(Object.assign({}, cur.current), { [lessonId]: forLesson });
            if (!Object.keys(forLesson).length)
                delete next[lessonId];
            cur.current = next;
            setChecks(next);
            return queuedSet(db.doc(path), { checks: next });
        };
        /* runs by itself: it only adds its own entries, as another phone may have newer marks than this one, and never writes
           the same entry twice, so it can't go round in circles if the answer comes back without it */
        const kept = useRef(new Set());
        const keep = (list) => {
            const todo = list.filter(([lessonId, key]) => !kept.current.has(lessonId + "/" + key));
            if (!todo.length)
                return Promise.resolve();
            const next = Object.assign({}, cur.current), mine = {};
            todo.forEach(([lessonId, key]) => {
                kept.current.add(lessonId + "/" + key);
                next[lessonId] = Object.assign(Object.assign({}, next[lessonId]), { [key]: "all" });
                mine[lessonId] = Object.assign(Object.assign({}, mine[lessonId]), { [key]: "all" });
            });
            cur.current = next;
            setChecks(next);
            return db.doc(path).set({ checks: mine }, { merge: true });
        };
        return { on: !!path, ready, checks, set, keep, wasKept: (lessonId, key) => kept.current.has(lessonId + "/" + key) };
    }
    const HW_STATE = { done: "Done", missing: "Not done", voice: "Sent a voice note", written: "Wrote an answer", played: "Played all the games", "": "Not checked yet" };
    /* checks[lesson]["g:<student>"] is how many homework games they won (hwGames in App) */
    const gamesWon = (l, r, checks) => Number((checks[l.id] || {})["g:" + r.id]) || 0;
    function hwLabel(l, r, checks, st) {
        if (!playFor(l, r))
            return HW_STATE[st];
        const got = gamesWon(l, r, checks), need = playSteps(l.play).length, n = `${got} of ${need} ${need === 1 ? "game" : "games"} played`;
        return l.onlyPlay ? (st ? HW_STATE[st] : got ? n : "Not played yet") : `${HW_STATE[st]}, ${n}`;
    }
    /* a voice note or written answer for that homework counts as handed in, unless the teacher marked it otherwise */
    function hwStatus(l, r, checks, voiceList) {
        const c = (checks[l.id] || {})[r.id];
        if (c)
            return c;
        if (l.onlyPlay && playFor(l, r) && gamesWon(l, r, checks) >= playSteps(l.play).length)
            return "played";
        const mine = voiceList.filter((v) => v.lessonId === l.id && v.sid === r.id);
        return mine.some((v) => v.kind === "text") ? "written" : mine.length ? "voice" : "";
    }
    const handedIn = (st) => st === "done" || st === "played" || st === "voice" || st === "written";
    function hwTally(l, people, checks, voiceList) {
        const who = people.filter((r) => givenTo(l, r));
        const st = who.map((r) => hwStatus(l, r, checks, voiceList));
        return { total: who.length, open: st.filter((x) => !x).length, done: st.filter(handedIn).length, missing: st.filter((x) => x === "missing").length };
    }
    function HomeworkCheck({ lesson, people, hw, voiceList, flash }) {
        const who = people.filter((r) => givenTo(lesson, r));
        if (!who.length)
            return React.createElement("p", { className: "hint" },
                "No students in ",
                lessonGroups(lesson).join(", "),
                " yet.");
        const mine = hw.checks[lesson.id] || {};
        const set = (sid, v) => hw.set(lesson.id, sid, v).catch(() => flash("That didn't save. Check your connection and try again."));
        return (React.createElement("ul", { className: "hw-check" }, who.map((r) => {
            const st = hwStatus(lesson, r, hw.checks, voiceList);
            const c = mine[r.id] || "";
            return (React.createElement("li", { key: r.id },
                React.createElement("div", { className: "row-main" },
                    React.createElement("span", { className: "row-title" }, r.name),
                    React.createElement("span", { className: "row-sub hw-st " + (st || "open") }, hwLabel(lesson, r, hw.checks, st))),
                React.createElement("div", { className: "hw-btns" },
                    React.createElement("button", { type: "button", className: "btn sm ghost yes", "aria-pressed": c === "done", "aria-label": `${r.name} did it`, onClick: () => set(r.id, c === "done" ? null : "done") },
                        React.createElement(Icon, { name: "check", size: 15 }),
                        "Done"),
                    React.createElement("button", { type: "button", className: "btn sm ghost no", "aria-pressed": c === "missing", "aria-label": `${r.name} didn't do it`, onClick: () => set(r.id, c === "missing" ? null : "missing") }, "Not done"),
                    !handedIn(st) && r.phone && React.createElement(WaButton, { phone: r.phone, text: hwReminderText(r, lesson), ghost: true }, "Remind"))));
        })));
    }
    /* ---------- getting ready: what to print and bring for the next classes ---------- */
    /* What to pack and print for one class, shown when that class is opened on Today. */
    function GetReady({ occ, people, plans, courses }) {
        const [ticks, setTicks] = useState(() => ls.get("bm:ready", {}) || {});
        const groupsSeen = new Map();
        studentsIn(occ.s.group, people).forEach((r) => {
            const e = nextPlanEntry(plans[r.id], courses);
            if (!e || groupsSeen.has(e.key))
                return;
            const lines = prepLines(e.body);
            if (lines.length)
                groupsSeen.set(e.key, { e, lines });
        });
        const list = [...groupsSeen.values()];
        if (!list.length)
            return null;
        const toggle = (k) => {
            const next = Object.assign(Object.assign({}, ticks), { [k]: ticks[k] ? null : todayISO() });
            Object.keys(next).forEach((x) => { if (!next[x] || next[x] < addDays(todayISO(), -14))
                delete next[x]; });
            setTicks(next);
            ls.set("bm:ready", next);
        };
        return (React.createElement("div", { className: "class-ready" }, list.map(({ e, lines }) => (React.createElement("div", { key: e.key },
            React.createElement("span", { className: "muted small" },
                "Get ready",
                list.length > 1 ? `: ${e.title}` : ""),
            React.createElement("ul", { className: "todo-list" }, lines.map((x, k) => {
                const id = e.key + "#" + k;
                return (React.createElement("li", { key: id, className: ticks[id] ? "is-done" : "" },
                    React.createElement("label", { className: "check" },
                        React.createElement("input", { type: "checkbox", checked: !!ticks[id], onChange: () => toggle(id) }),
                        React.createElement("span", null,
                            React.createElement("strong", null,
                                x.label,
                                ":"),
                            " ",
                            mdInline(x.text, id)))));
            })))))));
    }
    /* ---------- one-tap messages to families ---------- */
    const MSG_KINDS = [["reminder", "Class reminder"], ["cancel", "Class cancelled"], ["homework", "Homework reminder"], ["own", "Your own message"]];
    function familyText(kind, fam, ctx) {
        const fr = fam.lang === "fr";
        const names = fam.people.map((r) => r.name).join(fr ? " et " : " and ");
        const extra = ctx.extra.trim();
        const end = extra ? "\n" + extra : "";
        if (kind === "own")
            return extra;
        if (kind === "reminder" || kind === "cancel") {
            const o = ctx.nextOf(fam.group);
            if (!o)
                return "";
            const where = o.s.link ? (fr ? "en ligne" : "online") : placeName(o.s);
            if (kind === "reminder") {
                return fr ? `Bonjour ! Petit rappel pour ${names} : cours d'anglais ${classWhen(o, "fr")}${where ? ` (${where})` : ""}. À bientôt !${end}\nBright Minds`
                    : `Hello! A quick reminder for ${names}: English class ${classWhen(o, "en")}${where ? ` (${where})` : ""}. See you soon!${end}\nBright Minds`;
            }
            return fr ? `Bonjour ! Le cours d'anglais de ${names} ${classWhen(o, "fr")} est annulé. Je vous dirai bientôt quand nous le rattrapons. Désolé pour le changement.${end}\nBright Minds`
                : `Hello! ${names}'s English class ${classWhen(o, "en")} is cancelled. I'll let you know soon when we'll make it up. Sorry for the change.${end}\nBright Minds`;
        }
        const l = ctx.homeworkOf(fam.group);
        if (!l)
            return "";
        return hwReminderText({ name: names, lang: fr ? "fr" : "en", rewards: fam.people.every(isAdult) }, l, end);
    }
    /* Students who share one WhatsApp number (brothers and sisters) get one message. */
    function familiesOf(list) {
        const out = [];
        list.forEach((r) => {
            const d = r.phone ? waDigits(r.phone) : "";
            const key = d ? "p" + d : "s" + r.id;
            let f = out.find((x) => x.key === key);
            if (!f) {
                f = { key, phone: r.phone, lang: r.lang, group: r.group, people: [] };
                out.push(f);
            }
            f.people.push(r);
        });
        return out;
    }
    function FamilyMessages({ people, groups, schedule, changes, lessons, hw, voiceList = [], onBack }) {
        const [kind, setKind] = useState("reminder");
        const [chosen, setChosen] = useState([EVERYONE]);
        const [extra, setExtra] = useState("");
        const [sent, setSent] = useState({});
        const now = new Date();
        const today = todayISO();
        const ctx = {
            extra,
            nextOf: (g) => upcomingClasses(schedule.filter((s) => s.group === g || s.group === EVERYONE), changes, now, 14)[0] || null,
            homeworkOf: (g) => [...lessons].filter((l) => l.homework && forGroup(lessonGroups(l), g) && ((l.due && l.due >= today) || String(l.date || "") >= addDays(today, -14)))
                .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0] || null,
        };
        /* a homework reminder skips students who did it, or sent a voice note or written answer */
        const didIt = (r) => {
            if (kind !== "homework" || !hw)
                return false;
            const l = ctx.homeworkOf(r.group);
            if (!l)
                return false;
            return !givenTo(l, r) || handedIn(hwStatus(l, r, hw.checks, voiceList));
        };
        const who = people.filter((r) => forGroup(chosen, r.group));
        const already = who.filter(didIt);
        const fams = familiesOf(who.filter((r) => !didIt(r)));
        const rows = fams.map((f) => ({ f, text: familyText(kind, f, ctx) }));
        const skipped = rows.filter((x) => !x.text);
        return (React.createElement("section", null,
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                "Today"),
            React.createElement("h2", { className: "h" }, "Message families"),
            React.createElement("div", { className: "field" },
                React.createElement("span", { id: "msg-kind-label" }, "Message"),
                React.createElement("div", { className: "chip-pick", role: "group", "aria-labelledby": "msg-kind-label" }, MSG_KINDS.map(([k, label]) => React.createElement("button", { key: k, type: "button", "aria-pressed": kind === k, onClick: () => { setKind(k); setSent({}); } }, label)))),
            React.createElement(GroupPicker, { id: "msg-for", groups: groups, roster: people, value: chosen, onChange: (v) => { setChosen(v); setSent({}); } }),
            React.createElement(Field, { label: kind === "own" ? "Your message" : "Add a line (optional)" },
                React.createElement("textarea", { id: "msg-extra", className: "inp", value: extra, placeholder: kind === "own" ? "Bonjour ! ..." : "Bring your colored pencils.", onChange: (e) => setExtra(e.target.value) })),
            kind !== "own" && React.createElement("p", { className: "hint" }, "Each family gets it in their own language, with their own class time. Brothers and sisters on one number get one message."),
            kind === "own" && React.createElement("p", { className: "hint" }, "Sent as you write it. Write it in the language the family reads."),
            rows.filter((x) => x.text).length > 0 && (React.createElement("ul", { className: "msg-rows" }, rows.filter((x) => x.text).map(({ f, text }) => (React.createElement("li", { key: f.key, className: sent[f.key] ? "is-sent" : "" },
                React.createElement("div", { className: "row-main" },
                    React.createElement("span", { className: "row-title" },
                        f.people.map((r) => r.name).join(", "),
                        sent[f.key] && React.createElement("span", { className: "sent-chip" },
                            React.createElement(Icon, { name: "check", size: 13 }),
                            "Opened")),
                    React.createElement("span", { className: "row-sub msg-preview" }, text)),
                f.phone
                    ? React.createElement("a", { className: "btn sm", href: waLink(f.phone, text), target: "_blank", rel: "noopener noreferrer", onClick: () => setSent(Object.assign(Object.assign({}, sent), { [f.key]: true })) },
                        React.createElement(Icon, { name: "chat", size: 16 }),
                        "Send")
                    : React.createElement(CopyButton, { text: text, label: `Copy the message for ${f.people.map((r) => r.name).join(", ")}`, caption: "Copy" })))))),
            !who.length && React.createElement(Empty, { text: "Pick who the message is for." }),
            already.length > 0 && React.createElement("p", { className: "hint" },
                "Already done, so no reminder: ",
                already.map((r) => r.name).join(", "),
                "."),
            fams.length > 0 && kind === "own" && !extra.trim() && React.createElement("p", { className: "hint" }, "Write your message above, then send it to each family."),
            skipped.length > 0 && kind !== "own" && (React.createElement("p", { className: "hint" },
                skipped.map((x) => x.f.people.map((r) => r.name).join(", ")).join("; "),
                ": ",
                kind === "homework" ? "no homework waiting" : "no class in the next two weeks",
                ", so nothing to send.")),
            fams.some((f) => !f.phone) && React.createElement("p", { className: "hint" }, "Families without a WhatsApp number get a Copy button. Add numbers in Students: open them and tap Edit.")));
    }
    /* ---------- one page per student ---------- */
    /* One student's page, in four parts: classes, homework, payments, and more (code, report, certificate). */
    const FILE_PARTS = [["classes", "Classes"], ["homework", "Homework"], ["pay", "Payments"], ["more", "More"]];
    function StudentFile({ r: person, start = "classes", roster, saveRoster, schedule, changes, places, lessons, decks, plans, progress, voiceList, hw, money, records, flash, onBack, onGo, vocabOff = [], downloads, teacherName }) {
        const S = useStudents({ roster, saveRoster, money, records, schedule, places, flash });
        const money3 = S.moneyOn && S.ready;
        const r = Object.assign(Object.assign({}, person), S.row(roster.find((x) => x.id === person.id) || person));
        const [part, setPart] = useState(start === "edit" ? "classes" : start);
        const [editing, setEditing] = useState(start === "edit");
        const solo = S.solo.has(r.group) || !r.group;
        const props = { r, S, lessons, flash, onGo };
        return (React.createElement("section", null,
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                "Back"),
            React.createElement("div", { className: "file-top" },
                React.createElement(TortMini, { r: r }),
                React.createElement("div", { className: "row-main" },
                    React.createElement("h2", { className: "h file-name" }, r.name),
                    React.createElement("p", { className: "muted file-sub" }, [solo ? "One to one" : r.group, r.level ? levelName(r.level) : null].filter(Boolean).join(", "))),
                !editing && React.createElement("button", { className: "btn ghost sm", onClick: () => setEditing(true) },
                    React.createElement(Icon, { name: "pencil", size: 15 }),
                    "Edit")),
            editing ? React.createElement(StudentForm, { start: studentForm(r), groupNames: S.groupNames, moneyOn: S.moneyOn, onSave: (f) => { if (S.saveForm(f))
                    setEditing(false); }, onCancel: () => setEditing(false) }) : (React.createElement(React.Fragment, null,
                React.createElement("div", { className: "seg seg-lessons" }, FILE_PARTS.map(([id, label]) => React.createElement("button", { key: id, "aria-pressed": part === id, onClick: () => setPart(id) }, label))),
                part === "classes" && React.createElement(FileClasses, Object.assign({}, props, { money3: money3, schedule: schedule, changes: changes, plans: plans, records: records })),
                part === "homework" && React.createElement(FileHomework, Object.assign({}, props, { progress: progress, voiceList: voiceList, hw: hw, vocabOff: vocabOff })),
                part === "pay" && (money3 ? React.createElement(FilePayments, Object.assign({}, props)) : React.createElement("p", { className: "note" }, money.enabled && !money.failed ? "Loading payments..." : "Payments can't be loaded right now. Reload the page to try again.")),
                part === "more" && React.createElement(FileMore, Object.assign({}, props, { money3: money3, roster: roster, decks: decks, downloads: downloads, teacherName: teacherName, onRemove: () => { S.remove(r.id); onBack(); } }))))));
    }
    /* the classes of one pack, newest first, with the days they were absent */
    function ClassRows({ list, onRemove, label }) {
        return (React.createElement("ul", { className: "visit-list", "aria-label": label }, list.map((x) => (React.createElement("li", { key: x.id, className: x.gone ? "is-absent" : "" },
            React.createElement("span", { className: "visit-date" }, fmtShort(x.date)),
            React.createElement("span", { className: "visit-main" }, x.gone ? React.createElement("span", { className: "absent-tag" }, "Absent") : noteText(x) ? React.createElement("span", null, noteText(x)) : React.createElement("span", { className: "muted" }, "Came")),
            !x.gone && React.createElement(ConfirmButton, { iconOnly: true, label: `Remove the class on ${fmtDate(x.date)}`, onConfirm: () => onRemove(x.id) }))))));
    }
    function FileClasses({ r, S, money3, schedule, changes, plans, records, onGo }) {
        const { data } = useCourses();
        const today = todayISO();
        const [logDate, setLogDate] = useState(today);
        const [logPlace, setLogPlace] = useState(() => S.defaultPlaceOf(r));
        const tooEarly = !!r.start && logDate < r.start;
        const logOk = ISO_DAY.test(logDate) && logDate <= today && !tooEarly;
        const next = upcomingClasses(schedule.filter((s) => forGroup(s.group, r.group)), changes, new Date(), 21)[0];
        const entries = planEntries(plans[r.id], data ? data.courses : []);
        const nextE = entries.find((e) => !e.p.used && !e.missing);
        /* packs, oldest first; a day they were absent goes with the pack that was running */
        const packs = [];
        if (r.size > 0)
            for (let i = 0; i < r.earlier.length; i += r.size)
                packs.push({ title: `Pack ${packs.length + 1}`, list: r.earlier.slice(i, i + r.size) });
        packs.push({ title: packLabel(r), list: r.inPack });
        const seen = new Set(packs.flatMap((p) => p.list.map((x) => x.id)));
        const first = packs[0].list.length ? packs[0].list[0].date : r.start || "";
        const before = records.taken.filter((x) => x.studentId === r.id && !seen.has(x.id));
        const newest = (l) => [...l].sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const gone = records.absent.filter((x) => x.studentId === r.id).map((x) => (Object.assign(Object.assign({}, x), { gone: true })));
        const within = (i) => { const from = i === 0 ? first : (packs[i].list[0] || {}).date || "9999"; const to = packs.slice(i + 1).map((p) => (p.list[0] || {}).date).find(Boolean) || "9999-99"; return gone.filter((x) => String(x.date) >= from && String(x.date) < to); };
        const shown = packs.map((p, i) => (Object.assign(Object.assign({}, p), { list: newest([...p.list, ...within(i)]) })));
        const now = shown.pop();
        const older = [...shown].reverse();
        const old = newest([...before, ...gone.filter((x) => first && String(x.date) < first)]);
        if (old.length)
            older.push({ title: "Before counting started", list: old });
        const nOld = older.reduce((a, p) => a + p.list.length, 0);
        return (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "file-grid" },
                React.createElement("div", { className: "file-card" },
                    React.createElement("span", { className: "muted small" }, "Next class"),
                    React.createElement("strong", null, next ? `${next.date === today ? "Today" : next.date === addDays(today, 1) ? "Tomorrow" : DAYS.en[(next.at.getDay() + 6) % 7]} at ${pad(next.at.getHours())}:${pad(next.at.getMinutes())}` : "None planned"),
                    next && React.createElement("span", { className: "row-sub" },
                        fmtDate(next.date),
                        placeName(next.s) ? `, ${placeName(next.s)}` : "")),
                money3 && (React.createElement("div", { className: "file-card" },
                    React.createElement("span", { className: "muted small" }, packLabel(r)),
                    React.createElement("strong", null, leftText(r)),
                    React.createElement("span", { className: "row-sub pay-" + r.status }, r.fee ? (r.owed > 0 ? owedText(r) : "Paid") : "No price set")))),
            React.createElement("div", { className: "file-sec" },
                React.createElement("h3", { className: "today-h" }, "Classes and notes"),
                money3 && (React.createElement("div", { className: "log-row" },
                    React.createElement("input", { id: "log-date-" + r.id, className: "inp log-date", type: "date", min: r.start || undefined, max: today, "aria-label": "Class date", value: logDate, onChange: (e) => setLogDate(e.target.value) }),
                    S.placeOptions.length > 1 && React.createElement("select", { id: "log-place-" + r.id, className: "inp log-date", "aria-label": "Where", value: logPlace, onChange: (e) => setLogPlace(e.target.value) }, S.placeOptions.map((p) => React.createElement("option", { key: p, value: p }, p))),
                    React.createElement("button", { type: "button", className: "btn sm", disabled: !logOk, onClick: () => S.logClass(r.id, logDate, logPlace) },
                        React.createElement(Icon, { name: "plus", size: 16 }),
                        "Log a class"))),
                money3 && tooEarly && React.createElement("p", { className: "err small-err", role: "alert" },
                    "That's before ",
                    fmtShort(r.start),
                    ", when counting starts. Change \"Count from\" in Payments to count it."),
                logDate > today && React.createElement("p", { className: "err small-err", role: "alert" }, "That day hasn't come yet."),
                now.list.length === 0 ? React.createElement("p", { className: "hint" }, "No classes in this pack yet.") : React.createElement(ClassRows, { list: now.list, onRemove: S.removeClass, label: now.title }),
                nOld > 0 && (React.createElement("details", { className: "earlier" },
                    React.createElement("summary", null,
                        "Earlier classes (",
                        nOld,
                        ")"),
                    older.map((p) => React.createElement("div", { key: p.title },
                        React.createElement("p", { className: "muted small earlier-h" }, p.title),
                        React.createElement(ClassRows, { list: p.list, onRemove: S.removeClass, label: p.title })))))),
            React.createElement("div", { className: "file-sec" },
                React.createElement("div", { className: "h-row" },
                    React.createElement("h3", { className: "today-h" }, "Lessons"),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => onGo("lessons", { lessons: { mode: "library", nav: { view: "student", studentId: r.id } } }) }, "Open list")),
                React.createElement("p", null,
                    entries.length ? `${entries.filter((e) => e.p.used).length} of ${entries.length} taught.` : "No lessons on the list yet.",
                    nextE ? ` Next: ${nextE.title}.` : ""))));
    }
    function FileHomework({ r, lessons, progress, voiceList, hw, vocabOff, flash, onGo }) {
        const { data } = useCourses();
        const words = arr(data && data.wordLists);
        const skills = Object.keys((progress && progress.skills) || {}).length;
        const hwLessons = lessons.filter((l) => l.homework && givenTo(l, r))
            .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 6);
        const voices = voiceList.filter((v) => v.sid === r.id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
        const replies = (progress && progress.replies) || {};
        const setHw = (lid, v) => hw.set(lid, r.id, v).catch(() => flash("That didn't save. Check your connection and try again."));
        return (React.createElement(React.Fragment, null,
            React.createElement(TortTeacher, { r: r }),
            React.createElement("div", { className: "file-sec" },
                React.createElement("h3", { className: "today-h" }, "Homework"),
                hwLessons.length === 0 ? React.createElement("p", { className: "hint" }, "No homework given yet.") : (React.createElement("ul", { className: "hw-check" }, hwLessons.map((l) => {
                    const st = hwStatus(l, r, hw.checks, voiceList);
                    const c = (hw.checks[l.id] || {})[r.id] || "";
                    return (React.createElement("li", { key: l.id },
                        React.createElement("div", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, l.title),
                            React.createElement("span", { className: "row-sub hw-st " + (st || "open") },
                                hwLabel(l, r, hw.checks, st),
                                l.due ? `. Due ${fmtShort(l.due)}` : "")),
                        React.createElement("div", { className: "hw-btns" },
                            React.createElement("button", { type: "button", className: "btn sm ghost yes", "aria-pressed": c === "done", "aria-label": `Done: ${l.title}`, onClick: () => setHw(l.id, c === "done" ? null : "done") },
                                React.createElement(Icon, { name: "check", size: 15 }),
                                "Done"),
                            React.createElement("button", { type: "button", className: "btn sm ghost no", "aria-pressed": c === "missing", "aria-label": `Not done: ${l.title}`, onClick: () => setHw(l.id, c === "missing" ? null : "missing") }, "Not done"))));
                })))),
            React.createElement("div", { className: "file-sec" },
                React.createElement("div", { className: "h-row" },
                    React.createElement("h3", { className: "today-h" }, "Answers"),
                    voices.length > 0 && React.createElement("button", { className: "btn ghost sm", onClick: () => onGo("lessons", { lessons: { mode: "voice" } }) }, "Open")),
                voices.length === 0 ? React.createElement("p", { className: "hint" }, "No written or recorded answers yet.") : (React.createElement("ul", { className: "visit-list" }, voices.slice(0, 6).map((v) => {
                    const rep = replies[v.id];
                    return (React.createElement("li", { key: v.kind + v.id },
                        React.createElement("span", { className: "visit-date" }, v.at ? fmtShort(String(v.at).slice(0, 10)) : ""),
                        React.createElement("span", { className: "visit-main" },
                            v.title || (v.kind === "text" ? "Written answer" : "Voice note"),
                            ". ",
                            v.kind === "text" ? `Wrote: “${snippet(v.text, 40)}”` : mmss(v.secs || 0),
                            !v.heard ? React.createElement("span", { className: "new-chip" }, "New") : rep ? ` Replied ${"★".repeat(rep.stars || 0)}` : "")));
                })))),
            React.createElement("div", { className: "file-sec" },
                React.createElement("div", { className: "h-row" },
                    React.createElement("h3", { className: "today-h" },
                        "What ",
                        r.name,
                        " can do"),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => onGo("lessons", { lessons: { mode: "library", nav: { view: "skills", studentId: r.id } } }) }, "Update")),
                React.createElement("p", null, skills ? `${skills} ${skills === 1 ? "thing" : "things"} ticked so far.` : "Nothing ticked yet.")),
            React.createElement("div", { className: "file-sec" },
                React.createElement("div", { className: "h-row" },
                    React.createElement("h3", { className: "today-h" }, "Vocab"),
                    React.createElement("button", { className: "btn ghost sm", onClick: () => onGo("lessons", { lessons: { mode: "words", who: "s:" + r.id } }) }, "Change")),
                React.createElement("p", null, words.length ? `Sees ${words.filter((w) => !hiddenFor(r, vocabOff).includes(w.id)).length} of ${words.length} word lists.` : "Opening the word lists..."))));
    }
    function FilePayments({ r, S }) {
        const today = todayISO();
        const [startDate, setStartDate] = useState(r.start || "");
        useEffect(() => { setStartDate(r.start || ""); }, [r.start]);
        const [allPays, setAllPays] = useState(false);
        const [amount, setAmount] = useState(r.owed ? String(r.owed) : r.fee ? String(r.fee) : "");
        const [date, setDate] = useState(today);
        const valid = Number(amount) > 0 && ISO_DAY.test(date);
        const payEarly = !!r.start && date < r.start;
        const save = () => { if (!valid)
            return; S.addPayment(r.id, Number(amount), date); setAmount(""); };
        const pays = [...r.pays].reverse();
        const shownPays = allPays ? pays : pays.slice(0, 4);
        const payLine = !r.fee ? "No price set. Add one with Edit."
            : r.status === "paid" ? `Pack ${r.payFor} is paid${r.ahead ? `, and ${fcfa(r.ahead)} ahead` : ""}.`
                : `${r.finished ? `Next pack (${r.payFor})` : `Pack ${r.payFor}`}: ${fcfa(r.owed)} to pay.`;
        return (React.createElement(React.Fragment, null,
            React.createElement("p", { className: "pay-line " + r.status }, payLine),
            React.createElement("div", { className: "form" },
                React.createElement("div", { className: "grid2" },
                    React.createElement(Field, { label: "Amount (FCFA)" },
                        React.createElement("input", { id: "pay-amt-" + r.id, className: "inp", type: "number", inputMode: "numeric", min: "0", step: "500", value: amount, onChange: (e) => setAmount(e.target.value) })),
                    React.createElement(Field, { label: "Date paid" },
                        React.createElement("input", { id: "pay-date-" + r.id, className: "inp", type: "date", max: today, value: date, onChange: (e) => setDate(e.target.value) }))),
                payEarly && React.createElement("p", { className: "hint" },
                    "That's before ",
                    fmtShort(r.start),
                    ", when counting starts, so it won't count toward the classes."),
                React.createElement("div", { className: "form-actions" },
                    React.createElement("button", { className: "btn", onClick: save, disabled: !valid }, "Save payment"))),
            React.createElement("div", { className: "file-sec" },
                React.createElement("h3", { className: "today-h" }, "Payments"),
                pays.length === 0 ? React.createElement("p", { className: "hint" }, "Nothing saved yet.") : (React.createElement("ul", { className: "pay-list" }, shownPays.map((p) => (React.createElement("li", { key: p.id },
                    React.createElement("span", null, fmtShort(p.date)),
                    React.createElement("strong", null, fcfa(p.amount)),
                    r.phone ? React.createElement(WaButton, { phone: r.phone, text: receiptText(r, p), ghost: true }, "Receipt") : React.createElement(CopyButton, { text: receiptText(r, p), label: "Copy the receipt", caption: "Copy receipt" }),
                    React.createElement(ConfirmButton, { iconOnly: true, label: "Delete payment", onConfirm: () => S.removePayment(p.id) })))))),
                pays.length > 4 && React.createElement("button", { className: "link small", onClick: () => setAllPays((v) => !v) }, allPays ? "Show fewer" : `Show all ${pays.length} payments`)),
            React.createElement("div", { className: "file-sec" },
                React.createElement("div", { className: "start-row" },
                    React.createElement(Field, { label: "Count from" },
                        React.createElement("input", { id: "start-" + r.id, className: "inp", type: "date", max: today, value: startDate, onChange: (e) => setStartDate(e.target.value) })),
                    React.createElement("button", { type: "button", className: "btn ghost sm", disabled: startDate === (r.start || ""), onClick: () => S.setStart(r.id, startDate) }, "Save")),
                React.createElement("p", { className: "hint", style: { marginTop: 0 } }, r.start ? `Every ${r.size || DEFAULT_CLASSES} classes from that day make a pack.` : "Pick the day their pack started, or the day they paid for it. Until then every class ever logged counts.")),
            React.createElement("div", { className: "file-sec" },
                React.createElement("label", { className: "check" },
                    React.createElement("input", { id: "rewards-" + r.id, type: "checkbox", checked: !!r.rewards, onChange: (e) => { S.change(r.id, { rewards: e.target.checked }); } }),
                    "Adult: 3-star homework takes money off"),
                (r.rewards || r.off > 0) && React.createElement("p", { className: "hint" }, r.off > 0 ? `${fcfa(r.off)} won with homework. ${r.owed > 0 ? "Already taken off above." : r.offNow > 0 ? `${fcfa(r.offNow)} comes off the next pack.` : "All used."}` : "When you give 3 stars in Homework, Answers, you pick 500 or 1 000 FCFA."))));
    }
    function FileMore({ r, S, money3, roster, lessons, decks, downloads, teacherName, flash, onRemove }) {
        const [armed, setArmed] = useState(false);
        useEffect(() => { if (!armed)
            return undefined; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
        const [open, setOpen] = useState("");
        const newOne = () => { const c = newCode(roster, r.id); S.change(r.id, { code: c }); flash(`New code for ${r.name}: ${c}.`); };
        return (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "code-box" },
                React.createElement("div", { className: "code-main" },
                    React.createElement("span", { className: "muted small" }, "Code"),
                    React.createElement("span", { className: "code-big sel" }, r.code)),
                React.createElement("div", { className: "pay-actions" },
                    r.phone && React.createElement(WaButton, { phone: r.phone, text: codeText(r, r.lang) }, "Send code"),
                    React.createElement(CopyButton, { text: codeText(r, r.lang), label: `Copy a message with the code for ${r.name}`, caption: "Copy message" }),
                    React.createElement("button", { type: "button", className: "btn ghost sm", onClick: () => { if (armed) {
                            setArmed(false);
                            newOne();
                        }
                        else
                            setArmed(true); } }, armed ? "Tap again for a new code" : "New code"))),
            React.createElement("p", { className: "hint", style: { marginTop: 0 } }, "A new code signs them out on every phone straight away."),
            React.createElement("div", { className: "more-btns" },
                money3 && React.createElement("button", { className: "btn ghost", "aria-expanded": open === "report", onClick: () => setOpen(open === "report" ? "" : "report") },
                    React.createElement(Icon, { name: "report", size: 16 }),
                    "Report"),
                React.createElement("button", { className: "btn ghost", "aria-expanded": open === "cert", onClick: () => setOpen(open === "cert" ? "" : "cert") },
                    React.createElement(Icon, { name: "spark", size: 16 }),
                    "Certificate")),
            open === "report" && React.createElement(StudentReport, { r: r, lessons: lessons, decks: decks }),
            open === "cert" && React.createElement(CertificatePanel, { r: r, teacherName: teacherName, downloads: downloads }),
            React.createElement("div", { className: "file-sec st-remove" },
                React.createElement(ConfirmButton, { label: `Remove ${r.name}`, onConfirm: onRemove }))));
    }
    /* ---------- Today: the teacher's home screen ---------- */
    /* People who filled in the free trial's sign-up form (signups/{id}): only the teacher can read them. */
    function SignupsTeacher({ list, flash, onBack }) {
        const T = STR.en;
        const save = (x, done) => FB.db.doc("signups/" + x.id).update({ done }).catch(() => flash("That didn't save. Check your connection and try again."));
        const hello = (x) => (isMsg(x) ? (x.lang === "fr" ? `Bonjour ${x.name} ! C'est le professeur de Bright Minds. Merci pour votre message.` : `Hello ${x.name}! This is the teacher from Bright Minds. Thank you for your message.`) : x.lang === "fr"
            ? `Bonjour ! C'est le professeur de Bright Minds. Merci pour ${x.who === "adult" ? "votre inscription" : `l'inscription de ${x.name}`} ! Quand voulez-vous faire le cours d'essai gratuit ?`
            : `Hello! This is the teacher from Bright Minds. Thank you for signing up${x.who === "adult" ? "" : ` ${x.name}`}! When would you like the free trial class?`);
        const sorted = [...list].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || String(b.at || "").localeCompare(String(a.at || "")));
        return (React.createElement("section", null,
            React.createElement("button", { className: "back-link", onClick: onBack },
                React.createElement(Icon, { name: "left" }),
                "Today"),
            React.createElement("h2", { className: "h today-title" }, "Sign-ups and Messages"),
            sorted.length === 0 && React.createElement("p", { className: "hint" }, "Nothing yet. People who sign up or write to you from the free trial show here."),
            React.createElement("ul", { className: "signups" }, sorted.map((x) => {
                const at = x.at ? new Date(x.at) : null;
                const when = isMsg(x) ? "" : whenText(x, "en");
                return (React.createElement("li", { key: x.id, className: "file-card" + (x.done ? " is-done" : "") },
                    React.createElement("div", { className: "h-row" },
                        React.createElement("h3", { className: "row-title" },
                            x.name,
                            x.age ? `, ${x.age}` : ""),
                        !x.done && React.createElement("span", { className: "new-chip" }, isMsg(x) ? "Message" : "Sign-up")),
                    React.createElement("p", { className: "su-phone sel" }, x.phone),
                    !isMsg(x) && React.createElement("p", { className: "row-sub" }, [x.who === "adult" ? "Adult" : "Child", x.level ? T["lvl_" + x.level] + (x.tested ? " (test)" : "") : "Level not known", placeOf(x.where, T)].join(" · ")),
                    when && React.createElement("p", { className: "row-sub" }, when),
                    x.msg && React.createElement("p", { className: "su-msg" },
                        !isMsg(x) && React.createElement("span", { className: "muted small" }, "Why English? "),
                        "\u201C",
                        x.msg,
                        "\u201D"),
                    at && React.createElement("p", { className: "muted small" },
                        isMsg(x) ? "Sent" : "Signed up",
                        " ",
                        fmtDate(isoOf(at)),
                        ", ",
                        at.toTimeString().slice(0, 5),
                        x.lang === "fr" ? ", in French" : ""),
                    React.createElement("div", { className: "pay-actions" },
                        React.createElement("a", { className: "btn sm", href: waLink(x.phone, hello(x)), target: "_blank", rel: "noopener noreferrer" },
                            React.createElement(Icon, { name: "chat", size: 16 }),
                            "WhatsApp"),
                        React.createElement("a", { className: "btn ghost sm", href: "tel:" + String(x.phone).replace(/[^\d+]/g, "") }, "Call"),
                        React.createElement("button", { className: "btn ghost sm", "aria-pressed": !!x.done, onClick: () => save(x, !x.done) },
                            React.createElement(Icon, { name: "check", size: 16 }),
                            x.done ? "Contacted" : "Mark contacted"),
                        React.createElement(ConfirmButton, { onConfirm: () => FB.db.doc("signups/" + x.id).delete().then(() => flash("Deleted."), () => flash("That didn't delete. Try again.")) }))));
            }))));
    }
    function TodayTeacher({ signups = [], start = null, people, groups, view, records, plansH, hw, voiceList, money, pay, db, userId, flash, onFile, onGo }) {
        const tortFor = useContext(TortCtx);
        const [logFor, setLogFor] = useState(null);
        const [mode, setMode] = useState(start || "home");
        const [open, setOpen] = useState(null);
        const [hwOpen, setHwOpen] = useState(null);
        const [skipped, setSkipped] = useState(() => ls.get("bm:skipLog", []) || []);
        const { data } = useCourses();
        const courses = data ? data.courses : [];
        const plans = plansH.on ? plansH.plans : {};
        const today = todayISO();
        const tomorrow = addDays(today, 1);
        const { schedule, changes, lessons } = view;
        const attFor = (date) => records.forMonth(date.slice(0, 7));
        const todays = classesOn(today, schedule, changes);
        const tomorrows = classesOn(tomorrow, schedule, changes);
        const allTaken = records.taken;
        const lastNote = (sid, before) => allTaken.filter((x) => x.studentId === sid && x.date < before && noteText(x)).sort((a, b) => b.date.localeCompare(a.date))[0];
        /* classes from the last 3 days that were never logged */
        const unlogged = [1, 2, 3].flatMap((k) => classesOn(addDays(today, -k), schedule, changes))
            .filter((o) => studentsIn(o.s.group, people).length && !skipped.includes(o.key + "|" + o.date))
            .filter((o) => { const rec = recordsOf(attFor(o.date), o.key, o.date); return !rec.taken.length && !rec.absent.length && attFor(o.date).ready; });
        const skip = (o) => { const next = [...skipped, o.key + "|" + o.date].slice(-40); setSkipped(next); ls.set("bm:skipLog", next); };
        const newVoice = voiceList.filter((v) => !v.heard).length;
        const hwWaiting = lessons.filter((l) => l.homework && !l.onlyPlay && l.date && l.date <= today && l.date >= addDays(today, -21))
            .map((l) => ({ l, t: hwTally(l, people, hw.checks, voiceList) })).filter((x) => x.t.total && x.t.open)
            .sort((a, b) => String(a.l.due || a.l.date).localeCompare(String(b.l.due || b.l.date)));
        const rows = money.ready && records.ready ? people.map((r) => (Object.assign(Object.assign({}, r), studentPack(r, money.fees, records.payments, records.taken, [], (money.rewards || {})[r.id])))) : [];
        const toPay = rows.filter((r) => r.fee > 0 && r.owed > 0).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        const go = (m) => { setMode(m); setLogFor(null); window.scrollTo(0, 0); };
        if (mode === "signups")
            return React.createElement(SignupsTeacher, { list: signups, flash: flash, onBack: () => go("home") });
        if (mode === "messages")
            return React.createElement(FamilyMessages, { people: people, groups: groups, schedule: schedule, changes: changes, lessons: lessons, hw: hw, voiceList: voiceList, onBack: () => go("home") });
        const classCard = (o) => {
            const who = studentsIn(o.s.group, people);
            const a = attFor(o.date);
            const rec = recordsOf(a, o.key, o.date);
            const logged = rec.taken.length + rec.absent.length > 0;
            const nexts = new Map();
            who.forEach((r) => {
                const e = nextPlanEntry(plans[r.id], courses);
                if (!e)
                    return;
                const g = nexts.get(e.key) || { e, names: [], r };
                g.names.push(r.name);
                nexts.set(e.key, g);
            });
            const notes = who.map((r) => ({ r, x: lastNote(r.id, o.date) })).filter((n) => n.x);
            const id = o.key + "|" + o.date;
            const isOpen = open === id || logFor === id;
            const first = [...nexts.values()][0];
            return (React.createElement("div", { key: id, className: "class-card" + (logged ? " is-logged" : "") + (isOpen ? " is-open" : "") },
                React.createElement("button", { className: "class-top", "aria-expanded": isOpen, onClick: () => { if (logFor !== id)
                        setOpen(isOpen ? null : id); } },
                    React.createElement("span", { className: "class-time" }, o.start),
                    React.createElement("span", { className: "class-main" },
                        React.createElement("span", { className: "row-title" },
                            o.s.group,
                            o.makeup ? " (make-up)" : ""),
                        React.createElement("span", { className: "row-sub" }, !isOpen && first ? first.e.title : [placeName(o.s), `${o.s.minutes || 60} min`].filter(Boolean).join(", "))),
                    logged && React.createElement("span", { className: "class-done", role: "img", "aria-label": "Logged" },
                        React.createElement(Icon, { name: "check", size: 16 })),
                    React.createElement(Icon, { name: "right", size: 18 })),
                isOpen && React.createElement(React.Fragment, null,
                    o.s.link && React.createElement("a", { className: "btn ghost sm class-join", href: o.s.link, target: "_blank", rel: "noopener noreferrer" },
                        React.createElement(Icon, { name: "video", size: 16 }),
                        "Join"),
                    who.length > 0 && (React.createElement("div", { className: "class-who" }, who.map((r) => React.createElement("button", { key: r.id, className: "name-chip", onClick: () => onFile(r.id) }, r.name)))),
                    [...nexts.values()].map(({ e, names, r }) => (React.createElement("div", { key: e.key, className: "class-line" },
                        React.createElement("span", { className: "muted small" },
                            "Next lesson",
                            nexts.size > 1 || (who.length > 1 && names.length < who.length) ? ` for ${names.join(", ")}` : ""),
                        React.createElement("button", { className: "link-row", onClick: () => onGo("lessons", { lessons: { mode: "library", nav: { view: "plan", studentId: r.id, planId: e.p.id } } }) },
                            React.createElement("span", null, e.title),
                            React.createElement(Icon, { name: "right", size: 16 }))))),
                    who.length > 0 && !nexts.size && plansH.on && (React.createElement("p", { className: "hint class-hint" },
                        "No lesson list yet. ",
                        React.createElement("button", { className: "link", onClick: () => onGo("lessons", { lessons: { mode: "library", nav: who.length === 1 ? { view: "student", studentId: who[0].id } : { view: "students" } } }) }, "Add lessons in the Library"))),
                    notes.map(({ r, x }) => (React.createElement("p", { key: r.id, className: "last-note" },
                        React.createElement("span", { className: "muted small" },
                            "Last time",
                            who.length > 1 ? `, ${r.name}` : "",
                            " (",
                            fmtShort(x.date),
                            ")"),
                        noteText(x)))),
                    !logged && React.createElement(GetReady, { occ: o, people: people, plans: plans, courses: courses }),
                    who.length > 0 && a.on && o.date <= today && logFor !== id && (React.createElement("div", { className: "class-actions" }, logged
                        ? React.createElement("button", { className: "btn done sm", onClick: () => setLogFor(id) },
                            React.createElement(Icon, { name: "check", size: 16 }),
                            logSummary(rec))
                        : React.createElement("button", { className: "btn sm", onClick: () => setLogFor(id) }, "Mark taught"))),
                    logFor === id && React.createElement(ClassLog, { occ: o, people: people, att: a, lessons: lessons, flash: flash, onClose: () => setLogFor(null) }))));
        };
        if (mode === "log")
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go("home") },
                    React.createElement(Icon, { name: "left" }),
                    "Today"),
                React.createElement("h2", { className: "h today-title" }, "Classes to log"),
                unlogged.length > 0 ? (React.createElement("div", { className: "today-block" }, unlogged.map((o) => {
                    const id = o.key + "|" + o.date;
                    return (React.createElement("div", { key: id, className: "class-card" },
                        React.createElement("div", { className: "class-top" },
                            React.createElement("span", { className: "class-time" }, o.start),
                            React.createElement("span", { className: "class-main" },
                                React.createElement("span", { className: "row-title" }, o.s.group),
                                React.createElement("span", { className: "row-sub" }, longDate(o.date)))),
                        logFor !== id && (React.createElement("div", { className: "class-actions" },
                            React.createElement("button", { className: "btn sm", onClick: () => setLogFor(id) }, "Mark taught"),
                            React.createElement("button", { className: "btn ghost sm", onClick: () => skip(o) }, "There was no class"))),
                        logFor === id && React.createElement(ClassLog, { occ: o, people: people, att: attFor(o.date), lessons: lessons, flash: flash, onClose: () => setLogFor(null) })));
                }))) : React.createElement("p", { className: "hint" }, "All your classes are logged.")));
        if (mode === "homework")
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go("home") },
                    React.createElement(Icon, { name: "left" }),
                    "Today"),
                React.createElement("h2", { className: "h today-title" }, "Homework to check"),
                hwWaiting.length > 0 ? (React.createElement("div", { className: "today-block" }, hwWaiting.map(({ l, t }) => (React.createElement("div", { key: l.id, className: "wait-block" },
                    React.createElement("div", { className: "wait-row" },
                        React.createElement("span", { className: "row-main" },
                            React.createElement("span", { className: "row-title" }, l.title),
                            React.createElement("span", { className: "row-sub" },
                                t.open,
                                " of ",
                                t.total,
                                " to check",
                                l.due ? `. Due ${fmtShort(l.due)}` : "",
                                ". For ",
                                lessonGroups(l).join(", "))),
                        React.createElement("button", { className: "btn ghost sm", "aria-expanded": hwOpen === l.id, onClick: () => setHwOpen(hwOpen === l.id ? null : l.id) }, hwOpen === l.id ? "Close" : "Check")),
                    hwOpen === l.id && React.createElement(HomeworkCheck, { lesson: l, people: people, hw: hw, voiceList: voiceList, flash: flash })))))) : React.createElement("p", { className: "hint" }, "All the homework is checked.")));
        const winners = tortFor ? people.filter((r) => freeOwed(tortFor(r)).length) : [];
        if (mode === "free")
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go("home") },
                    React.createElement(Icon, { name: "left" }),
                    "Today"),
                React.createElement("h2", { className: "h today-title" }, "Free Classes Won"),
                React.createElement("p", { className: "hint" }, winners.length ? "They grew their tortoise into a Queen. Give the class without logging it, so it doesn't use up their pack." : "Every free class has been given."),
                winners.map((r) => React.createElement("div", { className: "tort", key: r.id },
                    React.createElement("button", { className: "row-main link-like", onClick: () => onFile(r.id) },
                        React.createElement("span", { className: "row-title" }, r.name)),
                    React.createElement(FreeClass, { r: r, flash: flash })))));
        if (mode === "pay")
            return (React.createElement("section", null,
                React.createElement("button", { className: "back-link", onClick: () => go("home") },
                    React.createElement(Icon, { name: "left" }),
                    "Today"),
                React.createElement("h2", { className: "h today-title" }, "Still to pay"),
                toPay.length > 0 ? (React.createElement("div", { className: "today-block" },
                    React.createElement("ul", { className: "msg-rows" }, toPay.map((r) => (React.createElement("li", { key: r.id },
                        React.createElement("button", { className: "row-main link-like", onClick: () => onFile(r.id, "pay") },
                            React.createElement("span", { className: "row-title" }, r.name),
                            React.createElement("span", { className: "row-sub" }, owedText(r))),
                        r.phone ? React.createElement(WaButton, { phone: r.phone, text: reminderText(r, pay), ghost: true }, "Remind") : React.createElement(CopyButton, { text: reminderText(r, pay), label: `Copy a reminder for ${r.name}`, caption: "Copy" }))))))) : React.createElement("p", { className: "hint" }, "Everyone has paid.")));
        const newSignups = signups.filter((x) => !x.done).length;
        const jobs = [
            winners.length > 0 && { id: "free", pic: "🎁", label: "Free classes won", n: winners.length },
            newSignups > 0 && { id: "signups", pic: "🙋", label: "Sign-ups and messages", n: newSignups },
            unlogged.length > 0 && { id: "log", pic: "📝", label: "Classes to log", n: unlogged.length },
            newVoice > 0 && { id: "answers", pic: "🎧", label: "New answers", n: newVoice },
            hwWaiting.length > 0 && { id: "homework", pic: "📚", label: "Homework to check", n: hwWaiting.length },
            toPay.length > 0 && { id: "pay", pic: "💰", label: "Still to pay", n: toPay.length },
            { id: "messages", pic: "💬", label: "Message families" },
        ].filter(Boolean);
        const JOB_TINT = { free: 3, signups: 1, log: 5, answers: 4, homework: 0, pay: 3, messages: 2 };
        return (React.createElement("section", null,
            React.createElement("h2", { className: "h today-title" }, "Today"),
            React.createElement("p", { className: "muted today-date" }, longDate(today)),
            React.createElement("div", { className: "today-block" }, todays.length ? todays.map(classCard) : React.createElement("p", { className: "hint" }, "No classes today.")),
            tomorrows.length > 0 && (React.createElement("div", { className: "today-block" },
                React.createElement("h3", { className: "today-h" }, "Tomorrow"),
                tomorrows.map(classCard))),
            !todays.length && !tomorrows.length && (() => {
                const nx = upcomingClasses(schedule, changes, new Date(), 14)[0];
                return nx ? React.createElement("p", { className: "hint" },
                    "Next class: ",
                    nx.s.group,
                    ", ",
                    longDate(nx.date),
                    " at ",
                    pad(nx.at.getHours()),
                    ":",
                    pad(nx.at.getMinutes()),
                    ".") : null;
            })(),
            React.createElement("div", { className: "today-block" },
                React.createElement("h3", { className: "today-h" }, "To do"),
                React.createElement("ul", { className: "jobs" }, jobs.map((j) => (React.createElement("li", { key: j.id },
                    React.createElement("button", { className: "job " + tint(JOB_TINT[j.id]), onClick: () => (j.id === "answers" ? onGo("lessons", { lessons: { mode: "voice" } }) : go(j.id)) },
                        React.createElement("span", { className: "job-pic", "aria-hidden": "true" }, j.pic),
                        React.createElement("span", { className: "job-label" }, j.label),
                        j.n > 0 && React.createElement("span", { className: "job-n" }, j.n)))))))));
    }
    function useContent(on) {
        const [state, setState] = useState({ content: null, error: false });
        useEffect(() => {
            if (!on)
                return undefined;
            let un = () => { };
            try {
                un = FB.db.doc("site/content").onSnapshot((s) => setState({ content: normalize(s.exists ? s.data() : {}), error: false }), () => setState((x) => (Object.assign(Object.assign({}, x), { error: true }))));
            }
            catch (e) {
                setState((x) => (Object.assign(Object.assign({}, x), { error: true })));
            }
            return () => un();
        }, [on]);
        return state;
    }
    /* A real student record always has an id and a name. A record with neither is a leftover (only "classes left / paid"),
       from a status written just as a student was removed or given a new code: it is kept out of the list and cleaned up. */
    const isStudentRecord = (d) => !!d && typeof d.id === "string" && !!d.id && typeof d.name === "string";
    function useRoster(on) {
        const [state, setState] = useState({ roster: [], leftovers: [], ready: false, synced: false });
        useEffect(() => {
            if (!on) {
                setState({ roster: [], leftovers: [], ready: false, synced: false });
                return undefined;
            }
            let un = () => { };
            try {
                un = FB.db.collection("students").onSnapshot({ includeMetadataChanges: true }, (qs) => {
                    const all = qs.docs.map((d) => (Object.assign(Object.assign({}, d.data()), { code: d.id })));
                    setState({ roster: all.filter(isStudentRecord), leftovers: all.filter((x) => !isStudentRecord(x) && !x.id && !x.name).map((x) => x.code), ready: true, synced: !qs.metadata.fromCache });
                }, () => setState((x) => (Object.assign(Object.assign({}, x), { ready: true }))));
            }
            catch (e) {
                setState((x) => (Object.assign(Object.assign({}, x), { ready: true })));
            }
            return () => un();
        }, [on]);
        return state;
    }
    /* The teacher's full lists (see SPLIT_KEYS). exists stays null until the server has answered. */
    function useFullLists(db, userId) {
        const path = db && userId ? "data/users/" + userId + "/site" : "";
        const [state, setState] = useState({ exists: null, full: null, synced: false });
        const cur = useRef(null);
        useEffect(() => {
            cur.current = null;
            setState({ exists: null, full: null, synced: false });
            if (!path)
                return undefined;
            let un = () => { };
            try {
                un = db.doc(path).onSnapshot({ includeMetadataChanges: true }, (s) => {
                    if (s.exists) {
                        cur.current = pickSplit(s.data());
                        setState({ exists: true, full: cur.current, synced: !s.metadata.fromCache });
                    }
                    else if (!s.metadata.fromCache) {
                        cur.current = null;
                        setState({ exists: false, full: null, synced: true });
                    }
                }, () => { });
            }
            catch (e) { /* unavailable */ }
            return () => un();
        }, [path]);
        return Object.assign({ path, cur }, state);
    }
    function useStudentDoc(code) {
        const [state, setState] = useState({ code: null, doc: undefined });
        useEffect(() => {
            if (!code || !FB) {
                setState({ code, doc: null });
                return undefined;
            }
            setState({ code, doc: undefined });
            let un = () => { };
            try {
                un = FB.db.doc("students/" + code).onSnapshot((s) => setState({ code, doc: s.exists && isStudentRecord(s.data()) ? Object.assign(Object.assign({}, s.data()), { code }) : null }), () => setState({ code, doc: null }));
            }
            catch (e) {
                setState({ code, doc: null });
            }
            return () => un();
        }, [code]);
        return state.code === code ? state.doc : undefined;
    }
    function Notice({ text }) {
        return (React.createElement("div", { className: "welcome" },
            React.createElement("div", { className: "panel rings welcome-page" },
                React.createElement("h1", { className: "welcome-title" }, "Bright Minds"),
                React.createElement("p", { className: "welcome-sub" }, text))));
    }
    const NOTIFY_OPENS = ["homework", "answers", "signups", "games"];
    /* ---------- app ---------- */
    function App() {
        const [role, setRole] = useState(() => ls.get("bm:role"));
        const [me, setMe] = useState(() => ls.get("bm:me"));
        const [done, setDone] = useState(() => ls.get("bm:done", {}) || {});
        const [lang, setLang] = useState(() => ls.get("bm:lang") || (/^fr/i.test(navigator.language || "") ? "fr" : "en"));
        const [user, setUser] = useState(undefined);
        const [joinView, setJoinView] = useState(() => (window.location.hash || "") === "#join");
        const [installView, setInstallView] = useState(() => (window.location.hash || "") === "#install");
        const [installHidden, setInstallHidden] = useState(() => !!ls.get("bm:installHidden"));
        const [tab, setTab] = useState(null);
        const [jump, setJump] = useState(null); // where a link from Today or a student's page opens another tab
        const [fileOf, setFileOf] = useState(null); // the student whose page is open
        const [filePart, setFilePart] = useState("classes"); // and the part of it to open first
        const [stuMode, setStuMode] = useState("list"); // Students: list, turtles, pay or set
        const backY = useRef(0);
        const [bizOpen, setBizOpen] = useState(false); // Business is its own section, opened from the header
        const [signupStart, setSignupStart] = useState(null); // the trial's sign-up page opens on the level test when asked
        const [openDeck, setOpenDeck] = useState(null);
        const [toast, setToast] = useState("");
        const toastTimer = useRef(null);
        const canTeach = isTeacherUser(user);
        const isTeacher = role === "teacher" && canTeach;
        const db = canTeach ? FB.db : null;
        const userId = canTeach ? user.uid : null;
        const thisMonth = monthKey(new Date());
        const { content, error } = useContent(!!FB);
        const fullH = useFullLists(isTeacher ? db : null, userId);
        const rosterH = useRoster(isTeacher);
        const studentRec = useStudentDoc(!isTeacher && me && me.id !== "guest" ? me.code : null);
        const records = useRecords(isTeacher ? db : null, userId);
        const attToday = records.forMonth(thisMonth);
        const plansH = usePlans(isTeacher ? db : null, userId);
        const hwSaved = useHomeworkChecks(isTeacher ? db : null, userId);
        const moneyNow = useMoney(isTeacher ? db : null, userId, thisMonth);
        const bizH = useBiz(isTeacher ? db : null, userId);
        const progressAll = useCollectionMap("progress", isTeacher, "updated");
        const rewardsBy = useMemo(() => Object.fromEntries(Object.entries(progressAll.map).map(([sid, d]) => [sid, rewardsOf(d)])), [progressAll.map]);
        const tortAll = useCollectionMap("tort", isTeacher);
        const signupAll = useCollectionMap("signups", isTeacher);
        const signups = useMemo(() => Object.values(signupAll.map), [signupAll.map]);
        const tortFor = useMemo(() => (isTeacher ? (r) => { const d = tortAll.map[r.code] || {}; const x = { days: arr(d.days), sent: arr(d.sent), vocab: arr(d.vocab) }, prog = progressAll.map[r.id]; return Object.assign(Object.assign({}, tortScore(x, prog)), { before: tortScore(x, prog, lastMonth(tortMonth())), free: (prog && prog.free) || {} }); } : null), [isTeacher, tortAll.map, progressAll.map]);
        const voiceAll = useCollectionMap("voice", isTeacher);
        const answersAll = useCollectionMap("answers", isTeacher);
        /* what students handed in: voice notes and written answers together */
        const handIns = useMemo(() => [
            ...Object.values(voiceAll.map).map((v) => (Object.assign(Object.assign({}, v), { kind: "voice" }))),
            ...Object.values(answersAll.map).map((v) => (Object.assign(Object.assign({}, v), { kind: "text" }))),
        ], [voiceAll.map, answersAll.map]);
        const handInMap = useMemo(() => Object.fromEntries(handIns.map((v) => [v.kind + ":" + v.id, v])), [handIns]);
        const [voiceSent, setVoiceSent] = useState(() => ls.get("bm:voice", {}) || {});
        const [writtenSent, setWrittenSent] = useState(() => ls.get("bm:written", {}) || {});
        const flash = (msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 3200); };
        const saveFail = () => flash("That didn't save. Check your connection and try again.");
        useEffect(() => {
            if (!FB) {
                setUser(null);
                return undefined;
            }
            FB.auth.getRedirectResult().catch(() => { });
            return FB.auth.onAuthStateChanged((u) => { checkTeacher(u).then(() => setUser(u || null), () => setUser(u || null)); });
        }, []);
        /* brightmindsci.github.io/#essai (or #try) opens the free trial straight away, for links in ads.
           A student who already has a code, or the teacher, keeps their own view. */
        /* a tap on a notification opens Homework, Answers or Sign-ups */
        useEffect(() => {
            const go = (what) => {
                if ((ls.get("bm:role") === "teacher") !== (what !== "homework"))
                    return;
                if (what === "signups") {
                    setFileOf(null);
                    setBizOpen(false);
                    setJump({ today: "signups", at: Date.now() });
                    setTab("today");
                    window.scrollTo(0, 0);
                    return;
                }
                if (what === "answers") {
                    setFileOf(null);
                    setBizOpen(false);
                    setJump({ lessons: { mode: "voice" }, at: Date.now() });
                    setTab("lessons");
                }
                else if (what === "games") {
                    setFileOf(null);
                    setBizOpen(false);
                    setJump({ lessons: { mode: "lessons" }, at: Date.now() });
                    setTab("lessons");
                }
                else
                    setTab("homework");
                window.scrollTo(0, 0);
            };
            const hash = window.location.hash.slice(1);
            if (NOTIFY_OPENS.includes(hash)) {
                try {
                    history.replaceState(null, "", window.location.pathname + window.location.search);
                }
                catch (e) { /* ignore */ }
                go(hash);
            }
            const onMsg = (e) => { if (e.data && NOTIFY_OPENS.includes(e.data.open))
                go(e.data.open); };
            if (!navigator.serviceWorker)
                return undefined;
            navigator.serviceWorker.addEventListener("message", onMsg);
            return () => navigator.serviceWorker.removeEventListener("message", onMsg);
        }, []);
        const openTrialFromLink = () => {
            const h = (window.location.hash || "").toLowerCase();
            if (h !== "#essai" && h !== "#try")
                return;
            try {
                history.replaceState(null, "", window.location.pathname + window.location.search);
            }
            catch (e) { /* ignore */ }
            if (ls.get("bm:role") === "teacher")
                return;
            const cur = ls.get("bm:me");
            if (cur && cur.id !== "guest")
                return;
            if (h === "#essai" && !ls.get("bm:lang"))
                setLang("fr"); // the French ads use #essai; #try follows the phone
            setMe(GUEST);
            ls.set("bm:me", GUEST);
            setRole("student");
            ls.set("bm:role", "student");
            setTab("discover");
        };
        useEffect(() => { openTrialFromLink(); }, []);
        useEffect(() => {
            const onHash = () => { openTrialFromLink(); const h = window.location.hash || ""; setJoinView(h === "#join"); setInstallView(h === "#install"); };
            window.addEventListener("hashchange", onHash);
            return () => window.removeEventListener("hashchange", onHash);
        }, []);
        useEffect(() => {
            if (user === undefined)
                return;
            if (canTeach && role == null) {
                setRole("teacher");
                ls.set("bm:role", "teacher");
            }
            if (!canTeach && role === "teacher") {
                setRole(null);
                ls.del("bm:role");
            }
        }, [user, role]);
        // Keep each student's "classes left" and "paid" up to date from your private records.
        const showStatus = content ? content.settings.showStatus : true;
        const wanted = useMemo(() => (isTeacher && rosterH.ready && moneyNow.ready && records.ready && progressAll.ready && !moneyNow.failed
            ? (showStatus ? computeStatuses(rosterH.roster, moneyNow.fees, records.payments, records.taken, rewardsBy) : {}) : null), [isTeacher, showStatus, rosterH.ready, rosterH.roster, moneyNow.ready, moneyNow.failed, moneyNow.fees, records.ready, records.payments, records.taken, progressAll.ready, rewardsBy]);
        useEffect(() => {
            if (!wanted)
                return;
            rosterH.roster.forEach((r) => {
                const w = wanted[r.id] || null;
                const cur = r.st ? { k: r.st.k, m: r.st.m, left: r.st.left, total: r.st.total, pay: r.st.pay, fin: r.st.fin, off: r.st.off, owed: r.st.owed } : null;
                if (stable(cur) === stable(w))
                    return;
                /* update, not set: if the student was just removed or got a new code, this fails quietly instead of bringing back an empty record */
                FB.db.doc("students/" + r.code).update({ st: w ? Object.assign(Object.assign({}, w), { at: todayISO() }) : null }).catch(() => { });
            });
        }, [wanted]);
        /* clear away leftover records from before this fix */
        useEffect(() => {
            if (!isTeacher || !rosterH.leftovers.length)
                return;
            const batch = FB.db.batch();
            rosterH.leftovers.forEach((code) => batch.delete(FB.db.doc("students/" + code)));
            batch.commit().catch(() => { });
        }, [isTeacher, rosterH.leftovers.join(",")]);
        /* what this person sees: the teacher's full lists, or the public ones plus the student's own */
        const view = useMemo(() => {
            if (!content)
                return null;
            if (isTeacher)
                return fullH.full ? Object.assign(Object.assign({}, content), fullH.full) : content;
            return withMine(content, me && me.id !== "guest" && studentRec ? studentRec.mine : null);
        }, [content, isTeacher, fullH.full, me, studentRec]);
        const publicGroups = useMemo(() => publicGroupsOf(rosterH.roster, content && content.join), [rosterH.roster, content && content.join]);
        const saveContent = (key) => (value) => {
            const pub = FB.db.doc("site/content");
            const updated = new Date().toISOString();
            if (!SPLIT_KEYS.includes(key)) {
                pub.set({ [key]: value, updated }, { mergeFields: [key, "updated"] }).catch(saveFail);
                return;
            }
            if (!fullH.cur.current) {
                flash("Still opening your lists. Try again in a moment.");
                return false;
            }
            const told = key === "lessons" && content.settings.push ? newHomework(arr(fullH.cur.current.lessons), value) : [];
            const full = Object.assign(Object.assign({}, fullH.cur.current), { [key]: value });
            fullH.cur.current = full;
            const batch = FB.db.batch();
            batch.set(FB.db.doc(fullH.path), { [key]: value, updated }, { mergeFields: [key, "updated"] });
            batch.set(pub, Object.assign(Object.assign({}, publicPart(full, publicGroups)), { updated }), { mergeFields: [...SPLIT_KEYS, "updated"] });
            batch.commit().then(() => (told.length ? notifyHomework(userId, told, rosterH.roster) : null)).then((n) => { if (n)
                flash(`Homework saved. Notification sent to ${n} student${n > 1 ? "s" : ""}.`); }, (e) => { if (e && e.code)
                saveFail();
            else
                flash("Homework saved, but the notification didn't go out."); });
        };
        const [copyTry, setCopyTry] = useState(0);
        /* first time only: copy the lists as they are now into the private record, then trim the public one */
        useEffect(() => {
            if (!isTeacher || fullH.exists !== false || !rosterH.synced)
                return undefined;
            let timer;
            const priv = FB.db.doc(fullH.path), pub = FB.db.doc("site/content");
            FB.db.runTransaction(async (tx) => {
                const [p, c] = [await tx.get(priv), await tx.get(pub)];
                if (p.exists || !c.exists) {
                    if (!p.exists)
                        tx.set(priv, pickSplit({}));
                    return;
                }
                const full = pickSplit(c.data()), updated = new Date().toISOString();
                tx.set(priv, Object.assign(Object.assign({}, full), { updated }));
                tx.set(pub, Object.assign(Object.assign({}, publicPart(full, publicGroupsOf(rosterH.roster, c.data().join))), { updated }), { mergeFields: [...SPLIT_KEYS, "updated"] });
            }).catch(() => { timer = setTimeout(() => setCopyTry((n) => n + 1), 5000); });
            return () => clearTimeout(timer);
        }, [isTeacher, fullH.exists, rosterH.synced, copyTry]);
        /* keep the public lists and each one-to-one student's own lists in step with the full ones */
        useEffect(() => {
            if (!isTeacher || !fullH.full || !fullH.synced || !content || !rosterH.synced)
                return;
            const part = publicPart(fullH.full, publicGroups);
            if (stable(pickSplit(content)) !== stable(part))
                FB.db.doc("site/content").set(Object.assign(Object.assign({}, part), { updated: new Date().toISOString() }), { mergeFields: [...SPLIT_KEYS, "updated"] }).catch(() => { });
            rosterH.roster.forEach((r) => {
                const mine = minePart(fullH.full, publicGroups, r);
                if (stable(r.mine || null) !== stable(mine))
                    FB.db.doc("students/" + r.code).update({ mine }).catch(() => { });
            });
        }, [isTeacher, fullH.full, fullH.synced, content, publicGroups, rosterH.synced, rosterH.roster]);
        const saveRoster = (next) => { saveRosterDocs(rosterH.roster, next).catch(saveFail); };
        const roster = rosterH.roster;
        /* the public group counts (for "places libres") leave out one-to-one students, whose groups are their names */
        const pubCounts = content && content.groupCounts;
        useEffect(() => {
            if (!isTeacher || !rosterH.ready || !content || !FB)
                return;
            const want = groupCountsOf(roster);
            if (stable(pubCounts || {}) !== stable(want))
                saveContent("groupCounts")(want);
        }, [isTeacher, rosterH.ready, roster, !!content, pubCounts]);
        /* groups come from students and from class times, so a new group can be set up before anyone joins it */
        const groups = useMemo(() => {
            const s = [...new Set([...roster.map((r) => r.group), ...arr(view && view.schedule).map((c) => c && c.group)].filter((g) => g && g !== EVERYONE))].sort();
            return [EVERYONE, ...s];
        }, [roster, view && view.schedule]);
        const solo = useMemo(() => soloSet(roster, groups), [roster, groups]);
        /* students with their private WhatsApp number and message language, for the teacher's messages */
        const people = useMemo(() => roster.map((r) => {
            const f = moneyNow.fees[r.id] || {};
            return Object.assign(Object.assign({}, r), { phone: f.phone || "", lang: f.lang === "fr" ? "fr" : "en" });
        }).sort((x, y) => String(x.name).localeCompare(String(y.name))), [roster, moneyNow.fees]);
        /* homework games: how many each kid has won, from their tortoise's record; finished ones are kept with the checked homework */
        const hwGames = useMemo(() => {
            const checks = Object.assign({}, hwSaved.checks), fresh = [];
            if (isTeacher)
                arr(view && view.lessons).filter((l) => l.play).forEach((l) => roster.filter((r) => givenTo(l, r) && playFor(l, r)).forEach((r) => {
                    const key = "g:" + r.id, s = playState(l, tortAll.map[r.code]), kept = (hwSaved.checks[l.id] || {})[key] === "all" || hwSaved.wasKept(l.id, key);
                    if (s.done && !kept)
                        fresh.push([l.id, key]);
                    checks[l.id] = Object.assign(Object.assign({}, checks[l.id]), { [key]: kept ? s.need : s.got });
                }));
            return { checks, fresh };
        }, [isTeacher, hwSaved.checks, view && view.lessons, roster, tortAll.map]);
        useEffect(() => { if (hwSaved.on && hwSaved.ready && hwGames.fresh.length)
            hwSaved.keep(hwGames.fresh).catch(() => { }); }, [hwSaved.on, hwSaved.ready, hwGames]);
        const hwChecks = Object.assign(Object.assign({}, hwSaved), { checks: hwGames.checks });
        const goTab = (id, extra = null) => { setFileOf(null); setStuMode("list"); setBizOpen(false); setSignupStart(null); setJump(extra); setTab(id); window.scrollTo(0, 0); };
        const openFile = (id, part = "classes") => { backY.current = window.scrollY; setBizOpen(false); setFilePart(part); setFileOf(id); window.scrollTo(0, 0); };
        const closeFile = () => { setFileOf(null); const y = current === "students" ? backY.current : 0; requestAnimationFrame(() => window.scrollTo(0, y)); };
        const openBusiness = () => { setFileOf(null); setBizOpen(true); window.scrollTo(0, 0); };
        const meR = !me ? null : me.id === "guest" ? GUEST : studentRec || null;
        const progDoc = useProgressDoc(!isTeacher && meR && meR.id !== "guest" ? meR.id : null);
        tortWho = !isTeacher && meR ? meR.id : null;
        useTortSync(!isTeacher && meR && meR.id !== "guest" ? meR.id : null, me && me.code);
        const addVoiceSent = (lessonId, x) => {
            tortDid("sent", lessonId);
            const next = Object.assign(Object.assign({}, voiceSent), { [lessonId]: [...arr(voiceSent[lessonId]), x].slice(-5) });
            setVoiceSent(next);
            ls.set("bm:voice", next);
        };
        const addWritten = (lessonId, x) => {
            tortDid("sent", lessonId);
            const next = Object.assign(Object.assign({}, writtenSent), { [lessonId]: [...arr(writtenSent[lessonId]), x].slice(-5) });
            setWrittenSent(next);
            ls.set("bm:written", next);
        };
        const toggleLang = () => { const next = lang === "fr" ? "en" : "fr"; setLang(next); ls.set("bm:lang", next); };
        const toggleDone = (lessonId) => {
            const next = Object.assign({}, done);
            if (next[lessonId])
                delete next[lessonId];
            else
                next[lessonId] = todayISO();
            setDone(next);
            ls.set("bm:done", next);
        };
        const chooseStudent = (s) => {
            const m = s ? { id: s.id, name: s.name, group: s.group, code: s.code } : GUEST;
            setMe(m);
            ls.set("bm:me", m);
            setRole("student");
            ls.set("bm:role", "student");
            setTab(s ? "words" : "discover");
            window.scrollTo(0, 0);
        };
        const toTeacher = () => { setRole("teacher"); ls.set("bm:role", "teacher"); setTab("today"); setFileOf(null); setJump(null); window.scrollTo(0, 0); };
        const toStudentView = () => { setRole("student"); ls.set("bm:role", "student"); setTab(null); };
        const switchStudent = () => { setMe(null); ls.del("bm:me"); setTab(null); };
        const signIn = async () => {
            try {
                await teacherSignIn();
                if (await checkTeacher(FB.auth.currentUser))
                    toTeacher();
            }
            catch (e) {
                flash("Sign-in didn't work. Check your connection and try again.");
            }
        };
        const signOut = () => { FB.auth.signOut().catch(() => { }); setRole(null); ls.del("bm:role"); setTab(null); };
        const uiLang = isTeacher ? "en" : lang;
        const T = (k) => STR[uiLang][k];
        const tabs = isTeacher
            ? [{ id: "today", label: "Today", icon: "sun" }, { id: "classes", label: "Classes", icon: "calendar" }, { id: "lessons", label: "Homework", icon: "clipboard" }, { id: "students", label: "Students", icon: "users" }]
            : [{ id: "words", label: T("tabWords"), icon: "book" }, { id: "homework", label: T("tabHomework"), icon: "clipboard" },
                ...(me && me.id === "guest"
                    ? [{ id: "signup", label: T("tabSignup"), icon: "pencil" }]
                    : [{ id: "progress", label: T("tabProgress"), icon: "award" }, { id: "classes", label: T("tabClasses"), icon: "calendar" }, { id: "pay", label: T("tabPay"), icon: "wallet" }])];
        if (!isTeacher && me && me.id === "guest")
            tabs.unshift({ id: "discover", label: T("tabDiscover"), icon: "home" });
        const current = tabs.some((t) => t.id === tab) ? tab : tabs[0].id;
        if (!FB)
            return React.createElement(Notice, { text: CONFIGURED ? "Bright Minds could not load. Check your internet connection, then open the page again." : "This app isn't connected to its database yet." });
        if (role === "teacher" && user === undefined)
            return React.createElement("p", { className: "boot", role: "status" }, "Opening Bright Minds...");
        if (installView) {
            const closeInstall = () => {
                setInstallView(false);
                try {
                    history.replaceState(null, "", window.location.pathname + window.location.search);
                }
                catch (e) {
                    window.location.hash = "";
                }
                window.scrollTo(0, 0);
            };
            return React.createElement(LangCtx.Provider, { value: lang },
                React.createElement(InstallPage, { onBack: closeInstall, onLang: toggleLang }));
        }
        if (!content)
            return error ? React.createElement(Notice, { text: STR[lang].offline }) : React.createElement("p", { className: "boot", role: "status" }, STR[lang].opening);
        if (!isTeacher && me && me.id !== "guest" && studentRec === undefined)
            return React.createElement("p", { className: "boot", role: "status" }, STR[lang].opening);
        const trialOn = !isTeacher && !!meR && meR.id === "guest";
        const openJoin = () => { setJoinView(true); window.scrollTo(0, 0); };
        if (!isTeacher && (!meR || joinView)) {
            return (React.createElement(LangCtx.Provider, { value: lang },
                joinView
                    ? React.createElement(JoinPage, { backLabel: trialOn ? STR[lang].trialBack : "", join: view.join, pay: view.pay, schedule: view.schedule, counts: view.groupCounts, onBack: () => { setJoinView(false); if (window.location.hash === "#join") {
                            try {
                                history.replaceState(null, "", window.location.pathname + window.location.search);
                            }
                            catch (e) { /* ignore */ }
                        } }, onLang: toggleLang })
                    : React.createElement(Welcome, { canTeach: canTeach, signedIn: !!user, notTeacher: user && !canTeach ? user.email || "This account" : "", onStudent: chooseStudent, onTeacher: toTeacher, onSignIn: signIn, onSignOut: signOut, onLang: toggleLang, onJoin: () => { setJoinView(true); window.scrollTo(0, 0); } }),
                toast && React.createElement("div", { className: "dock" },
                    React.createElement("div", { className: "toast", role: "status" }, toast))));
        }
        let screen;
        const fileR = isTeacher && fileOf ? people.find((r) => r.id === fileOf) : null;
        const bizOn = isTeacher && bizOpen && !fileR;
        if (bizOn) {
            screen = (React.createElement(BusinessTeacher, { notify: React.createElement(NotifySetup, { userId: userId, user: user, settings: content.settings, saveSettings: saveContent("settings"), flash: flash }), bizH: bizH, db: db, userId: userId, flash: flash, pay: view.pay, downloads: downloads, onBack: () => { setBizOpen(false); window.scrollTo(0, 0); }, roster: roster, schedule: view.schedule, changes: view.changes, join: view.join, saveJoin: saveContent("join"), groups: groups }));
        }
        else if (fileR) {
            screen = (React.createElement(StudentFile, { key: fileR.id + filePart, r: fileR, start: filePart, roster: roster, saveRoster: saveRoster, schedule: view.schedule, changes: view.changes, places: bizH.biz.places, lessons: view.lessons, decks: view.decks, plans: plansH.on ? plansH.plans : {}, progress: progressAll.map[fileR.id], voiceList: handIns, hw: hwChecks, downloads: downloads, teacherName: bizH.biz.teacher.name || view.pay.accountName, money: Object.assign(Object.assign({}, moneyNow), { rewards: rewardsBy }), records: records, flash: flash, onBack: closeFile, onGo: goTab, vocabOff: content.settings.vocabOff }));
        }
        else if (isTeacher) {
            if (current === "today")
                screen = (React.createElement(React.Fragment, null,
                    React.createElement(RulesUpdate, { user: user, flash: flash }),
                    React.createElement(TodayTeacher, { key: jump && jump.today ? "today-" + (jump.at || "") : "today", start: jump && jump.today, signups: signups, people: people, groups: groups, view: view, records: records, plansH: plansH, hw: hwChecks, voiceList: handIns, money: Object.assign(Object.assign({}, moneyNow), { rewards: rewardsBy }), pay: view.pay, db: db, userId: userId, flash: flash, onFile: openFile, onGo: goTab })));
            else if (current === "classes")
                screen = (React.createElement(React.Fragment, null,
                    React.createElement(NoticesTeacher, { notices: view.notices, groups: groups, saveNotices: saveContent("notices"), flash: flash }),
                    React.createElement(Classes, { schedule: view.schedule, changes: view.changes, saveChanges: saveContent("changes"), notices: view.notices, saveNotices: saveContent("notices"), isTeacher: true, groups: groups, saveSchedule: saveContent("schedule"), flash: flash, roster: people, att: attToday, lessons: view.lessons })));
            else if (current === "lessons")
                screen = React.createElement(LessonsTeacher, { key: jump ? JSON.stringify(jump) : "lessons", start: jump && jump.lessons, lessons: view.lessons, groups: groups, saveLessons: saveContent("lessons"), flash: flash, db: db, userId: userId, roster: roster, people: people, voiceNotes: handInMap, progressMap: progressAll.map, plansH: plansH, hw: hwChecks, openDeck: openDeck, setOpenDeck: setOpenDeck, saveRoster: saveRoster, settings: content.settings, saveSettings: saveContent("settings") });
            else
                screen = (React.createElement(React.Fragment, null,
                    signups.length > 0 && React.createElement("button", { className: "btn ghost sm signups-link", onClick: () => goTab("today", { today: "signups", at: Date.now() }) },
                        "\uD83D\uDE4B Sign-ups and messages (",
                        signups.length,
                        ")"),
                    React.createElement(StudentsTeacher, { roster: roster, saveRoster: saveRoster, pay: view.pay, savePay: saveContent("pay"), settings: view.settings, saveSettings: saveContent("settings"), schedule: view.schedule, changes: view.changes, places: bizH.biz.places, money: Object.assign(Object.assign({}, moneyNow), { rewards: rewardsBy }), records: records, flash: flash, mode: stuMode, setMode: setStuMode, onFile: openFile })));
        }
        else {
            const st = view.settings.showStatus ? meR.st : null;
            if (trialOn) {
                const goTrial = (id, start = null) => { setSignupStart(start); setTab(id); window.scrollTo(0, 0); };
                if (current === "discover")
                    screen = React.createElement(TrialDiscover, { join: view.join, pay: view.pay, schedule: view.schedule, counts: view.groupCounts, onTab: (id) => goTrial(id), onSignup: () => goTrial("signup"), onTest: () => goTrial("signup", "test"), onAsk: () => goTrial("signup", "ask") });
                else if (current === "words")
                    screen = React.createElement(WordsStudent, { me: meR });
                else if (current === "homework")
                    screen = React.createElement(HomeworkStudent, { lessons: [trialLesson(lang), ...view.lessons], me: meR, done: done, onToggle: toggleDone, prog: null });
                else
                    screen = React.createElement(TrialSignup, { key: signupStart || "form", start: signupStart, onTestDone: canTeach ? null : countTest, join: view.join, pay: view.pay, schedule: view.schedule, counts: view.groupCounts });
            }
            else if (current === "words")
                screen = React.createElement(WordsStudent, { me: meR, prog: progDoc, off: content.settings.vocabOff });
            else if (current === "homework")
                screen = React.createElement(HomeworkStudent, { lessons: view.lessons, me: meR, st: st, done: done, onToggle: toggleDone, prog: progDoc, voiceSent: voiceSent, onVoiceSent: addVoiceSent, written: writtenSent, onWritten: addWritten });
            else if (current === "progress")
                screen = React.createElement(ProgressStudent, { me: meR, prog: progDoc });
            else if (current === "pay")
                screen = React.createElement(PayStudent, { pay: view.pay, me: meR, st: st });
            else
                screen = React.createElement(Classes, { schedule: view.schedule, changes: view.changes, me: meR, st: st, updated: st && st.at ? st.at : null });
        }
        const today = todayISO();
        const voiceNew = isTeacher ? handIns.filter((v) => !v.heard).length : 0;
        const hwCount = isTeacher ? 0 : (trialOn ? [trialLesson(lang), ...view.lessons] : view.lessons).filter((l) => l.homework && givenTo(l, meR) && !(l.onlyPlay && playState(l, tortOf(meR.id)).done) && !done[l.id] && (!l.due || l.due >= today)).length;
        const fresh = isTeacher && rosterH.ready && roster.length === 0 && !view.lessons.length && !view.schedule.length;
        return (React.createElement(TortCtx.Provider, { value: tortFor },
            React.createElement(SoloCtx.Provider, { value: solo },
                React.createElement(LangCtx.Provider, { value: uiLang },
                    React.createElement("div", { className: "shell" },
                        React.createElement("header", { className: "top" },
                            React.createElement("span", { className: "brand" }, "Bright Minds"),
                            React.createElement("div", { className: "who" }, isTeacher ? (React.createElement(TeacherHeaderActions, { bizOpen: bizOn, onBusiness: openBusiness, onStudentView: () => { setBizOpen(false); setFileOf(null); toStudentView(); }, onSignOut: () => { setBizOpen(false); setFileOf(null); signOut(); } })) : (React.createElement(React.Fragment, null,
                                meR.id === "guest" ? React.createElement("span", { className: "trial-chip" }, STR[lang].trialBadge) : React.createElement("span", null, meR.name),
                                React.createElement("button", { className: "link", onClick: toggleLang, "aria-label": STR[lang].otherLangName }, meR.id === "guest" ? (lang === "fr" ? "EN" : "FR") : STR[lang].otherLang),
                                React.createElement("button", { className: "link", onClick: switchStudent }, STR[lang].switchUser),
                                canTeach && React.createElement("button", { className: "link", onClick: toTeacher }, "Teacher view"),
                                React.createElement(ThemeButton, { lang: lang }))))),
                        React.createElement("main", null,
                            fresh && React.createElement("p", { className: "note" }, "Welcome to your own Bright Minds. To bring in everything from the Claude version, tap Business at the top, then Settings, and use Move in."),
                            trialOn && !["discover", "signup"].includes(current) && React.createElement(TrialBanner, { onAsk: () => { setSignupStart("ask"); setTab("signup"); window.scrollTo(0, 0); }, onJoin: () => { setSignupStart(null); setTab("signup"); window.scrollTo(0, 0); } }),
                            !isTeacher && !trialOn && !installHidden && current === tabs[0].id && React.createElement(InstallCard, { onHide: () => { setInstallHidden(true); ls.set("bm:installHidden", true); } }),
                            !isTeacher && !trialOn && content.settings.push && (current === tabs[0].id || current === "homework") && React.createElement(NotifyCard, { key: "notif-" + meR.id, me: Object.assign(Object.assign({}, meR), { code: meR.code || me.code }), always: current === "homework" }),
                            !isTeacher && React.createElement(StudentNotices, { notices: view.notices, me: meR }),
                            screen)),
                    !isTeacher && React.createElement(LeafPop, null),
                    React.createElement("div", { className: "dock" },
                        toast && React.createElement("div", { className: "toast", role: "status" }, toast),
                        React.createElement("nav", { className: "tabbar", "aria-label": "Sections" },
                            React.createElement("div", { className: "dock-in" }, tabs.map((t) => (React.createElement("button", { key: t.id, className: "tab", "aria-current": current === t.id && !fileR && !bizOn ? "page" : undefined, onClick: () => goTab(t.id) },
                                React.createElement(Icon, { name: t.icon, size: 22 }),
                                React.createElement("span", { className: "tab-label" }, t.label),
                                t.id === "homework" && hwCount > 0 && React.createElement("span", { className: "badge", "aria-label": `${hwCount}` }, hwCount),
                                t.id === "lessons" && voiceNew > 0 && React.createElement("span", { className: "badge", "aria-label": `${voiceNew} new answers` }, voiceNew)))))))))));
    }
    /* A phone keeps the home screen app open for days, so it stayed on an old version. On opening it, or coming back to it, this
       looks for a newer one: it loads by itself when nothing would be lost, otherwise a small bar offers it. */
    const AWAY_LONG = 5 * 60000;
    const typedIn = new Set();
    document.addEventListener("input", (e) => typedIn.add(e.target), true);
    const unsent = () => (micLive && micLive.state === "recording") || !!document.querySelector('audio[src^="blob:"]')
        || [...typedIn].some((x) => x.isConnected && (x.type === "file" || String(x.value || "").trim()));
    function NewVersion() {
        const [ready, setReady] = useState(false);
        useEffect(() => {
            const files = (html) => (html.match(/(app\.js|app\.css|courses\.json)\?v=\w+/g) || []).sort().join(" ");
            const mine = files([...document.querySelectorAll("script, link")].map((x) => x.outerHTML).join(" "));
            if (!mine.includes("app.js"))
                return undefined;
            let left = 0, last = 0, stop = false;
            const look = async (free) => {
                if (Date.now() - last < 20000)
                    return;
                last = Date.now();
                try {
                    const res = await fetch("./?fresh=" + last, { cache: "no-store" });
                    const now = res.ok ? files(await res.text()) : "";
                    if (stop || !now.includes("app.js") || now === mine)
                        return;
                    let tried = null;
                    try {
                        tried = sessionStorage.getItem("bm:tried");
                        sessionStorage.setItem("bm:tried", now);
                    }
                    catch (e) {
                        tried = now;
                    }
                    if (free && tried !== now && !document.hidden && !unsent())
                        window.location.reload();
                    else
                        setReady(true);
                }
                catch (e) { /* no internet: next time */ }
            };
            const seen = () => { if (document.hidden)
                left = Date.now();
            else
                look(left > 0 && Date.now() - left > AWAY_LONG); };
            look(true);
            document.addEventListener("visibilitychange", seen);
            const every = setInterval(() => { if (!document.hidden)
                look(false); }, 20 * 60000);
            return () => { stop = true; clearInterval(every); document.removeEventListener("visibilitychange", seen); };
        }, []);
        if (!ready)
            return null;
        const fr = (ls.get("bm:lang") || (/^fr/i.test(navigator.language || "") ? "fr" : "en")) === "fr";
        return (React.createElement("div", { className: "new-version", role: "status" },
            React.createElement("span", null, fr ? "Nouvelle version prête" : "New version ready"),
            React.createElement("button", { className: "btn sm", onClick: () => window.location.reload() }, fr ? "Mettre à jour" : "Update")));
    }
    ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(React.Fragment, null,
        React.createElement(App, null),
        React.createElement(NewVersion, null)));
})();
