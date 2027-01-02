# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness (DSH) के लिए एक पूर्णतः ऑफ़लाइन फ़्रेट रेटकार्ड वर्ज़निंग, कैरियर बिल ऑडिट, रिकवरी सारांश और विवाद/वर्कपेपर एक्सपोर्ट प्लगइन। बिना नेटवर्क या बाहरी मॉडल कॉल के स्थानीय रूप से पूर्णांक सेंट में अपेक्षित शुल्क की गणना करता है।

![dsh-freight-audit टूल कार्ड](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## परिचय

`dsh-freight-audit` 8 ऑफ़लाइन फ़्रेट ऑडिट टूल पंजीकृत करता है जिनमें ओवरलैप सुरक्षा के साथ वर्ज़न किए गए रेटकार्ड, शिपमेंट-दर-शिपमेंट CSV बिल ऑडिट (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), ओवरचार्ज/अंडरचार्ज रिकवरी सारांश, फ़ॉर्मूला-सुरक्षित विवाद CSV एक्सपोर्ट, `.xlsx` ऑडिट वर्कपेपर, ज़ोन रेट लुकअप, रेटकार्ड सत्यापन और 12-प्रकार के एक्सेसोरियल चेक शामिल हैं।

## त्वरित शुरुआत

1. अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### इंस्टॉल के बाद पहला प्रॉम्प्ट

> मेरे पास कैरियर बिलों का एक बैच है; रेटकार्ड के अनुसार प्रत्येक शिपमेंट का मिलान करें और ओवरचार्ज, अंडरचार्ज व रिकवरी राशि निकालें।

*(बंडल किया गया नमूना: `samples/quickstart/input/bills.csv`)*

2. बंडल किए गए सिंथेटिक क्विकस्टार्ट चेक को चलाएं (अंत में `quickstart ok` अपेक्षित है):

```bash
node samples/quickstart/run.mjs --check
```

3. पहले `freight_ratecard` से रेटकार्ड पंजीकृत करें, फिर `freight_audit` से बिल CSV ऑडिट करें और `freight_recovery_summary`, `freight_dispute` व `freight_export` चलाएं।

![dsh-freight-audit क्विकस्टार्ट आउटपुट](docs/assets/quickstart.png)

## मुख्य क्षमताएं

- **ओवरलैप सुरक्षा के साथ वर्ज़न किए गए रेटकार्ड**: `freight_ratecard` प्रभावी तिथि ओवरलैप (`E_FREIGHT_RATE_OVERLAP`) और डुप्लिकेट संस्करण (`E_FREIGHT_RATE_DUPLICATE`) को रोकता है।
- **पूर्णांक-सेंट ऑडिट और रिकवरी सारांश**: `freight_audit` अपेक्षित शुल्क व अंतर को स्थानीय `bills` तालिका में सहेजता है; `freight_recovery_summary` कुल ओवरचार्ज, अंडरचार्ज और शुद्ध रिकवरी का सारांश देता है।
- **विवाद CSV और `.xlsx` वर्कपेपर**: `freight_dispute` फ़ॉर्मूला-इंजेक्शन से सुरक्षित विवाद CSV बनाता है और `freight_export` `.xlsx` वर्कबुक लिखता है।
- **रीड-ओनली ऑडिट साइडकार**: `freight_zone_lookup`, `freight_ratecard_validate` और `freight_accessorial_check` (12 एक्सेसोरियल प्रकार)।

## कार्यप्रणाली

![dsh-freight-audit कार्यप्रवाह आरेख](docs/assets/dsh-freight-audit-flow-v5-light.svg)

बिल CSV और रेटकार्ड JSON स्थानीय इंजन में प्रवेश करते हैं, जो प्रत्येक शिपमेंट के लिए अपेक्षित राशि और `billed - expected` अंतर को `$DSH_HOME/storages/dsh-freight-audit` (`rates` व `bills`) में सहेजता है; दोनों R1 एक्सपोर्ट टूल `realpath` सीमा के भीतर `exports/` में लिखते हैं।

## कमांड, टूल और UI

यह प्लगइन 8 DSH टूल (R0 रीड-ओनली, R1 स्थानीय लेखन) पंजीकृत करता है:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | वर्ज़न किए गए कैरियर रेटकार्ड पंजीकृत व सूचीबद्ध करना |
| `freight_audit` | R1 (स्थानीय लेखन) | रेटकार्ड के विरुद्ध बिल CSV ऑडिट करना |
| `freight_zone_lookup` | R0 (रीड-ओनली) | सार्वजनिक ज़ोन सूची दरें खोजना |
| `freight_recovery_summary` | R0 (रीड-ओनली) | ओवरचार्ज, अंडरचार्ज और शुद्ध रिकवरी सारांश |
| `freight_dispute` | R1 (स्थानीय लेखन) | गैर-शून्य अंतर वाले बिलों का विवाद CSV एक्सपोर्ट |
| `freight_export` | R1 (स्थानीय लेखन) | `billed/expected/variance` `.xlsx` वर्कपेपर एक्सपोर्ट |
| `freight_ratecard_validate` | R0 (रीड-ओनली) | रेटकार्ड राशि, ईंधन प्रतिशत और तिथियों की जांच |
| `freight_accessorial_check` | R0 (रीड-ओनली) | 12 एक्सेसोरियल प्रकार, डुप्लिकेट और सीमा की जांच |

पूर्ण विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

कोई Schemastery `Config` कुंजी नहीं है; पर्यावरण चर से स्थानीय संग्रहण पथ बदला जा सकता है:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | स्थानीय संग्रहण रूट (`rates`, `bills`, `exports/`) |

अधिक जानकारी [docs/configuration.md](docs/configuration.md) में देखें।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **पूर्णतः ऑफ़लाइन**: कोई HTTP/DNS/WebSocket कॉल नहीं; TMS या कैरियर पोर्टल से नहीं जुड़ता और मूल इनपुट CSV नहीं बदलता।
- **पाथ ट्रैवर्सल और CSV फ़ॉर्मूला सुरक्षा**: एक्सपोर्ट फ़ाइल नाम `[A-Za-z0-9._-]{1,120}` और `realpath` के तहत `exports/` में सीमित रहते हैं; `=`, `+`, `-`, `@` से शुरू होने वाले सेल निष्क्रिय किए जाते हैं।
- **अल्फ़ा सीमाएं**: सिंथेटिक डेटा पर सत्यापित; औपचारिक दावों या कानूनी प्रक्रिया का विकल्प नहीं। अनुशंसित CSV आकार ≤ 5 MB।

## संगतता

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुकूल) · License: Apache-2.0
<!-- /automd:compat -->

