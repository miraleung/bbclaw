#!/usr/bin/env python3
"""Build sanitized, child-safe 30x trilingual vocabulary pack (assets/vocabulary-extended.json).

Cross-joins local verified dictionaries with strict sense-alignment and/or
bidirectional dictionary triangle verification:
  - assets/dictionary/en-fr.json
  - assets/dictionary/en-zh.json
  - assets/dictionary/fr-en.json
  - assets/dictionary/fr-zh.json
  - assets/dictionary/zh-en.json
  - assets/dictionary/zh-fr.json
  - assets/mandarin/words.json

Produces >= 19,500 extended entries so 665 + extended >= 19,950 total entries,
with verified tone-marked pinyin (CC-CEDICT primary + pinyin-pro fallback),
existing BabyVocabulary categories, and pre-Unicode-13 safe emojis from
assets/vocabulary.js.
"""

from __future__ import annotations

import json
import re
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DICT_DIR = ROOT / "assets" / "dictionary"
CEDICT_PATH = ROOT / "assets" / "mandarin" / "words.json"
OUT_PATH = ROOT / "assets" / "vocabulary-extended.json"
PINYIN_PRO_PATH = ROOT / "assets" / "vendor" / "pinyin-pro.js"

BANNED_EMOJIS = {
    "🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"
}

TARGET_EXTENDED_COUNT = 20500

