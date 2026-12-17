PERSONAS = {
    'bollywood_romance': (['hindi'], ['romantic hindi songs', 'arijit singh romantic', 'bollywood love songs', 'hindi romantic hits']),
    'punjabi_party': (['punjabi', 'hindi'], ['punjabi party hits', 'punjabi hits', 'karan aujla hits', 'diljit dosanjh hits']),
    'telugu_film': (['telugu'], ['telugu hits', 'telugu latest songs', 'tollywood chartbusters', 'telugu love songs']),
    'tamil_film': (['tamil'], ['tamil hits', 'anirudh hits', 'tamil latest songs', 'tamil love songs']),
    'retro_hindi': (['hindi'], ['90s bollywood', 'kishore kumar hits', 'old is gold hindi', 'lata mangeshkar hits']),
    'lofi_chill': (['hindi', 'english'], ['lofi hindi', 'bollywood lofi', 'chill hindi', 'lofi beats']),
    'devotional': (['hindi'], ['bhakti songs', 'hanuman bhajan', 'krishna bhajan', 'morning devotional']),
    'desi_hiphop': (['hindi', 'punjabi'], ['desi hip hop', 'divine hits', 'seedhe maut', 'indian rap']),
    'kannada_film': (['kannada'], ['kannada hits', 'kannada love songs', 'sandalwood hits', 'kannada latest']),
}
COMPOSITE = {
    'bilingual_hi_pa': (['hindi', 'punjabi'], ['bollywood_romance', 'punjabi_party'], False),
    'mood_switcher': (['hindi', 'punjabi'], ['devotional', 'punjabi_party'], True),
}