रनटाइम निर्भरताएं: `fflate`, `xlsx`, `zod`।

## विस्तार और उन्नत उपयोग

- **लॉजिस्टिक्स AP पाइपलाइन**: `freight_ratecard_validate` व `freight_accessorial_check` से पूर्व-जांच के बाद `.xlsx` वर्कपेपर को `dsh-excel-reconcile` या `dsh-ap-three-way` के साथ जोड़ें।
- **क्लाइंट-वार पृथक्करण**: प्रत्येक इकाई या ऑडिट अवधि के लिए अलग `DSH_FREIGHT_HOME` सेट करें।

## FAQ

**क्या यह प्लगइन मेरी मूल कैरियर बिल CSV को बदलता है?**
नहीं। सभी डेटा और एक्सपोर्ट केवल `DSH_FREIGHT_HOME` और उसके `exports/` में लिखे जाते हैं।

**ज़ोन दरें और एक्सेसोरियल `freight_audit` में स्वतः क्यों नहीं जुड़ते?**
`freight_audit` केवल वज़न + ईंधन की निश्चित गणना करता है; ज़ोन लुकअप और एक्सेसोरियल जांच स्वतंत्र R0 टूल हैं।

**`E_FREIGHT_RATE_OVERLAP` या `E_FREIGHT_RATE_DUPLICATE` कैसे हल करें?**
जांचें कि पुराने रेटकार्ड में `effective_to` खाली तो नहीं है (`9999-12-31` माना जाता है); मौजूदा संस्करण अपडेट करने के लिए `replace: true` पास करें।

## इकोसिस्टम और अंतरसंचालनीयता

PerryLink DSH प्लगइन परिवार का हिस्सा, जो `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` और `dsh-deliverables` के साथ काम करता है। पूरी सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के अंतर्गत जारी।
