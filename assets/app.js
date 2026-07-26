//
// Shared Baby Apps utilities
//

const BabyApps = {


    // ----------------------------
    // Storage helpers
    // ----------------------------

    save(key, value) {

        localStorage.setItem(
            "babyApps_" + key,
            JSON.stringify(value)
        );

    },


    load(key, fallback = null) {

        const value =
            localStorage.getItem(
                "babyApps_" + key
            );

        return value
            ? JSON.parse(value)
            : fallback;

    },


    // ----------------------------
    // Speech voices
    // ----------------------------

    voices: [],


    loadVoices() {

        BabyApps.voices =
            speechSynthesis.getVoices();

    },


    getVoices() {

        return BabyApps.voices;

    },


    // ----------------------------
    // Speech
    // ----------------------------

    speak(
        text,
        language = "en-US",
        voiceURI = null
    ) {

        if (!text || !text.trim())
            return;


        if (!BabyApps.voices.length) {

            BabyApps.loadVoices();

        }


        speechSynthesis.cancel();


        const utterance =
            new SpeechSynthesisUtterance(
                text
            );


        utterance.lang =
            language;


        const voice =
            BabyApps.voices.find(
                v =>
                v.voiceURI === voiceURI
            );


        if (voice) {

            utterance.voice =
                voice;

        }


        // Better for babies / language learning

        utterance.rate =
            0.85;

        utterance.pitch =
            1.0;

        utterance.volume =
            1.0;


        speechSynthesis.speak(
            utterance
        );

    }

};


// Load voices when browser provides them

BabyApps.loadVoices();


speechSynthesis.onvoiceschanged =
    () => {

        BabyApps.loadVoices();

    };

const unlockInput =
    document.getElementById("unlockInput");


const content =
    document.getElementById("content");


async function hashText(text) {

    const data =
        new TextEncoder()
        .encode(text);


    const hash =
        await crypto.subtle.digest(
            "SHA-256",
            data
        );


    return Array.from(
        new Uint8Array(hash)
    )
    .map(
        b => b.toString(16).padStart(2,"0")
    )
    .join("");

}


// SHA-256 hash of the password
const unlockHash =
"56965e2a1a995c74da500088947af11dfa27951cc350d0b97d0633075969c31b";


if (unlockInput) {
  unlockInput.addEventListener(
    "input",
    async () => {

      const hash =
        await hashText(
          unlockInput.value
        );


      if(hash === unlockHash) {

        document
          .getElementById("locked")
          .remove();


        content.classList.remove(
          "hidden"
        );

      }

    }
  );
};

// ------------------------------------------------------
// Triple tap opens mobile keyboard
// ------------------------------------------------------

let tapCount = 0;
let tapTimer = null;

const hiddenKeyboardInput =
    document.createElement("input");

hiddenKeyboardInput.type = "text";

hiddenKeyboardInput.style.opacity = "0.01";
hiddenKeyboardInput.style.position = "fixed";
hiddenKeyboardInput.style.bottom = "0";
hiddenKeyboardInput.style.left = "0";
hiddenKeyboardInput.style.width = "1px";
hiddenKeyboardInput.style.height = "1px";

document.body.appendChild(
    hiddenKeyboardInput
);


document.addEventListener(
    "pointerup",
    () => {

        tapCount++;


        clearTimeout(
            tapTimer
        );


        tapTimer =
            setTimeout(
                () => {

                    tapCount = 0;

                },
                600
            );


        if(tapCount === 3) {

            tapCount = 0;


            hiddenKeyboardInput.focus();


            // iOS sometimes needs a real selection
            hiddenKeyboardInput.click();

        }

    }
);