# Explicit child-safety blocklist (EN + FR tokens, multi-word phrases, ZH substrings, sense markers).
EN_FR_BLOCK_WORDS = {
    # Profanity, slurs, insults
    "fuck", "fucking", "fucker", "fucked", "shit", "shitty", "bitch", "bitches",
    "asshole", "bastard", "cunt", "dick", "cock", "pussy", "whore", "slut",
    "wanker", "twat", "bollocks", "crap", "damn", "damned", "piss", "pissed",
    "merde", "putain", "pute", "salope", "connard", "connasse", "encule",
    "enculer", "niquer", "foutre", "baiser", "chier", "couille", "couilles",
    "bite", "bordel", "calisse", "tabarnak", "osti", "batard", "con", "conne",
    "cul", "garce", "chipie", "pouffiasse", "petasse", "bordelique", "emmerder",
    "emmerdant", "fous", "foutaise", "gueule", "nigger", "nigga", "faggot",
    "fag", "dyke", "retard", "retarded", "spastic", "cripple", "chink",
    "gook", "kike", "spic", "wetback", "tranny", "pede", "tapette", "gouine",
    "bougnoule", "negre", "negro", "youpin", "chinetoque", "attarde",
    "idiot", "moron", "imbecile", "cretin", "jerk", "scoundrel", "slutty",
    "whorish", "hussy", "tramp", "harlot", "wench", "butt", "ass",
    # Weapons, explosives, firearms, crime, prison, violence
    "bomb", "bombs", "bombe", "bombing", "bombard", "bombardment",
    "weapon", "weapons", "weaponry", "arme", "armes", "armement",
    "firearm", "firearms", "gun", "guns", "gunshot", "gunfire", "gunman",
    "pistol", "pistolet", "revolver", "rifle", "fusil", "shotgun", "carbine",
    "machinegun", "mitraillette", "cannon", "canon", "artillery", "artillerie",
    "missile", "grenade", "torpedo", "torpille", "landmine", "minefield",
    "ammunition", "ammo", "munition", "munitions", "bullet", "cartridge",
    "blade", "lame", "dagger", "dague", "poignard", "stiletto", "switchblade",
    "machete", "bayonet", "baionnette", "katana", "sabre", "saber", "sword",
    "epee", "spear", "lance", "halberd", "crossbow", "arbalete", "sling",
    "ricin", "cyanide", "cyanure", "arsenic", "strychnine", "poison",
    "poisoning", "poisonous", "empoisonner", "empoisonnement", "venom",
    "venomous", "venin", "toxin", "toxic", "toxine", "toxique",
    "jail", "prison", "imprison", "imprisonment", "prisoner", "prisonnier",
    "inmate", "detenu", "convict", "felon", "felony", "criminal", "criminel",
    "crime", "fraud", "fraude", "fraudulent", "theft", "larceny", "steal",
    "stealing", "rob", "robbery", "burglar", "burglary", "cambriolage",
    "shoplift", "embezzle", "embezzlement", "extort", "extortion", "blackmail",
    "chantage", "bribe", "bribery", "corruption", "smuggle", "smuggling",
    "ransom", "rancon", "arson", "incendiaire", "vandal", "vandalism",
    "assault", "agression", "battery", "murder", "murderer", "homicide",
    "manslaughter", "assassinate", "assassin", "assassination", "slaughter",
    "massacre", "torture", "torturer", "decapitate", "decapitation", "behead",
    "dismember", "eviscerate", "strangle", "strangulation", "etrangler",
    "suffocate", "asphyxiate", "choke", "drown", "drowning", "noyer", "noyade",
    "stab", "stabbing", "poignarder", "shoot", "shooting", "fusiller",
    "kill", "killing", "slay", "tuer", "tuerie", "execute", "execution",
    "executer", "guillotine", "gallows", "potence", "echafaud", "crucify",
    "crucifixion", "lynch", "lynching", "suicide", "suicidal", "suicider",
    "overdose", "corpse", "cadaver", "cadavre", "carcass", "carcasse",
    "autopsy", "autopsie", "morgue", "terrorist", "terrorism", "terroriste",
    "terrorisme", "attentat", "hostage", "otage", "kidnap", "kidnapping",
    "kidnapper", "abduct", "abduction", "enlevement", "genocide", "holocaust",
    "nazi", "nazism", "fascist", "fascism", "explode", "explosion",
    "explosive", "explosif", "detonate", "detonation", "warfare", "sniper",
    "ambush", "riot", "emeute", "rebellion", "dungeon", "cachot", "shackle",
    "handcuff", "menotte", "menottes", "meurtre", "meurtrier", "assassiner",
    "assassinat", "egorger", "decapiter", "carnage", "boucherie", "supplice",
    "bourreau", "fusillade", "sanglant", "nuclear", "nucleaire", "atomic",
    "atomique", "warhead", "ogive", "hang", "hanging", "pendaison", "pendre",
    "abuse", "abusive", "harass", "harassment", "stalk", "stalker", "threat",
    "threaten", "menace", "menacer", "viol", "violer", "violeur",
    # Reproductive, puberty, undergarments, explicit anatomy, adult/NSFW
    "sex", "sexual", "sexually", "sexy", "sexuality", "sexe", "sexuel",
    "sexuelle", "sexualite", "porn", "porno", "pornography", "pornographic",
    "pornographie", "pornographique", "erotic", "erotica", "erotism",
    "erotique", "orgasm", "orgasme", "masturbate", "masturbation",
    "genital", "genitals", "genitalia", "genitaux", "penis", "vagina",
    "vaginal", "vagin", "vulva", "vulve", "clitoris", "scrotum", "testis",
    "testicle", "testicles", "testicule", "testicules", "sperm", "semen",
    "sperme", "ejaculate", "ejaculation", "erection", "erectile",
    "prostitute", "prostitution", "prostitue", "prostituee", "brothel",
    "stripper", "striptease", "fetish", "fetichisme", "bdsm", "nude",
    "nudity", "naked", "nudite", "breast", "breasts", "sein", "seins",
    "bosom", "cleavage", "nipple", "nipples", "teton", "tetons",
    "buttock", "buttocks", "fesse", "fesses", "anus", "anal", "rectum",
    "rectal", "fornicate", "fornication", "forniquer", "intercourse",
    "coitus", "adultery", "adultere", "incest", "inceste", "molest",
    "molestation", "pedophile", "pedophilia", "paedophile", "sodomy",
    "sodomie", "condom", "preservatif", "contraception", "contraceptive",
    "libido", "horny", "virginity", "virgin", "virginite", "orgy", "orgie",
    "cunnilingus", "fellatio", "blowjob", "handjob", "dildo", "vibrator",
    "virility", "virile", "virilite", "lust", "lechery", "lewd", "lubrique",
    "obscene", "obscenite", "indecent", "impudique", "paillard", "grivois",
    "libidineux", "concubin", "concubine", "maitresse", "pimp", "proxenete",
    "macquereau", "defile", "souiller", "immoral", "deflorer",
    "menarche", "ovary", "ovaries", "ovaire", "ovulation", "uterus",
    "uterine", "uterin", "womb", "fetus", "foetus", "embryo", "embryon",
    "placenta", "umbilical", "pregnant", "pregnancy", "enceinte",
    "grossesse", "gestation", "maternity", "childbirth", "accouchement",
    "accoucher", "midwife", "puberty", "puberte", "pubic", "menstruation",
    "menstrual", "menstrues", "menses", "tampon", "bra", "brassiere",
    "lingerie", "underwear", "underpants", "panties", "briefs", "boxers",
    "thong", "culotte", "slip", "calecon", "corset", "garter", "bikini",
    "ovum", "zygote", "fertile", "fertility", "sterile", "sterility",
    "impotent", "impotence", "circumcision", "foreskin", "hymen", "labia",
    "groin", "crotch", "pelvic", "prostate", "abortion", "avortement",
    "miscarriage",
    # Gambling, alcohol, tobacco, drugs
    "bet", "betting", "wager", "pari", "parier", "gamble", "gambling",
    "casino", "poker", "roulette", "blackjack", "lottery", "loterie",
    "jackpot", "cocaine", "cocaine", "heroine", "heroin", "methamphetamine",
    "meth", "marijuana", "marihuana", "cannabis", "hashish", "opium",
    "morphine", "fentanyl", "ketamine", "lsd", "ecstasy", "amphetamine",
    "narcotic", "narcotics", "narcotique", "opioid", "junkie", "addict",
    "addiction", "stupefiant", "toxicomane", "toxicomanie", "drogue",
    "droguee", "alcohol", "alcoholic", "alcoholism", "alcool", "alcoolique",
    "alcoolisme", "drunk", "drunken", "tipsy", "intoxicated", "ivre",
    "ivresse", "ivrogne", "hangover", "stoned", "beer", "biere", "ale",
    "lager", "stout", "cider", "cidre", "wine", "vin", "champagne",
    "vodka", "whiskey", "whisky", "bourbon", "scotch", "gin", "rum",
    "rhum", "tequila", "brandy", "cognac", "liqueur", "cocktail",
    "martini", "absinthe", "sake", "liquor", "booze", "brewery",
    "distillery", "tavern", "pub", "saloon", "tobacco", "tabac",
    "cigarette", "cigar", "cigare", "nicotine", "vape", "smoking",
    "smoker", "fumer", "ashtray", "cendrier",
    # Severe diseases, gore, bodily waste, death
    "cholera", "plague", "peste", "rabies", "leprosy", "lepre", "typhoid",
    "typhoide", "typhus", "smallpox", "variole", "anthrax", "ebola",
    "malaria", "paludisme", "tuberculosis", "tuberculose", "meningitis",
    "meningite", "hepatitis", "hepatite", "tetanus", "tetanos", "diphtheria",
    "polio", "syphilis", "gonorrhea", "chlamydia", "herpes", "hiv", "aids",
    "sida", "cancer", "cancerous", "tumor", "tumour", "tumeur", "leukemia",
    "leucemie", "carcinoma", "sarcoma", "melanoma", "sepsis", "gangrene",
    "necrosis", "necrose", "ulcer", "ulcere", "hemorrhage", "hemorragie",
    "hemorrhoid", "hemorrhoids", "hemorroide", "blood", "sang", "bleed",
    "bleeding", "saigner", "saignement", "gore", "gory", "clot", "caillot",
    "scab", "croute", "pus", "boil", "abscess", "abces", "cyst", "kyste",
    "feces", "fecal", "excrement", "dung", "manure", "fumier", "poop",
    "caca", "turd", "urine", "urinate", "uriner", "urination", "pee",
    "pipi", "vomit", "vomir", "vomissement", "puke", "diarrhea", "diarrhee",
    "constipation", "snot", "morve", "phlegm", "sputum", "mucus", "fart",
    "flatulence", "peter", "belch", "crachat", "cracher", "amputate",
    "amputation", "paralysis", "paralysie", "coma", "epilepsy", "epilepsie",
    "dementia", "demence", "schizophrenia", "schizophrenie", "psychosis",
    "psychose", "insane", "lunatic", "anorexia", "anorexie", "bulimia",
    "boulimie", "scabies", "gale", "lice", "pou", "tapeworm", "tenia",
    "maggot", "asticot", "coffin", "cercueil", "grave", "graveyard",
    "cemetery", "cimetiere", "tomb", "tombe", "funeral", "funerailles",
    "embalm", "cremate", "cremation", "death", "mort", "die", "dying",
    "mourir", "dead", "lethal", "fatal", "mortel", "wound", "blessure",
    "bruise", "ecchymose",
    # Occult / religious profanity
    "bomber", "bombardier", "defraud", "escroquer", "gambler", "parieur",
    "bloodsucker", "sangsue", "satan", "satanic", "devil", "diable", "demon",
    "demonic", "occult", "witchcraft", "blasphemy", "heresy", "voodoo",
    "hellish", "hell", "enfer", "cocky", "knife", "knives", "couteau",
    "couteaux", "slaughterhouse", "abattoir", "seminal", "mammary", "mammaire",
    "testosterone", "estrogen", "oestrogene", "progesterone",
    "homicide", "infanticide", "suicide", "genocide", "feticide", "patricide",
    "matricide", "fratricide", "parricide", "regicide", "pesticide",
    "herbicide", "insecticide", "fungicide",
}

CIDE_RE = re.compile(
    r"\b[a-z]*(?:homicide|infanticide|suicide|genocide|feticide|patricide|matricide|fratricide|parricide|regicide|pesticide|herbicide|insecticide|fungicide)s?\b"
)

BLOCK_PHRASES = (
    "car bomb", "a bomb", "h bomb", "time bomb", "pipe bomb", "atom bomb",
    "nuclear weapon", "birth control", "self harm", "fausse couche",
    "ta gueule", "soutien gorge", "slot machine", "firing squad",
    "death penalty", "capital punishment", "electric chair", "mass grave",
    "blood clot", "blood vessel", "high blood", "white blood", "red blood",
    "holy war", "guerre sainte", "dooring", "mad cow", "vache folle",
    "mental illness", "maladie mentale",
)

