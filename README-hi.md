# dsh-freight-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | [Português](README-pt.md) | हिन्दी

DeepSeek Harness (DSH) के लिए ऑफ़लाइन मालभाड़ा रेटकार्ड वर्ज़निंग, वाहक बिल ऑडिटिंग, रिकवरी सारांश और विचलन/विवाद निर्यात प्लगइन। शून्य नेटवर्क या मॉडल कॉल के साथ स्थानीय रूप से पूर्णांक सेंट में अपेक्षित शुल्क की गणना करता है।

![dsh-freight-audit tool card](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## अवलोकन

`dsh-freight-audit` 8 ऑफ़लाइन टूल पंजीकृत करता है जो ओवरलैप सुरक्षा के साथ संस्करणित वाहक रेटकार्ड, शिपमेंट-दर-शिपमेंट CSV बिल ऑडिटिंग (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), पूर्णांक-सेंट विचलन ट्रैकिंग, ओवरचार्ज/अंडरचार्ज/शुद्ध रिकवरी सारांश, फ़ॉर्मूला-सुरक्षित विवाद CSV निर्यात, `.xlsx` ऑडिट वर्कपेपर, साथ ही केवल-पठन ज़ोन सूची-दर लुकअप, रेटकार्ड सत्यापन और 12-प्रकार के सहायक शुल्क जांच को कवर करते हैं। वर्तमान में सार्वजनिक सिंथेटिक फ़िक्स्चर के साथ `alpha` में है।

## त्वरित शुरुआत

1. अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

2. बंडल की गई सिंथेटिक क्विकस्टार्ट जांच चलाएँ (`quickstart ok` अपेक्षित):

```bash
node samples/quickstart/run.mjs --check
```

3. `freight_ratecard` से रेटकार्ड पंजीकृत करें, `freight_audit` से वाहक बिल ऑडिट करें, फिर `freight_recovery_summary`, `freight_dispute` और `freight_export` का उपयोग करके सारांश और निर्यात बनाएँ।

![dsh-freight-audit quickstart output](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **ओवरलैप सुरक्षा के साथ संस्करणित रेटकार्ड**: `freight_ratecard` वाहक रेटकार्ड सहेजता और सूचीबद्ध करता है, और ओवरलैप होने वाली प्रभावी तिथियों (`E_FREIGHT_RATE_OVERLAP`) तथा डुप्लिकेट `carrier+version` प्रविष्टियों (`replace: true` के बिना `E_FREIGHT_RATE_DUPLICATE`) को अस्वीकार करता है।
- **पूर्णांक-सेंट बिल ऑडिट और रिकवरी सारांश**: `freight_audit` स्थानीय `bills` तालिका में सेंट में अपेक्षित शुल्क और विचलन की गणना करता है; `freight_recovery_summary` केवल-पठन रूप से ओवरचार्ज, अंडरचार्ज और शुद्ध रिकवरी का सारांश निकालता है।
- **विवाद CSV और `.xlsx` वर्कपेपर निर्यात**: `freight_dispute` गैर-शून्य विचलन वाले शिपमेंट को फ़ॉर्मूला-इंजेक्शन-सुरक्षित CSV में निर्यात करता है; `freight_export` शिपमेंट-स्तरीय `billed/expected/variance` `.xlsx` वर्कबुक लिखता है।
- **केवल-पठन ऑडिट सहायक टूल**: `freight_zone_lookup` सार्वजनिक ज़ोन सूची दरें खोजता है, `freight_ratecard_validate` रेटकार्ड फ़ील्ड और तिथि विंडो जांचता है, और `freight_accessorial_check` 12 सहायक शुल्क प्रकार, पूर्णांक राशियाँ, डुप्लिकेट और सीमाएँ मान्य करता है।

## यह कैसे काम करता है

![dsh-freight-audit workflow diagram](docs/assets/dsh-freight-audit-flow-v5-light.svg)

बिल CSV और रेटकार्ड JSON स्थानीय इंजन में प्रवेश करते हैं, जो प्रति शिपमेंट `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` की गणना करता है और पूर्णांक-सेंट विचलन (`billed - expected`) को `$DSH_HOME/storages/dsh-freight-audit` (`rates` और `bills` तालिकाओं) में दर्ज करता है। दोनों R1 निर्यात टूल सख्त `realpath` नियंत्रण के तहत `exports/` में विवाद CSV और `.xlsx` वर्कपेपर लिखते हैं।

## कमांड, टूल और UI

यह प्लगइन 8 DSH टूल (R0 केवल-पठन, R1 स्थानीय लेखन) पंजीकृत करता है और कोई कस्टम Web UI या स्लैश कमांड नहीं जोड़ता:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | ओवरलैप/डुप्लिकेट जांच के साथ संस्करणित वाहक रेटकार्ड पंजीकृत या सूचीबद्ध करता है |
| `freight_audit` | R1 (स्थानीय लेखन) | रेटकार्ड के विरुद्ध बिल CSV ऑडिट करता है और अपेक्षित शुल्क व सेंट विचलन सहेजता है |
| `freight_zone_lookup` | R0 (केवल-पठन) | CSV से सार्वजनिक ज़ोन सूची दरें खोजता है (ऑडिट गणना से स्वतंत्र) |
| `freight_recovery_summary` | R0 (केवल-पठन) | वाहक/संस्करण के लिए ओवरचार्ज, अंडरचार्ज और शुद्ध रिकवरी का सारांश निकालता है |
| `freight_dispute` | R1 (स्थानीय लेखन) | गैर-शून्य विचलन शिपमेंट को फ़ॉर्मूला-सुरक्षित विवाद CSV में निर्यात करता है |
| `freight_export` | R1 (स्थानीय लेखन) | शिपमेंट-स्तरीय `billed/expected/variance` `.xlsx` वर्कपेपर निर्यात करता है |
| `freight_ratecard_validate` | R0 (केवल-पठन) | रेटकार्ड राशियाँ, ईंधन प्रतिशत, प्रभावी तिथियाँ और ओवरलैप मान्य करता है |
| `freight_accessorial_check` | R0 (केवल-पठन) | 12 सहायक शुल्क प्रकार, पूर्णांक सेंट, डुप्लिकेट और कुल सीमाएँ मान्य करता है |

पूर्ण फ़ील्ड स्कीमा, CSV हेडर और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

कोई Schemastery `Config` कुंजी नहीं खोली गई है; पर्यावरण चर के माध्यम से स्थानीय भंडारण रूट ओवरराइड करें:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | स्थानीय भंडारण रूट (`rates`, `bills` और `exports/`) |

रेटकार्ड स्कीमा, CSV हेडर और सहायक शुल्क प्रकारों के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **केवल ऑफ़लाइन**: शून्य HTTP, DNS या WebSocket कॉल; कभी TMS/वाहक पोर्टल से नहीं जुड़ता, कभी स्वचालित रूप से विवाद जमा नहीं करता और कभी मूल इनपुट CSV नहीं बदलता।
- **पथ ट्रैवर्सल और CSV फ़ॉर्मूला सुरक्षा**: निर्यात फ़ाइलनाम `[A-Za-z0-9._-]{1,120}` से मेल खाने चाहिए और `realpath` रिज़ॉल्यूशन के बाद `exports/` के भीतर रहने चाहिए (`E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`); विवाद CSV में `=`, `+`, `-` या `@` से शुरू होने वाले टेक्स्ट सेल के आगे `'` लगाया जाता है।
- **दायरा और Alpha सीमाएँ**: केवल सार्वजनिक/सिंथेटिक डेटा पर सत्यापित और औपचारिक वाहक दावों या कानूनी कार्यवाही का स्थान नहीं लेता; `freight_audit` केवल वज़न + ईंधन की गणना करता है (ज़ोन दरें और सहायक शुल्क अलग केवल-पठन टूल हैं); अनुशंसित बैच आकार ≤ 5 MB CSV।

## संगतता

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **5,592** (2026-10-31 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-freight-audit); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

रनटाइम निर्भरताएँ: `fflate`, `xlsx`, `zod`.

## विस्तार और उन्नत उपयोग

- **लॉजिस्टिक्स AP पाइपलाइन**: `freight_ratecard_validate` और `freight_accessorial_check` से अनुबंधों की पूर्व-जांच करें, फिर `freight_export` वर्कपेपर को `dsh-excel-reconcile` या `dsh-ap-three-way` में भेजें।
- **प्रति-क्लाइंट आइसोलेशन**: रेटकार्ड और निर्यात अलग रखने के लिए प्रति व्यावसायिक इकाई या ऑडिट अवधि `DSH_FREIGHT_HOME` सेट करें।

## सामान्य प्रश्न

**क्या प्लगइन मेरा मूल वाहक बिल CSV बदलता है?**
नहीं। बिल सत्र से पास किए जाते हैं और सभी संग्रहीत स्थिति तथा निर्यात `DSH_FREIGHT_HOME` और उसके `exports/` फ़ोल्डर में लिखे जाते हैं।

**ज़ोन सूची दरें या सहायक शुल्क `freight_audit` में स्वचालित रूप से क्यों नहीं जुड़ते?**
`freight_audit` रेटकार्ड से नियतात्मक वज़न + ईंधन शुल्क की गणना करता है; `freight_zone_lookup` और `freight_accessorial_check` जानबूझकर अलग R0 केवल-पठन जांच के रूप में रखे गए हैं।

**मैं `E_FREIGHT_RATE_OVERLAP` या `E_FREIGHT_RATE_DUPLICATE` कैसे हल करूँ?**
जांचें कि क्या किसी पुराने रेटकार्ड में `effective_to` छूटा है (जिसे `9999-12-31` तक खुला माना जाता है), या किसी मौजूदा `carrier+version` को जानबूझकर अपडेट करते समय `replace: true` पास करें।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

`dsh-freight-audit` PerryLink DSH आपूर्ति-श्रृंखला और वित्त सूट का मालभाड़ा बिलिंग ऑडिट घटक है, जो `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` और `dsh-deliverables` के साथ काम करता है। पूर्ण कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के तहत जारी। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
