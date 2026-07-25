// ======================================================
// Baby Editor
// ======================================================

const editor = document.getElementById("editor");

const settingsButton =
    document.getElementById("settingsButton");

const settings =
    document.getElementById("settings");

const language =
    document.getElementById("language");

const voice =
    document.getElementById("voice");

const size =
    document.getElementById("size");

const WORD_TYPE_ZH = "chinese";
const WORD_TYPE_LT = "latin";


// ------------------------------------------------------
// Language configuration
// ------------------------------------------------------

const languageSettings = {

    en: {
        speech: "en-CA",
        editor: "en"
    },

    fr: {
        speech: "fr-CA",
        editor: "fr"
    },

    zhBoth: {
        speech: "zh-CN",
        cantonese: "zh-HK",
        editor: "zh-Hans",
        mode: "both"
    },

    zhPinyin: {
        speech: "zh-CN",
        editor: "zh-Hans",
        mode: "pinyin"
    },


    zhCantonese: {
        speech: "zh-HK",
        editor: "zh-Hans",
        mode: "cantonese"
    }
};

let currentSpeechLanguage =
      localStorage.getItem("baby_language")
    || "en";

// ------------------------------------------------------
// Baby-friendly random word colors
// ------------------------------------------------------

const wordColors = [

    // Primary colors
    "#ff4d4d",   // red
    "#4285f4",   // blue
    "#34a853",   // green
    "#ffd23f",   // yellow

    // Pastels
    "#ffb3c6",   // pink
    "#bde0fe",   // light blue
    "#caffbf",   // mint
    "#fdffb6",   // pastel yellow
    "#ffc8dd",   // pastel pink
    "#d8b4fe",   // lavender
    "#a0c4ff",   // pastel blue
    "#ffadad"    // peach

];


// ------------------------------------------------------
// Deterministic word colors
// Same word = same color forever
// ------------------------------------------------------

function hashString(str) {

    let hash = 0;


    for (let i = 0; i < str.length; i++) {

        hash =
            str.charCodeAt(i) +
            ((hash << 5) - hash);

    }


    return Math.abs(hash);

}


function wordColor(word) {

    const normalized =
        word.toLowerCase().trim();

    const index =
        hashString(normalized) %
        wordColors.length;


    return wordColors[index];

}

// ------------------------------------------------------
// Initial settings
// ------------------------------------------------------

let savedLanguage =
    localStorage.getItem("baby_language");


if (!languageSettings[savedLanguage]) {
    savedLanguage = "en";
}


language.value =
    savedLanguage;


size.value =
    localStorage.getItem("baby_font_size") || 72;


editor.style.fontSize =
    size.value + "px";


editor.lang =
    languageSettings[savedLanguage].editor;


// ------------------------------------------------------
// Settings button
// ------------------------------------------------------

settingsButton.onclick = () => {

    settings.classList.toggle("hidden");

};


// ------------------------------------------------------
// Font size
// ------------------------------------------------------

size.oninput = () => {

    editor.style.fontSize =
        size.value + "px";

    localStorage.setItem(
        "baby_font_size",
        size.value
    );

};

// ------------------------------------------------------
// Color selected word without rebuilding editor HTML
// ------------------------------------------------------

function colorLastWord() {

    const selection = window.getSelection();

    if (!selection.rangeCount)
        return;


    const range = selection.getRangeAt(0);


    const text =
        editor.innerText.trim();


    const words =
        text.split(/\s+/);


    const lastWord =
        words[words.length - 1];


    if (!lastWord)
        return;


    // find last typed text node
    const walker =
        document.createTreeWalker(
            editor,
            NodeFilter.SHOW_TEXT
        );


    let node;
    let target = null;


    while (node = walker.nextNode()) {

        if (node.textContent.includes(lastWord)) {
            target = node;
        }

    }


    if (!target)
        return;


    const start =
        target.textContent.lastIndexOf(
            lastWord
        );


    const wordRange =
        document.createRange();


    wordRange.setStart(
        target,
        start
    );


    wordRange.setEnd(
        target,
        start + lastWord.length
    );


    const span = document.createElement("span");
    span.style.color = wordColor(lastWord);
    span.style.fontWeight = "900";


    wordRange.surroundContents(span);

}

// ------------------------------------------------------
// Language
// ------------------------------------------------------

