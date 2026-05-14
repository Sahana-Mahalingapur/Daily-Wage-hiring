// Helper script to handle translations

let currentLang = 'en';

// Load language from user profile if logged in
const userStr = localStorage.getItem('user');
if (userStr) {
    try {
        const user = JSON.parse(userStr);
        if (user.language) {
            currentLang = user.language;
        }
    } catch(e) {}
}

// Function to translate a specific key from our dictionary
window.t = function(key, params = {}) {
    let str = (translations[currentLang] && translations[currentLang][key]) || 
              (translations['en'] && translations['en'][key]) || key;
              
    // Simple placeholder replacement for {param}
    for (const [k, v] of Object.entries(params)) {
        str = str.replace(`{${k}}`, v);
    }
    return str;
};

// Cache for dynamic translations
const translationCache = {};

// Function to translate arbitrary dynamic text using Google Translate public API
window.translateDynamicText = async function(text) {
    if (!text || currentLang === 'en') return text;
    
    const cacheKey = `${currentLang}_${text}`;
    if (translationCache[cacheKey]) return translationCache[cacheKey];

    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${currentLang}&dt=t&q=${encodeURIComponent(text)}`;
        const response = await fetch(url);
        const data = await response.json();
        
        let translatedText = '';
        if (data && data[0]) {
            data[0].forEach(part => {
                if (part[0]) translatedText += part[0];
            });
        }
        
        const finalTranslation = translatedText || text;
        translationCache[cacheKey] = finalTranslation;
        return finalTranslation;
    } catch (error) {
        console.error("Dynamic translation failed:", error);
        return text; // Fallback to English on error
    }
};

// Translate all elements with data-i18n attribute
function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        el.innerText = window.t(key);
    });
}

// Apply immediately on DOM load
document.addEventListener('DOMContentLoaded', () => {
    applyTranslations();

    // Set dropdown value if it exists
    const langSelect = document.getElementById('languageSelector');
    if (langSelect) {
        langSelect.value = currentLang;
        
        // Listen for user changing the language manually
        langSelect.addEventListener('change', (e) => {
            const newLang = e.target.value;
            
            // Save locally
            if (userStr) {
                try {
                    const user = JSON.parse(userStr);
                    user.language = newLang;
                    localStorage.setItem('user', JSON.stringify(user));
                } catch(err) {}
            }
            
            // Reload page to apply completely
            window.location.reload();
        });
    }
});

window.currentAudio = null;

// Function to read text out loud using Google TTS (works across devices without needing local language packs)
window.speakText = function(text) {
    // Stop any currently playing audio
    if (window.currentAudio) {
        window.currentAudio.pause();
    }
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }

    let langCode = 'en';
    if (currentLang === 'hi') langCode = 'hi';
    if (currentLang === 'kn') langCode = 'kn';

    // Google TTS limit is ~200 chars, split by sentences or chunks
    const chunks = text.match(/.{1,150}(?:\s|$)/g) || [text];
    let currentChunkIndex = 0;

    function playNextChunk() {
        if (currentChunkIndex >= chunks.length) return;

        const chunk = chunks[currentChunkIndex];
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${langCode}&q=${encodeURIComponent(chunk)}`;
        
        window.currentAudio = new Audio(url);
        window.currentAudio.onended = () => {
            currentChunkIndex++;
            playNextChunk();
        };
        
        window.currentAudio.play().catch(e => {
            console.error("Google TTS failed, falling back to native:", e);
            // Fallback to native speech synthesis if audio blocked or fails
            const utterance = new SpeechSynthesisUtterance(chunk);
            if (langCode === 'hi') utterance.lang = 'hi-IN';
            else if (langCode === 'kn') utterance.lang = 'kn-IN';
            else utterance.lang = 'en-US';
            
            utterance.onend = () => {
                currentChunkIndex++;
                playNextChunk();
            };
            window.speechSynthesis.speak(utterance);
        });
    }

    playNextChunk();
};