ZH_BLOCK_SUBSTRS = (
    "肏", "操你", "妈的", "傻逼", "牛逼", "鸡巴", "阴茎", "阴道", "阴户",
    "乳房", "乳头", "乳腺", "初潮", "卵巢", "排卵", "子宫", "胎儿", "胚胎", "胎盘",
    "怀孕", "妊娠", "分娩", "接生", "青春期", "阴毛", "月经", "卫生巾",
    "胸罩", "文胸", "内衣", "内裤", "阳痿", "早泄", "高潮", "裸体", "赤裸",
    "屁股", "肛门", "睾", "精囊", "精液", "射精", "勃起", "受精", "避孕", "堕胎",
    "流产", "包皮", "处女膜", "腹股沟", "淫", "奸", "嫖", "娼", "婊", "妓",
    "自杀", "自残", "杀人", "杀婴", "谋杀", "凶杀", "暗杀", "强奸", "强暴",
    "轮奸", "猥亵", "性侵", "性交", "做爱", "交配", "交媾", "手淫", "自慰",
    "色情", "卖淫", "嫖娼", "炸弹", "原子弹", "核弹", "手枪", "步枪",
    "猎枪", "机枪", "枪支", "武器", "兵器", "军火", "导弹", "手榴弹",
    "地雷", "子弹", "弹药", "匕首", "短剑", "利刃", "刀片", "屠刀", "屠宰",
    "屠场", "毒药", "剧毒", "中毒", "投毒", "监狱", "牢房", "囚犯", "罪犯",
    "犯罪", "欺诈", "诈骗", "盗窃", "偷盗", "抢劫", "袭击", "殴打", "处决",
    "死刑", "绞死", "溺死", "淹死", "勒死", "刺杀", "枪杀", "爆炸", "炸毁",
    "炮弹", "狙击", "暴乱", "酷刑", "虐待", "威胁", "勒索", "贿赂", "走私",
    "绑架", "恐怖", "屠杀", "血腥", "凶手", "毒", "烟草", "香烟", "雪茄",
    "抽烟", "吸烟", "烟灰缸", "尼古丁", "海洛因", "可卡因", "鸦片", "吗啡",
    "大麻", "冰毒", "摇头丸", "吸毒", "成瘾", "赌", "彩票", "轮盘", "扑克",
    "麻将", "酒", "醉", "霍乱", "鼠疫", "瘟疫", "狂犬病", "麻风", "伤寒",
    "天花", "炭疽", "埃博拉", "疟疾", "肺结核", "脑膜炎", "肝炎", "破伤风",
    "白喉", "梅毒", "淋病", "疱疹", "艾滋", "癌", "肿瘤", "白血病", "败血症",
    "坏疽", "溃疡", "出血", "流血", "鲜血", "血液", "脓", "疮", "囊肿",
    "尸", "遗体", "火葬", "棺材", "坟墓", "墓地", "葬礼", "死亡", "死去",
    "致命", "粪", "屎", "尿", "屁", "呕吐", "腹泻", "便秘", "鼻涕", "痰",
    "伤口", "伤疤", "截肢", "瘫痪", "昏迷", "癫痫", "痴呆", "疯子", "精神疾病",
    "疯牛病", "圣战", "开门杀", "地府", "厌食", "疥疮", "虱子", "蛆", "魔鬼",
    "撒旦", "地狱", "诅咒", "贱人", "混蛋", "王八", "扯淡", "亵渎", "不道德",
    "邪恶", "畜生", "蠢货", "白痴", "纳粹", "法西斯", "绝经", "殉难", "轰炸机",
    "诈取", "博徒", "军事",
)

BAD_SENSE_MARKERS = (
    "slang", "vulgar", "offensive", "derogatory", "pejorative", "profanity",
    "taboo", "obscene", "coarse", "euphemism", "archaic", "obsolete",
    "dated", "plural of", "past tense", "past participle", "present participle",
    "comparative of", "superlative of", "feminine of", "masculine of",
    "diminutive of", "augmentative of", "alternative spelling", "alternative form",
    "abbreviation of", "initialism of", "acronym of", "surname", "given name",
    "transliteration", "cognate", "internet slang", "acg", "sex", "erotic",
    "anatom", "genital", "feces", "urine", "drug", "narcotic", "alcohol",
    "murder", "kill", "weapon", "firearm", "suicide", "curse", "swear",
    "insult", "despicable", "contempt", "slur", "colloquial", "informal",
    "dialect", "suffix", "prefix", "affix", "infix", "combining form",
    "morpheme", "interjection", "onomatopoeia", "romanization", "pinyin",
    "historical", "jargon", "familier", "argot", "vulgaire", "pejoratif",
    "injure", "grossier", "archaique", "desuet", "vieilli", "pluriel de",
    "feminin de", "suffixe", "prefixe",
)

AFFIX_OR_FRAGMENT_WORDS = {
    "ify", "ing", "ize", "ise", "ish", "ness", "ment", "tion", "sion",
    "able", "ible", "ance", "ence", "hood", "ship", "ward", "wise",
    "less", "logy", "ism", "ist", "ity", "ous", "ive", "ful", "pre",
    "sub", "dis", "mis", "non", "anti", "auto", "mono", "poly", "multi",
    "semi", "super", "inter", "trans", "ultra", "mega", "micro", "macro",
    "mini", "tele", "pseudo", "quasi", "neo", "proto", "etc", "viz",
    "aka", "via", "qua", "ergo", "ipso", "per", "the", "and", "for",
    "but", "nor", "yet", "not", "all", "any", "few", "own", "our",
    "his", "her", "its", "who", "whom", "whose", "which", "that",
    "this", "these", "those", "such", "same", "each", "both", "some",
    "most", "more", "less", "very", "too", "just", "only", "even",
    "also", "here", "there", "when", "where", "why", "how", "what",
    "tion", "ment", "ique", "isme", "iste", "eur", "euse", "able",
}

BAD_SENSE_RE = re.compile(
    r"\b(?:"
    + "|".join(
        re.escape(
            unicodedata.normalize("NFD", m.lower()).encode("ascii", "ignore").decode()
        )
        for m in BAD_SENSE_MARKERS
    )
    + r")\b"
)
TOKEN_RE = re.compile(r"[a-z]+")
VOWEL_RE = re.compile(r"[aeiouyàâäéèêëîïôöùûüœ]", re.IGNORECASE)
HAN_1_6_RE = re.compile(r"[\u4e00-\u9fff]{1,6}")
PINYIN_LATIN_RE = re.compile(
    r"^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüêńňǹ]+(?:\s+[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüêńňǹ]+)*$"
)
TONE_CHARS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
ACCENTS = {1: "\u0304", 2: "\u0301", 3: "\u030c", 4: "\u0300"}
_NORM_CACHE: dict[str, str] = {}