language.onchange = () => {


    currentSpeechLanguage =
        language.value;


    localStorage.setItem(
        "baby_language",
        currentSpeechLanguage
    );


    const config =
        languageSettings[
            currentSpeechLanguage
        ];


    editor.lang =
        config.editor;


    populateVoiceList();

};


// ------------------------------------------------------
// Voice list
// ------------------------------------------------------

function populateVoiceList() {

    if (!window.BabyApps)
        return;


    const voices =
        BabyApps.getVoices();


    const config = languageSettings[language.value];
    const speechLang = config.speech;
    const previous =
        localStorage.getItem(
            "baby_voice"
        );


    voice.innerHTML = "";


    const matching =
        voices.filter(v =>
            v.lang.startsWith(
                speechLang.substring(0,2)
            )
        );


    matching.forEach(v => {

        const option =
            document.createElement("option");


        option.value =
            v.voiceURI;


        option.textContent =
            v.name;


        voice.appendChild(option);

    });


    if (matching.length) {

        const saved =
            matching.find(v =>
                v.voiceURI === previous
            );


        voice.value =
            saved
            ? saved.voiceURI
            : matching[0].voiceURI;


        localStorage.setItem(
            "baby_voice",
            voice.value
        );

    }

}


speechSynthesis.onvoiceschanged =
    populateVoiceList;


populateVoiceList();


// ------------------------------------------------------
// Voice selection
// ------------------------------------------------------

voice.onchange = () => {

    localStorage.setItem(
        "baby_voice",
        voice.value
    );

};


// ------------------------------------------------------
// Speech helper
// ------------------------------------------------------

let lastSpokenType = null;
function speak(text) {
    if (!text || !text.trim())
        return;
    const wordType = getWordType(text);
    if (wordType == WORD_TYPE_ZH && lastSpokenType != WORD_TYPE_ZH) {
      currentSpeechLanguage = "zhBoth";
      language.value = "zhBoth";
    }
    if (wordType === WORD_TYPE_LT && lastSpokenType != WORD_TYPE_LT) {
      currentSpeechLanguage = "en";
      language.value = "en";
    }
    lastSpokenType = wordType;
    const config = languageSettings[ currentSpeechLanguage ];
    if(config.mode === "both") {
        BabyApps.speak( text, "zh-CN", voice.value);
        highlightWord(text);
        //speakWithHighlight(text, "zh-CN", voice.value);
        setTimeout(() => {
            //speakWithHighlight(text, "zh-HK", voice.value);
            BabyApps.speak( text, "zh-HK", voice.value);
            highlightWord(text);
        },1200);
      return;
    }

    // Single language
    //speakWithHighlight(text, config.speech, voice.value);
    BabyApps.speak( text, config.speech, voice.value);
    highlightWord(text);
}

function getWordType(word) {
    return /[\u4e00-\u9fff]/.test(word) ? WORD_TYPE_ZH : WORD_TYPE_LT;
}




// ------------------------------------------------------
// Click a word to speak it
// ------------------------------------------------------

editor.addEventListener(
    "click",
    event => {


const range =
    document.caretRangeFromPoint
        ? document.caretRangeFromPoint(
            event.clientX,
            event.clientY
        )
        : document.caretPositionFromPoint
        ? (() => {

            const pos =
                document.caretPositionFromPoint(
                    event.clientX,
                    event.clientY
                );

            if (!pos)
                return null;

            const r =
                document.createRange();

            r.setStart(
                pos.offsetNode,
                pos.offset
            );

            r.collapse(true);

            return r;

        })()
        : null;

        if (!range)
            return;


        const node =
            range.startContainer;


        if (
            node.nodeType !== Node.TEXT_NODE
        )
            return;


        const text =
            node.textContent;


        const cursor =
            range.startOffset;


        const before =
            text.slice(
                0,
                cursor
            );


        const after =
            text.slice(
                cursor
            );


        const left =
            before.match(
                /\S+$/
            );


        const right =
            after.match(
                /^\S+/
            );


        const word =
            (left ? left[0] : "") +
            (right ? right[0] : "");


        if(word)
            speak(word);

    }
);


editor.addEventListener(
    "keydown",
    event => {

        if(event.key === "Enter") {

            document.execCommand(
                "insertLineBreak"
            );

            event.preventDefault();

        }

    }
);

// ------------------------------------------------------
// Temporary word highlight
// Does NOT modify editor HTML
// ------------------------------------------------------

let highlightTimer;


function highlightCurrentWord() {

    clearTimeout(highlightTimer);


    editor.classList.add(
        "speaking"
    );


    highlightTimer =
        setTimeout(() => {

            editor.classList.remove(
                "speaking"
            );

        }, 700);

}


// ------------------------------------------------------
// Speak completed words
// Space, punctuation, or Enter
// ------------------------------------------------------

// ------------------------------------------------------
// Speak completed words
// Only speak when a stop character finishes a word
// ------------------------------------------------------

editor.addEventListener(
    "keyup",
    event => {


        const stopCharacters = [
            " ",
            ".",
            ",",
            "!",
            "?",
            "Enter"
        ];


        if (!stopCharacters.includes(event.key))
            return;



        const selection =
            window.getSelection();


        if (!selection.rangeCount)
            return;



        const range =
            selection.getRangeAt(0);



        const node =
            range.startContainer;



        if(node.nodeType !== Node.TEXT_NODE)
            return;



        const cursor =
            range.startOffset;



        const before =
            node.textContent.substring(
                0,
                cursor
            );



        // Must have a word immediately before cursor
        const match =
            before.match(
                /(\S+)([ ,.!?])$/
            );



        if(!match)
            return;



        const word =
            match[1];



        if(!word)
            return;



        colorLastWord();

        speak(word);


    }
);

function highlightWord(word) {
    const walker =
        document.createTreeWalker(
            editor,
            NodeFilter.SHOW_TEXT
        );


    let node;


    while(node = walker.nextNode()) {


        const index =
            node.textContent.lastIndexOf(
                word
            );


        if(index >= 0) {


            const range =
                document.createRange();


            range.setStart(
                node,
                index
            );


            range.setEnd(
                node,
                index + word.length
            );


            const span =
                document.createElement(
                    "span"
                );


            span.className =
                "speaking-word";


            range.surroundContents(
                span
            );


            setTimeout(() => {

                span.replaceWith(
                    span.textContent
                );

            },1000);


            return;

        }

    }

}


function highlightWordByPart(word) {


    const syllables =
        splitIntoSyllables(word);


    let index = 0;


    function highlightNext() {


        if(index >= syllables.length)
            return;


        const part =
            syllables[index];


        highlightPart(
            word,
            part,
            index
        );


        index++;


        setTimeout(
            highlightNext,
            350
        );

    }


    highlightNext();

}

function splitIntoSyllables(word) {


    // Chinese characters = syllables

    if(/[\u4e00-\u9fff]/.test(word)) {

        return Array.from(word);

    }



    // Numbers stay together

    if(/^[0-9]+$/.test(word)) {

        return [word];

    }



    // Simple English syllable approximation

    const parts =
        word.match(
            /[^aeiouy]*[aeiouy]+[^aeiouy]*/gi
        );


    return parts && parts.length
        ? parts
        : [word];

}

function highlightPart(
    fullWord,
    part,
    syllableIndex
) {


    const walker =
        document.createTreeWalker(
            editor,
            NodeFilter.SHOW_TEXT
        );


    let node;


    while(node = walker.nextNode()) {


        const position =
            node.textContent.indexOf(
                fullWord
            );


        if(position >= 0) {


            const partStart =
                position +
                fullWord.indexOf(part);



            const range =
                document.createRange();


            range.setStart(
                node,
                partStart
            );


            range.setEnd(
                node,
                partStart + part.length
            );


            const span =
                document.createElement(
                    "span"
                );


            span.className =
                "speaking-syllable";


            range.surroundContents(
                span
            );


            setTimeout(() => {

                span.replaceWith(
                    span.textContent
                );


            },300);


            return;

        }

    }

}

function speakWithHighlight(text, lang) {


    const utterance =
        new SpeechSynthesisUtterance(text);


    utterance.lang =
        lang;


    const parts =
        splitIntoSyllables(text);


    let lastIndex = -1;


    utterance.onboundary = event => {


        let index =
            event.charIndex;


        if(index === undefined)
            return;


        // Find current syllable

        let running = 0;


        for(
            let i = 0;
            i < parts.length;
            i++
        ) {


            if(
                index >= running &&
                index < running + parts[i].length
            ) {


                if(i !== lastIndex) {

                    lastIndex = i;

                    highlightPart(
                        text,
                        parts[i],
                        i
                    );

                }


                break;

            }


            running += parts[i].length;

        }

    };


    speechSynthesis.cancel();

    speechSynthesis.speak(
        utterance
    );

}

// ------------------------------------------------------
// Focus editor
// ------------------------------------------------------

window.onload = () => {

    editor.focus();

};