def norm_latin(text: str) -> str:
    cached = _NORM_CACHE.get(text)
    if cached is not None:
        return cached
    s = unicodedata.normalize("NFD", text.lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("’", "'").strip()
    res = re.sub(r"\s+", " ", s)
    if len(_NORM_CACHE) < 300000:
        _NORM_CACHE[text] = res
    return res


def norm_keep_accents(text: str) -> str:
    s = unicodedata.normalize("NFC", str(text or "").lower())
    s = s.replace("’", "'").strip()
    return re.sub(r"\s+", " ", s)


def is_safe_latin(text: str, extra_context: str = "") -> bool:
    normed = norm_latin(text)
    if CIDE_RE.search(normed):
        return False
    tokens = TOKEN_RE.findall(normed)
    if not tokens:
        return False
    for tok in tokens:
        if tok in EN_FR_BLOCK_WORDS:
            return False
    joined = " " + normed.replace("-", " ") + " "
    for bad_ph in BLOCK_PHRASES:
        if f" {bad_ph} " in joined:
            return False
    if extra_context:
        ctx_norm = norm_latin(extra_context)
        if CIDE_RE.search(ctx_norm) or BAD_SENSE_RE.search(ctx_norm):
            return False
        ctx_joined = " " + ctx_norm.replace("-", " ") + " "
        for bad_ph in BLOCK_PHRASES:
            if f" {bad_ph} " in ctx_joined:
                return False
        for tok in TOKEN_RE.findall(ctx_norm):
            if tok in EN_FR_BLOCK_WORDS:
                return False
    return True


def clean_chinese_gloss(text: str) -> str:
    s = str(text or "")
    s = re.sub(r"\{\{[^}]*\}\}", " ", s)
    s = re.sub(r"\[\[[^\]]*\]\]", " ", s)
    s = re.sub(r"\[\[#?", " ", s)
    s = re.sub(r"\}\}", " ", s)
    s = re.sub(r"\bw:[a-z-]+\b", " ", s, flags=re.IGNORECASE)
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = re.sub(r"【[^】]*】", " ", s)
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"（[^）]*）", " ", s)
    s = re.sub(r"([\u4e00-\u9fff])[^\u4e00-\u9fff()（）]*[)）]", r"\1", s)
    s = re.sub(r"[\u0400-\u04FF]+-?", " ", s)
    # Strip trailing tone-marked/plain pinyin glosses at end, but never detach prefixes like "T-恤" or "C大调"
    s = re.sub(
        r"([\u4e00-\u9fff])\s+[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü'’]+(?:\s+[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü'’]+)*\s*$",
        r"\1",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(r"[\[\]{}()（）|_`~·•、，。！？：；“”\"'<>《》\s]+", "", s).strip()
    if not HAN_1_6_RE.fullmatch(s):
        return ""
    return s


def clean_english_term(raw: str) -> str:
    orig = str(raw or "").strip()
    if not orig or orig.startswith("-") or orig.endswith("-"):
        return ""
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", orig)
    s = re.sub(r"\{\{[^}]*\}\}", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = s.replace("’", "'").strip()
    if not s or s.startswith("-") or s.endswith("-"):
        return ""
    s = s.strip(" .,:;!?\"'/")
    s = re.sub(r"\s+", " ", s).strip()
    if not s or len(s) < 3 or len(s) > 28:
        return ""
    if any(ch.isdigit() for ch in s) or not any(ch.islower() for ch in s):
        return ""
    if not re.fullmatch(r"[A-Za-z]+(?:[ '-][A-Za-z]+){0,2}", s):
        return ""
    low = s.lower()
    if low in AFFIX_OR_FRAGMENT_WORDS or not VOWEL_RE.search(s):
        return ""
    if low.startswith(("to ", "plural ", "archaic ", "obsolete ")):
        return ""
    return s


def clean_french_term(raw: str) -> str:
    orig = str(raw or "").strip()
    if not orig or orig.startswith("-") or orig.endswith("-"):
        return ""
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", orig)
    s = re.sub(r"\{\{[^}]*\}\}", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = s.replace("’", "'").strip()
    if not s or s.startswith("-") or s.endswith("-"):
        return ""
    s = s.strip(" .,:;!?\"'/")
    s = re.sub(r"\s+", " ", s).strip()
    if not s or len(s) < 3 or len(s) > 32:
        return ""
    if any(ch.isdigit() for ch in s) or not any(ch.islower() for ch in s):
        return ""
    if len(s.split(" ")) > 3:
        return ""
    if not re.fullmatch(
        r"[A-Za-zÀ-ÖØ-öø-ÿœŒ]+(?:[ '-][A-Za-zÀ-ÖØ-öø-ÿœŒ]+){0,2}",
        s,
    ):
        return ""
    low = norm_latin(s)
    if low in AFFIX_OR_FRAGMENT_WORDS or not VOWEL_RE.search(s):
        return ""
    return s


def is_safe_chinese(zh: str) -> bool:
    for bad in ZH_BLOCK_SUBSTRS:
        if bad in zh:
            return False
    return True


def fix_cedict_pinyin(py_raw: str) -> str:
    syllables = str(py_raw or "").strip().split()
    if not syllables:
        return ""
    fixed = []
    for syl in syllables:
        if any(ch.isupper() or ch.isdigit() for ch in syl):
            return ""
        nfd = unicodedata.normalize("NFD", syl.lower())
        tone = 0
        base_chars = []
        for ch in nfd:
            if ch in TONE_CHARS:
                tone = TONE_CHARS[ch]
            elif ch == "\u0308":
                base_chars.append(ch)
            elif unicodedata.category(ch) == "Mn":
                return ""
            else:
                base_chars.append(ch)
        base = unicodedata.normalize("NFC", "".join(base_chars))
        if not re.fullmatch(r"[a-züê]+", base):
            return ""
        if tone == 0:
            fixed.append(base)
            continue
        idx = -1
        if "a" in base:
            idx = base.index("a")
        elif "e" in base:
            idx = base.index("e")
        elif "ou" in base:
            idx = base.index("o")
        else:
            for i in range(len(base) - 1, -1, -1):
                if base[i] in "iouüê":
                    idx = i
                    break
        if idx < 0:
            return ""
        fixed.append(
            unicodedata.normalize("NFC", base[: idx + 1] + ACCENTS[tone] + base[idx + 1 :])
        )
    out = " ".join(fixed)
    return out if PINYIN_LATIN_RE.fullmatch(out) else ""


def load_core_vocab():
    out = subprocess.check_output(
        [
            "node",
            "-e",
            'global.window={}; require("./assets/vocabulary.js"); console.log(JSON.stringify(window.BabyVocabulary))',
        ],
        cwd=ROOT,
    )
    vocab = json.loads(out)
    categories = vocab["categories"]
    core_words = vocab["words"]
    core_pairs = set()
    for w in core_words:
        zh = w["zh"]
        for alias in w.get("aliases", [w["en"]]):
            core_pairs.add((norm_latin(alias), zh))
        core_pairs.add((norm_latin(w["en"]), zh))

    cat_emojis: dict[str, list[str]] = {c: [] for c in categories}
    keyword_emoji: list[tuple[re.Pattern[str], str, str]] = []
    seen_kw = set()
    for w in core_words:
        e = w["emoji"]
        if e in BANNED_EMOJIS:
            continue
        cps = [ord(c) for c in e]
        if all(cp < 0x1F900 for cp in cps) and "\u200d" not in e:
            if e not in cat_emojis[w["category"]]:
                cat_emojis[w["category"]].append(e)
            en_l = w["en"].lower()
            if len(en_l) >= 3 and " " not in en_l and en_l not in seen_kw:
                seen_kw.add(en_l)
                stem = en_l[:-1] if en_l.endswith("s") and len(en_l) >= 4 else en_l
                keyword_emoji.append(
                    (re.compile(r"\b" + re.escape(stem) + r"s?\b", re.IGNORECASE), e, w["category"])
                )

    return categories, core_pairs, cat_emojis, keyword_emoji


def _word_re(words: tuple[str, ...]) -> re.Pattern[str]:
    return re.compile(r"\b(?:" + "|".join(re.escape(w) for w in words) + r")\b", re.IGNORECASE)


CAT_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("Animals", _word_re((
        "animal", "animals", "mammal", "mammals", "bird", "birds", "fish",
        "insect", "insects", "reptile", "reptiles", "amphibian", "butterfly",
        "whale", "dolphin", "shark", "eagle", "sparrow", "owl", "frog",
        "turtle", "deer", "fox", "bear", "wolf", "tiger", "lion", "horse",
        "sheep", "goat", "rabbit", "mouse", "squirrel", "beetle", "bee",
        "ant", "spider", "crab", "octopus", "penguin", "swan", "duck",
        "goose", "feathered", "wildlife", "creature", "gerbil", "hamster",
        "rodent", "canary", "parrot", "falcon", "hawk", "salamander",
        "lizard", "salmon", "trout", "lobster", "shrimp", "zoology",
        "species", "genus", "birdsong", "feather", "beak", "herd", "flock",
    ))),
    ("Food", _word_re((
        "fruit", "fruits", "vegetable", "vegetables", "food", "dish", "meal",
        "bread", "cake", "soup", "rice", "noodle", "noodles", "pasta", "cheese",
        "milk", "juice", "tea", "coffee", "honey", "sugar", "flour", "butter",
        "spice", "herb", "pepper", "salt", "edible", "breakfast", "lunch",
        "dinner", "dessert", "snack", "cookie", "biscuit", "berry", "melon",
        "apple", "pear", "peach", "cherry", "banana", "lemon", "orange",
        "grape", "grapes", "raisin", "raisins", "plum", "apricot", "mango",
        "kiwi", "pineapple", "strawberry", "blueberry", "watermelon", "coconut",
        "avocado", "cucumber", "lettuce", "broccoli", "corn", "pea", "peas",
        "potato", "tomato", "carrot", "onion", "garlic", "mushroom", "egg",
        "nut", "bean", "sesame", "grain", "wheat", "oat", "barley", "grocer",
        "bakery", "pastry", "sauce", "olive", "salad", "sandwich", "culinary",
        "cooking", "bake", "roast", "cuisine", "flavor", "flavour", "sweetness",
    ))),
    ("Weather and time", _word_re((
        "weather", "season", "seasons", "spring", "summer", "autumn", "winter",
        "rain", "snow", "wind", "storm", "thunder", "lightning", "cloud",
        "fog", "mist", "frost", "temperature", "climate", "morning", "evening",
        "noon", "midnight", "hour", "minute", "second", "week", "month",
        "year", "century", "decade", "today", "tomorrow", "yesterday",
        "calendar", "dawn", "dusk", "sunset", "sunrise", "night", "typhoon",
        "hurricane", "breeze", "drizzle", "rainbow", "sunshine", "duration",
        "epoch", "era", "schedule", "annual", "daily", "monthly", "weekly",
    ))),
    ("Numbers", _word_re((
        "number", "numbers", "numeral", "digit", "integer", "fraction",
        "percent", "percentage", "dozen", "hundred", "thousand", "million",
        "billion", "zero", "count", "counting", "arithmetic", "ordinal",
        "quantity", "double", "triple", "pair", "duo", "triple", "quadruple",
        "half", "quarter", "multiple", "decimal", "ratio", "proportion",
    ))),
    ("Colors", _word_re((
        "color", "colour", "red", "blue", "green", "yellow", "purple",
        "orange", "pink", "brown", "black", "white", "gray", "grey", "hue",
        "shade", "tint", "scarlet", "crimson", "emerald", "azure", "violet",
        "golden", "silver", "circle", "square", "triangle", "rectangle",
        "polygon", "oval", "shape", "north", "south", "east", "west",
        "bright", "vivid", "pastel", "monochrome", "stripe", "striped",
    ))),
    ("Explore & investigate", _word_re((
        "science", "scientific", "biology", "physics", "chemistry", "astronomy",
        "geology", "math", "mathematics", "geometry", "algebra", "calculus",
        "equation", "atom", "molecule", "electron", "proton", "energy",
        "gravity", "magnet", "orbit", "planet", "galaxy", "star", "telescope",
        "microscope", "experiment", "theory", "hypothesis", "formula",
        "algorithm", "computer", "computing", "software", "program", "network",
        "circuit", "voltage", "electric", "electricity", "optics", "spectrum",
        "cell", "gene", "dna", "fossil", "mineral", "crystal", "element",
        "oxygen", "hydrogen", "carbon", "nitrogen", "research", "laboratory",
        "measurement", "angle", "diameter", "semantics", "linguistics",
        "hydrolysis", "lexicon", "dictionary", "theorem", "logic", "compute",
        "information", "data", "signal", "wave", "frequency", "velocity",
        "acceleration", "momentum", "force", "mass", "density", "volume",
        "radius", "symmetry", "matrix", "vector", "function", "variable",
        "syntax", "grammar", "phonetics", "philosophy", "economics", "law",
        "legal", "justice", "museum", "history", "historical", "archaeology",
    ))),
    ("Nature", _word_re((
        "plant", "plants", "tree", "trees", "flower", "flowers", "leaf",
        "leaves", "forest", "wood", "mountain", "river", "ocean", "sea",
        "lake", "waterfall", "valley", "desert", "island", "volcano",
        "earth", "soil", "stone", "sand", "coast", "beach", "meadow",
        "hill", "canyon", "glacier", "stream", "pond", "seed", "root",
        "branch", "grass", "moss", "fern", "sun", "moon", "landslide",
        "landscape", "horizon", "tide", "coral", "botany", "bloom",
        "blossom", "petal", "bark", "trunk", "cliff", "peak", "plateau",
    ))),
    ("Home", _word_re((
        "house", "home", "room", "kitchen", "bedroom", "bathroom", "garden",
        "furniture", "table", "chair", "bed", "sofa", "lamp", "curtain",
        "carpet", "rug", "pillow", "blanket", "towel", "shelf", "cabinet",
        "drawer", "stove", "oven", "fridge", "sink", "mirror", "door",
        "roof", "floor", "ceiling", "wall", "stairs", "mat", "cushion",
        "household", "domestic", "laundry", "broom", "kettle", "cupboard",
    ))),
    ("Places", _word_re((
        "city", "town", "village", "country", "region", "park", "school",
        "library", "hospital", "station", "airport", "harbor", "harbour",
        "port", "bridge", "road", "street", "avenue", "market", "shop",
        "store", "restaurant", "hotel", "theater", "theatre", "cinema",
        "stadium", "farm", "castle", "palace", "temple", "building", "place",
        "office", "factory", "campus", "university", "college", "plaza",
        "neighborhood", "neighbourhood", "district", "province", "capital",
    ))),
    ("Feelings", _word_re((
        "feeling", "feelings", "emotion", "emotions", "happy", "joy",
        "cheerful", "calm", "peaceful", "sad", "sorrow", "angry", "proud",
        "brave", "kind", "gentle", "curious", "excited", "surprised",
        "worried", "shy", "grateful", "hopeful", "confident", "patient",
        "friendly", "warmth", "delight", "wonder", "happiness", "courage",
        "gratitude", "affection", "empathy", "optimism", "serene", "merry",
    ))),
    ("People", _word_re((
        "person", "people", "child", "children", "baby", "parent", "mother",
        "father", "sister", "brother", "friend", "neighbor", "neighbour",
        "teacher", "student", "doctor", "nurse", "artist", "musician",
        "scientist", "engineer", "pilot", "farmer", "chef", "baker",
        "painter", "writer", "author", "poet", "singer", "dancer", "athlete",
        "team", "family", "human", "body", "hand", "foot", "head", "eye",
        "ear", "nose", "mouth", "hair", "arm", "leg", "finger", "shoulder",
        "smile", "orchestra", "choir", "citizen", "worker", "craftsman",
        "scholar", "pupil", "mentor", "companion", "relative",
    ))),
    ("Actions", _word_re((
        "walk", "run", "jump", "swim", "climb", "fly", "write", "read",
        "draw", "paint", "sing", "dance", "build", "create", "learn",
        "teach", "study", "explore", "discover", "help", "share", "give",
        "receive", "open", "close", "clean", "cook", "grow", "listen",
        "speak", "talk", "answer", "ask", "think", "remember", "imagine",
        "play", "laugh", "travel", "visit", "move", "carry", "hold", "make",
        "work", "organize", "organise", "arrange", "repair", "fix", "solve",
        "measure", "observe", "compare", "connect", "protect", "prepare",
    ))),
    ("Things", _word_re((
        "music", "instrument", "piano", "guitar", "violin", "drum", "flute",
        "book", "paper", "pen", "pencil", "brush", "toy", "game", "puzzle",
        "ball", "kite", "bicycle", "train", "car", "bus", "boat", "ship",
        "airplane", "aeroplane", "rocket", "tool", "hammer", "sledgehammer",
        "scissors", "cutter", "wrench", "spanner", "key", "lock", "clock",
        "watch", "camera", "bag", "backpack", "hat", "coat", "shirt", "shoe",
        "dress", "umbrella", "cup", "plate", "bowl", "spoon", "fork", "gift",
        "bell", "wheel", "gear", "machine", "bottle", "notebook", "envelope",
        "device", "apparatus", "container", "vehicle", "cloth", "fabric",
    ))),
]

VERB_INF_RE = re.compile(r"(?:^|\b)(?:to |transitive:|intransitive:|verb\b)", re.IGNORECASE)
FR_VERB_RE = re.compile(r"^[a-zà-öø-ÿœ]+(?:er|ir|re|oir)$", re.IGNORECASE)


def classify_category(
    en: str,
    fr: str,
    sense: str,
    categories: list[str],
    keyword_emoji: list[tuple[re.Pattern[str], str, str]],
) -> str:
    # Check headword first (highest precision), then core keyword category, then concise sense.
    for cat, pat in CAT_RULES:
        if pat.search(en):
            return cat
    for pat, _emoji, kw_cat in keyword_emoji:
        if pat.search(en):
            return kw_cat
    for cat, pat in CAT_RULES:
        if sense and pat.search(sense):
            return cat
    if " " in en:
        return "Phrases"
    if (sense and VERB_INF_RE.search(sense)) or FR_VERB_RE.match(fr):
        return "Actions"
    if en.endswith(("tion", "sion", "ment", "ness", "ity")):
        return "Explore & investigate"
    if en.endswith(("er", "or", "ist", "ian")) and len(en) >= 5:
        return "People"
    return "More"


def pick_emoji(
    en: str,
    cat: str,
    cat_emojis: dict[str, list[str]],
    keyword_emoji: list[tuple[re.Pattern[str], str, str]],
    idx_seed: int,
) -> str:
    for pat, emoji, _kw_cat in keyword_emoji:
        if pat.search(en):
            return emoji
    pool = cat_emojis.get(cat) or cat_emojis["More"]
    return pool[idx_seed % len(pool)]


def compute_pinyin_batch(zh_list: list[str]) -> dict[str, str]:
    unique_zh = sorted(set(zh_list))
    js = f"""
const pp = require({json.dumps(str(PINYIN_PRO_PATH))});
const fs = require("fs");
const items = JSON.parse(fs.readFileSync(0, "utf8"));
const out = {{}};
for (const zh of items) {{
  out[zh] = pp.pinyin(zh);
}}
process.stdout.write(JSON.stringify(out));
"""
    res = subprocess.run(
        ["node", "-e", js],
        input=json.dumps(unique_zh, ensure_ascii=False),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(res.stdout)


def main() -> None:
    categories, core_pairs, cat_emojis, keyword_emoji = load_core_vocab()
    cat_index = {c: i for i, c in enumerate(categories)}

    en_fr = json.loads((DICT_DIR / "en-fr.json").read_text("utf-8"))
    en_zh = json.loads((DICT_DIR / "en-zh.json").read_text("utf-8"))
    fr_zh = json.loads((DICT_DIR / "fr-zh.json").read_text("utf-8"))
    fr_en = json.loads((DICT_DIR / "fr-en.json").read_text("utf-8"))
    zh_en = json.loads((DICT_DIR / "zh-en.json").read_text("utf-8"))
    zh_fr = json.loads((DICT_DIR / "zh-fr.json").read_text("utf-8"))
    cedict = json.loads(CEDICT_PATH.read_text("utf-8"))

    trad_to_simp: dict[str, str] = {}
    simp_to_trads: dict[str, set[str]] = {}
    simp_set: set[str] = set()
    cedict_meaning: dict[str, str] = {}
    cedict_pinyin: dict[str, str] = {}
    cedict_en_phrases: dict[str, list[str]] = {}

    for s, t, py, m in cedict:
        if not HAN_1_6_RE.fullmatch(s):
            continue
        simp_set.add(s)
        trad_to_simp.setdefault(t, s)
        simp_to_trads.setdefault(s, set()).add(t)
        if s not in cedict_meaning:
            cedict_meaning[s] = m
        if s not in cedict_pinyin:
            clean_py = fix_cedict_pinyin(py)
            if clean_py:
                cedict_pinyin[s] = clean_py
        plist = cedict_en_phrases.setdefault(s, [])
        for part in re.split(r"[·;/]", m):
            # Only strip trailing parenthetical notes; skip leading domain tags like "(military) science"
            if re.match(r"^\s*\(", part):
                continue
            part = re.sub(r"\([^)]*\)\s*$", "", part).strip()
            part = re.sub(r"^to\s+", "", part, flags=re.IGNORECASE).strip()
            ec = clean_english_term(part)
            if ec and ec not in plist:
                plist.append(ec)

    # Prebuild normalized reverse lookup tables for strict cross-verification (preserving French accents!).
    en_to_fr: dict[str, set[str]] = {}
    for k, rows in en_fr.items():
        kl = norm_latin(k)
        s = en_to_fr.setdefault(kl, set())
        for _, tr in rows:
            for cand in tr.split("|"):
                fc = clean_french_term(cand)
                if fc:
                    s.add(norm_keep_accents(fc))

    fr_to_en: dict[str, set[str]] = {}
    for k, rows in fr_en.items():
        kl = norm_keep_accents(k)
        s = fr_to_en.setdefault(kl, set())
        for _, tr in rows:
            for cand in tr.split("|"):
                ec = clean_english_term(cand)
                if ec:
                    s.add(norm_latin(ec))

    ef_bidir: dict[str, list[str]] = {}
    for e_n, frs in en_to_fr.items():
        for f_n in frs:
            if e_n in fr_to_en.get(f_n, ()):
                ef_bidir.setdefault(e_n, []).append(f_n)

    def resolve_zh_raw(raw_zh: str) -> str:
        for p in str(raw_zh or "").split("|"):
            c = clean_chinese_gloss(p)
            if not c:
                continue
            if c in simp_set and HAN_1_6_RE.fullmatch(c):
                return c
            mapped = trad_to_simp.get(c, "")
            if mapped in simp_set and HAN_1_6_RE.fullmatch(mapped):
                return mapped
        return ""

    en_to_zh: dict[str, set[str]] = {}
    for k, rows in en_zh.items():
        kl = norm_latin(k)
        s = en_to_zh.setdefault(kl, set())
        for _, tr in rows:
            for p in tr.split("|"):
                z = resolve_zh_raw(p)
                if z:
                    s.add(z)

    fr_to_zh: dict[str, set[str]] = {}
    for k, rows in fr_zh.items():
        kl = norm_keep_accents(k)
        s = fr_to_zh.setdefault(kl, set())
        for _, tr in rows:
            for p in tr.split("|"):
                z = resolve_zh_raw(p)
                if z:
                    s.add(z)

    zh_to_en: dict[str, set[str]] = {}
    for k, rows in zh_en.items():
        z = resolve_zh_raw(k.split("/")[0])
        if not z:
            continue
        s = zh_to_en.setdefault(z, set())
        for _, tr in rows:
            for cand in tr.split("|"):
                ec = clean_english_term(cand)
                if ec:
                    s.add(norm_latin(ec))

    zh_to_fr: dict[str, set[str]] = {}
    for k, rows in zh_fr.items():
        z = resolve_zh_raw(k.split("/")[0])
        if not z:
            continue
        s = zh_to_fr.setdefault(z, set())
        for _, tr in rows:
            for cand in tr.split("|"):
                fc = clean_french_term(cand)
                if fc:
                    s.add(norm_keep_accents(fc))

    def zh_is_safe(zh: str) -> bool:
        if not is_safe_chinese(zh):
            return False
        c_mean = cedict_meaning.get(zh, "")
        if c_mean and not is_safe_latin("word", c_mean):
            return False
        for key in (zh, *simp_to_trads.get(zh, ())):
            for entry_list in (zh_en.get(key, ()), zh_fr.get(key, ())):
                for s_txt, t_txt in entry_list[:4]:
                    if not is_safe_latin("word", f"{s_txt} {t_txt}"):
                        return False
        return True

    safe_zh_cache: dict[str, bool] = {}

    def check_zh_safe(zh: str) -> bool:
        res = safe_zh_cache.get(zh)
        if res is None:
            res = zh_is_safe(zh)
            safe_zh_cache[zh] = res
        return res

    def first_clean_term(trans_str: str, sense: str, cleaner) -> str:
        if not is_safe_latin("word", f"{sense} {trans_str}"):
            return ""
        for cand in trans_str.split("|"):
            c = cleaner(cand)
            if c and is_safe_latin(c):
                return c
        return ""

    candidates: list[tuple[int, str, str, str, str]] = []

    # Pass 1: Strict sense-aligned en-zh x en-fr + Chinese reverse verification (eliminates pivot bugs!)
    for en_key in sorted(set(en_zh) & set(en_fr)):
        en_clean = clean_english_term(en_key)
        if not en_clean or not is_safe_latin(en_clean):
            continue
        en_n = norm_latin(en_clean)

        fr_by_sense: dict[str, list[tuple[str, str]]] = {}
        for fsense, ftrans in en_fr[en_key]:
            if not fsense:
                continue
            fc = first_clean_term(ftrans, fsense, clean_french_term)
            if fc:
                fr_by_sense.setdefault(fsense, []).append((fc, fsense))

        if not fr_by_sense:
            continue

        for zsense, ztrans in en_zh[en_key]:
            if not zsense or zsense not in fr_by_sense:
                continue
            if not is_safe_latin(en_clean, zsense):
                continue
            for zcand in ztrans.split("|"):
                zh_clean = resolve_zh_raw(zcand)
                if not zh_clean or not check_zh_safe(zh_clean):
                    continue
                ced_ens = {norm_latin(x) for x in cedict_en_phrases.get(zh_clean, ())}
                en_confirmed = (en_n in zh_to_en.get(zh_clean, ())) or (en_n in ced_ens)
                for fr_pick, _ in fr_by_sense[zsense]:
                    fr_n = norm_keep_accents(fr_pick)
                    fr_confirmed = (fr_n in zh_to_fr.get(zh_clean, ())) or (
                        zh_clean in fr_to_zh.get(fr_n, ())
                    )
                    ef_confirmed = (fr_n in en_to_fr.get(en_n, ())) or (
                        en_n in fr_to_en.get(fr_n, ())
                    )
                    # Require reverse Chinese confirmation AND EN<->FR link
                    if en_confirmed and ef_confirmed:
                        prio = 0 if (fr_confirmed and ef_confirmed and en_clean[0].islower()) else 1
                        if " " in en_clean:
                            prio += 1
                        candidates.append((prio, en_clean, fr_pick, zh_clean, zsense))

    # Pass 2: Strict sense-aligned fr-zh x fr-en + Chinese reverse verification
    for fr_key in sorted(set(fr_zh) & set(fr_en)):
        fr_clean = clean_french_term(fr_key)
        if not fr_clean or not is_safe_latin(fr_clean):
            continue
        fr_n = norm_keep_accents(fr_clean)

        en_by_sense: dict[str, list[str]] = {}
        for esense, etrans in fr_en[fr_key]:
            if not esense:
                continue
            ec = first_clean_term(etrans, esense, clean_english_term)
            if ec:
                en_by_sense.setdefault(esense, []).append(ec)

        if not en_by_sense:
            continue

        for zsense, ztrans in fr_zh[fr_key]:
            if not zsense or zsense not in en_by_sense:
                continue
            if not is_safe_latin(fr_clean, zsense):
                continue
            for zcand in ztrans.split("|"):
                zh_clean = resolve_zh_raw(zcand)
                if not zh_clean or not check_zh_safe(zh_clean):
                    continue
                ced_ens = {norm_latin(x) for x in cedict_en_phrases.get(zh_clean, ())}
                fr_confirmed = fr_n in zh_to_fr.get(zh_clean, ())
                for en_pick in en_by_sense[zsense]:
                    en_n = norm_latin(en_pick)
                    en_confirmed = (
                        (en_n in zh_to_en.get(zh_clean, ()))
                        or (en_n in ced_ens)
                        or (zh_clean in en_to_zh.get(en_n, ()))
                    )
                    if en_confirmed and (
                        fr_n in en_to_fr.get(en_n, ()) or en_n in fr_to_en.get(fr_n, ())
                    ):
                        prio = 1 if (en_pick[0].islower() and fr_clean[0].islower()) else 2
                        candidates.append((prio, en_pick, fr_clean, zh_clean, zsense))

    # Pass 3: Direct zh-en & zh-fr (non-pivoted) verified by exact sense match OR EN<->FR link
    for zh_key in sorted(set(zh_en) & set(zh_fr)):
        zh_clean = resolve_zh_raw(zh_key.split("/")[0])
        if not zh_clean or not check_zh_safe(zh_clean):
            continue
        c_mean = cedict_meaning.get(zh_clean, "")
        ced_ens = {norm_latin(x) for x in cedict_en_phrases.get(zh_clean, ())}

        en_opts: list[tuple[str, str]] = []
        for esense, etrans in zh_en[zh_key]:
            if not is_safe_latin("word", f"{esense} {etrans}"):
                continue
            for cand in etrans.split("|"):
                ec = clean_english_term(cand)
                if ec and is_safe_latin(ec):
                    en_opts.append((esense, ec))

        fr_opts: list[tuple[str, str]] = []
        for fsense, ftrans in zh_fr[zh_key]:
            if not is_safe_latin("word", f"{fsense} {ftrans}"):
                continue
            for cand in ftrans.split("|"):
                fc = clean_french_term(cand)
                if fc and is_safe_latin(fc):
                    fr_opts.append((fsense, fc))

        if not en_opts or not fr_opts:
            continue

        for esense, en_pick in en_opts:
            en_n = norm_latin(en_pick)
            for fsense, fr_pick in fr_opts:
                fr_n = norm_keep_accents(fr_pick)
                sense_ok = bool(esense and fsense and esense == fsense)
                ef_one = (fr_n in en_to_fr.get(en_n, ())) or (en_n in fr_to_en.get(fr_n, ()))
                ef_bi = (fr_n in en_to_fr.get(en_n, ())) and (en_n in fr_to_en.get(fr_n, ()))
                ced_or_zh_ok = (en_n in ced_ens) or (zh_clean in en_to_zh.get(en_n, ()))
                if ef_bi or (ef_one and (sense_ok or ced_or_zh_ok or zh_clean in fr_to_zh.get(fr_n, ()))):
                    sense_ctx = esense or fsense or c_mean
                    prio = 1 if (ef_bi and ced_or_zh_ok) else 2
                    if not (en_pick[0].islower() and fr_pick[0].islower()):
                        prio += 1
                    candidates.append((prio, en_pick, fr_pick, zh_clean, sense_ctx))

    # Pass 4: Verified CC-CEDICT + bidirectional EN<->FR + Chinese/sense alignment
    fr_case_map: dict[str, str] = {}
    en_fr_senses: dict[str, list[tuple[str, str]]] = {}
    for k, rows in en_fr.items():
        kl = norm_latin(k)
        for fsense, tr in rows:
            for cand in tr.split("|"):
                fc = clean_french_term(cand)
                if fc:
                    fn = norm_keep_accents(fc)
                    fr_case_map.setdefault(fn, fc)
                    en_fr_senses.setdefault(kl, []).append((norm_latin(fsense), fn))

    for zh_clean in sorted(cedict_en_phrases):
        if not check_zh_safe(zh_clean):
            continue
        c_mean = cedict_meaning.get(zh_clean, "")
        c_tokens = {t for t in TOKEN_RE.findall(norm_latin(c_mean)) if len(t) >= 4}
        for en_pick in cedict_en_phrases[zh_clean]:
            if not is_safe_latin(en_pick, c_mean):
                continue
            en_n = norm_latin(en_pick)
            frs = ef_bidir.get(en_n)
            if not frs:
                continue
            sense_list = en_fr_senses.get(en_n, ())
            for fr_n in frs:
                fr_disp = fr_case_map.get(fr_n, fr_n)
                if not is_safe_latin(fr_disp, c_mean):
                    continue
                if fr_n in zh_to_fr.get(zh_clean, ()) or zh_clean in fr_to_zh.get(fr_n, ()):
                    candidates.append((1, en_pick, fr_disp, zh_clean, c_mean))
                    break
                # Check if sense in en_fr overlaps with CC-CEDICT gloss OR en_fr has <= 2 senses and zh confirmed
                sense_overlap = any(
                    fn == fr_n and (not fs or (c_tokens & set(TOKEN_RE.findall(fs))))
                    for fs, fn in sense_list
                )
                zh_conf = (zh_clean in en_to_zh.get(en_n, ())) or (en_n in zh_to_en.get(zh_clean, ()))
                if zh_conf and (sense_overlap or len(frs) == 1):
                    candidates.append((2, en_pick, fr_disp, zh_clean, c_mean))
                    break
                if len(frs) == 1 and len(sense_list) <= 2 and (en_n in zh_to_en.get(zh_clean, ()) or c_tokens):
                    candidates.append((3, en_pick, fr_disp, zh_clean, c_mean))
                    break

    candidates.sort(
        key=lambda item: (
            item[0],
            0 if item[1][0].islower() else 1,
            0 if " " not in item[1] else 1,
            len(item[1]),
            item[1].lower(),
            item[3],
        )
    )

    seen_en_zh = set(core_pairs)
    seen_zh_en = set()
    en_count: dict[str, int] = {}
    zh_count: dict[str, int] = {}

    preliminary = []
    need_pinyin_pro = []
    for _prio, en, fr, zh, sense_ctx in candidates:
        en_n = norm_latin(en)
        fr_n = norm_latin(fr)
        if not en_n or not fr_n:
            continue
        if (en_n, zh) in seen_en_zh or (zh, en_n) in seen_zh_en:
            continue
        if en_count.get(en_n, 0) >= 4 or zh_count.get(zh, 0) >= 4:
            continue
        if not is_safe_latin(en, sense_ctx) or not is_safe_latin(fr, sense_ctx):
            continue
        # Ensure straight-apostrophe lookup works in both en_fr[en] and fr_en[fr]
        en_low = en.lower()
        fr_low = fr.lower()
        has_ef_key = (
            (en_low in en_fr and any(fr_low in norm_keep_accents(tr) for _, tr in en_fr[en_low]))
            or (fr_low in fr_en and any(en_low in tr.replace("’", "'").lower() for _, tr in fr_en[fr_low]))
        )
        if not has_ef_key:
            continue

        seen_en_zh.add((en_n, zh))
        seen_zh_en.add((zh, en_n))
        en_count[en_n] = en_count.get(en_n, 0) + 1
        zh_count[zh] = zh_count.get(zh, 0) + 1

        if zh not in cedict_pinyin:
            need_pinyin_pro.append(zh)
        preliminary.append((en, fr, zh, sense_ctx))

    fallback_pinyin = compute_pinyin_batch(need_pinyin_pro) if need_pinyin_pro else {}

    entries = []
    by_cat: dict[str, int] = {}
    for en, fr, zh, sense_ctx in preliminary:
        py = cedict_pinyin.get(zh) or fallback_pinyin.get(zh, "").strip().lower()
        if not py or not PINYIN_LATIN_RE.fullmatch(py):
            continue
        cat = classify_category(en, fr, sense_ctx, categories, keyword_emoji)
        emoji = pick_emoji(en, cat, cat_emojis, keyword_emoji, len(entries))
        entries.append([cat_index[cat], emoji, en, fr, zh, py])
        by_cat[cat] = by_cat.get(cat, 0) + 1
        if len(entries) >= TARGET_EXTENDED_COUNT:
            break

    if len(entries) < 19500:
        raise RuntimeError(f"Expected >= 19,500 verified extended entries, got {len(entries)}")

    payload = {
        "categories": categories,
        "entries": entries,
    }
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Wrote {len(entries)} verified extended entries ({OUT_PATH.stat().st_size / 1024:.1f} KB) to {OUT_PATH}")
    for c in categories:
        print(f"  {c}: {by_cat.get(c, 0)}")


if __name__ == "__main__":
    main()
