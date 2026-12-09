import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMobileImport, mergeImportedSections, mobileTextFromClipboardHtml } from '../app/admin/components/mobiles/mobileImport.mjs';

const specs = [
  { name: 'Memory', subnames: ['Card Slot', 'Internal', 'Others'] },
  { name: 'Battery', subnames: ['Type', 'Charging'] },
];

test('imports compact Markdown while leaving manually entered fields untouched', () => {
  const text = `### 1. BASIC & SEO DETAILS
- **Mobile Name:** Oppo Reno 17
- **Release Date:** Coming Soon (Exp. release November 2026)
- **SEO Meta Description:** A 6.5" AMOLED phone.**Tags:** Oppo Reno 17, Android 17
### 2. RAM AND STORAGE
**Configuration****RAM****Storage**Configuration 112 GB256 GBConfiguration 212 GB512 GBConfiguration 316 GB512 GB
### 3. SPECIFICATIONS TABLE
**Category****Sub-specification****Value****MEMORY**Card SlotNo**MEMORY**Internal256GB 12GB RAM, 512GB 12GB RAM**MEMORY**OthersUFS**BATTERY**Type8000 mAh**BATTERY**Charging80W wired`;
  const result = parseMobileImport(text, specs);
  assert.deepEqual(result.fields, {
    metaDescription: 'A 6.5" AMOLED phone.', tags: ['Oppo Reno 17', 'Android 17'],
  });
  assert.deepEqual(result.sections.Memory.map(row => [row.title, row.description]), [
    ['Card Slot', 'No'], ['Internal', '256GB 12GB RAM, 512GB 12GB RAM'], ['Others', 'UFS'],
  ]);
  assert.equal(result.sections.Battery[1].description, '80W wired');
  assert.deepEqual(result.warnings, []);
});

test('imports the complete Reno17 example including multiline tags and all specification rows', () => {
  const text = `### 1. BASIC & SEO DETAILS
**Mobile Name:** Oppo Reno17
**Release Date:** Coming Soon (Exp. release 2026, November)
**SEO Meta Description:** Explore Oppo Reno17 full specs and features, including Snapdragon 7 Gen 4, 8000 mAh battery, 6.5-inch 120Hz AMOLED display, and triple 50MP OIS cameras.
**Tags:**
Oppo Reno17
Oppo Reno17 specs
Oppo Reno17 full specifications
Oppo Reno17 price
Oppo Reno17 features
Oppo Reno17 review
Oppo Snapdragon 7 Gen 4 phone
Oppo 8000 mAh battery phone
Oppo Reno 17 5G
Oppo Reno17 camera specs
### 2. RAM AND STORAGE
**Configuration****RAM****Storage**Configuration 112 GB256 GBConfiguration 212 GB512 GBConfiguration 316 GB512 GB
### 3. SPECIFICATIONS TABLE
**Category****Sub-specification****Value****MEMORY**Card SlotNo**MEMORY**Internal256GB 12GB RAM, 512GB 12GB RAM, 512GB 16GB RAM**MEMORY**OthersUFS**MISC**ColorsBlack, Blue, White**MISC**Models-**MISC**SAR-**MISC**SAR EU-**MISC**Others-**BATTERY**Type8000 mAh**BATTERY**Charging80W wired, 55W PPS, 44W/80W UFCS, 13.5W PD, Reverse wired**BATTERY**Talk time-**BATTERY**Others-**FEATURES**SensorsFingerprint (under display, optical), accelerometer, gyro, proximity, compass**FEATURES**Others-**COMMUNICATIONS**WLANWi-Fi 802.11 a/b/g/n/ac/6, dual-band**COMMUNICATIONS**Bluetooth5.4, A2DP, LE, aptX HD, LHDC 5**COMMUNICATIONS**PositioningGPS (L1+L5), BDS (B1I+B1c+B2a), GALILEO (E1+E5a), QZSS (L1+L5), NavIC (L5), GLONASS**COMMUNICATIONS**NFCYes**COMMUNICATIONS**RadioNo**COMMUNICATIONS**USBUSB Type-C 2.0, OTG**COMMUNICATIONS**Infrared portYes**COMMUNICATIONS**Others-**SOUND**LoudspeakerYes, with stereo speakers**SOUND**Audio Features-**SOUND**3.5 mm JackNo**SOUND**Others-**SELFIE CAMERA**ConfigurationSingle**SELFIE CAMERA**Single50 MP, f/2.0, 18mm, 100˚ (ultrawide), AF**SELFIE CAMERA**Dual-**SELFIE CAMERA**FeaturesPanorama, HDR**SELFIE CAMERA**Video4K@30/60fps, 1080p@30/60fps, gyro-EIS, HDR**SELFIE CAMERA**Others-**MAIN CAMERA**ConfigurationTriple**MAIN CAMERA**Single-**MAIN CAMERA**Dual-**MAIN CAMERA**Triple50 MP, f/1.8, 24mm (wide), PDAF, OIS; 50 MP, f/2.8, 80mm (telephoto), PDAF, OIS, 3.5x optical zoom; 50 MP, f/2.0, 16mm, 116˚ (ultrawide), AF**MAIN CAMERA**Quadra-**MAIN CAMERA**Penta-**MAIN CAMERA**FeaturesColor spectrum sensor, Multi-focus LED flash, HDR, panorama**MAIN CAMERA**Video4K@30/60fps, 1080p@30/60/120/240fps, gyro-EIS, HDR**MAIN CAMERA**Others-**PLATFORM**OSAndroid 17, ColorOS 17**PLATFORM**ChipsetQualcomm SM7750-AB Snapdragon 7 Gen 4 (4 nm)**PLATFORM**CPUOcta-core (1x2.8 GHz Cortex-720 & 4x2.4 GHz Cortex-720 & 3x1.8 GHz Cortex-520)**PLATFORM**GPUAdreno 722**PLATFORM**Others-**DISPLAY**TypeAMOLED, 1B colors, 120Hz, 3840Hz PWM**DISPLAY**Size6.5 inches, 103.6 cm2 (~94.6% screen-to-body ratio)**DISPLAY**Resolution1216 x 2640 pixels, 19.5:9 ratio (~447 ppi density)**DISPLAY**Protection-**DISPLAY**Others-**BODY**Dimensions-**BODY**Weight-**BODY**BuildGlass front, aluminum frame**BODY**SIMNano-SIM + Nano-SIM**BODY**Additional FeaturesIP68/IP69K dust tight and water resistant (high pressure water jets; immersible up to 1.5m for 30 min)**BODY**Others-**NETWORK**TechnologyGSM / HSPA / LTE / 5G**NETWORK**2G bandsGSM 850 / 900 / 1800 / 1900**NETWORK**3G bandsHSDPA 800 / 850 / 900 / 1700(AWS) / 2100**NETWORK**4G bandsLTE**NETWORK**5G bandsSA/NSA**NETWORK**SpeedHSPA, LTE, 5G**NETWORK**GPRS-**NETWORK**EDGE-**NETWORK**Others-`;
  const catalog = Object.entries({
    MEMORY: ['Card Slot', 'Internal', 'Others'],
    MISC: ['Colors', 'Models', 'SAR', 'SAR EU', 'Others'],
    BATTERY: ['Type', 'Charging', 'Talk time', 'Others'],
    FEATURES: ['Sensors', 'Others'],
    COMMUNICATIONS: ['WLAN', 'Bluetooth', 'Positioning', 'NFC', 'Radio', 'USB', 'Infrared port', 'Others'],
    SOUND: ['Loudspeaker', 'Audio Features', '3.5 mm Jack', 'Others'],
    'SELFIE CAMERA': ['Configuration', 'Single', 'Dual', 'Features', 'Video', 'Others'],
    'MAIN CAMERA': ['Configuration', 'Single', 'Dual', 'Triple', 'Quadra', 'Penta', 'Features', 'Video', 'Others'],
    PLATFORM: ['OS', 'Chipset', 'CPU', 'GPU', 'Others'],
    DISPLAY: ['Type', 'Size', 'Resolution', 'Protection', 'Others'],
    BODY: ['Dimensions', 'Weight', 'Build', 'SIM', 'Additional Features', 'Others'],
    NETWORK: ['Technology', '2G bands', '3G bands', '4G bands', '5G bands', 'Speed', 'GPRS', 'EDGE', 'Others'],
  }).map(([name, subnames]) => ({ name, subnames }));
  const result = parseMobileImport(text, catalog);
  assert.deepEqual(result.warnings, []);
  assert.equal(Object.values(result.sections).flat().length, 66);
  assert.equal(result.sections.MISC[3].title, 'SAR EU');
  assert.equal(result.sections.COMMUNICATIONS[5].description, 'USB Type-C 2.0, OTG');
  assert.equal(result.sections.NETWORK[5].description, 'HSPA, LTE, 5G');
  assert.equal(result.fields.metaDescription, 'Explore Oppo Reno17 full specs and features, including Snapdragon 7 Gen 4, 8000 mAh battery, 6.5-inch 120Hz AMOLED display, and triple 50MP OIS cameras.');
  assert.equal(result.fields.tags.length, 10);
  assert.equal(result.fields.tags[0], 'Oppo Reno17');
  assert.equal(result.fields.tags[9], 'Oppo Reno17 camera specs');
  assert.deepEqual(Object.keys(result.fields).sort(), ['metaDescription', 'tags']);
});

test('reads bold and inline specification headings from pasted text', () => {
  for (const heading of ['**3. SPECIFICATIONS TABLE**\n', '3. SPECIFICATIONS TABLE']) {
    const result = parseMobileImport(`${heading}**Category****Sub-specification****Value****MEMORY**Card SlotNo`, specs);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.sections.Memory[0].description, 'No');
  }
});

test('stops multiline tags at a bold section heading', () => {
  const result = parseMobileImport('**Tags:**\nOppo Reno17\nOppo Reno17 specs\n**3. SPECIFICATIONS TABLE**\n**MEMORY**Card SlotNo', specs);
  assert.deepEqual(result.fields.tags, ['Oppo Reno17', 'Oppo Reno17 specs']);
  assert.equal(result.sections.Memory[0].description, 'No');
});

test('preserves bold category boundaries from rendered clipboard HTML', () => {
  const text = value => ({ nodeType: 3, nodeValue: value });
  const element = (tagName, ...childNodes) => ({ nodeType: 1, tagName, childNodes });
  const body = element('BODY',
    element('H3', text('3. SPECIFICATIONS TABLE')),
    element('P', element('STRONG', text('Category')), element('STRONG', text('Sub-specification')),
      element('STRONG', text('Value')), element('STRONG', text('MEMORY')), text('Card SlotNo')));
  const original = globalThis.DOMParser;
  globalThis.DOMParser = class { parseFromString() { return { body }; } };
  try {
    const converted = mobileTextFromClipboardHtml('<html>clipboard</html>');
    const result = parseMobileImport(converted, specs);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.sections.Memory[0].description, 'No');
  } finally {
    if (original === undefined) delete globalThis.DOMParser;
    else globalThis.DOMParser = original;
  }
});

test('reports missing categories and sub-specifications, then retries', () => {
  const text = `### 1. BASIC & SEO DETAILS
- **Mobile Name:** Oppo Reno 17
- **Release Date:** Coming Soon (Exp. release November 12, 2026)
### 2. RAM AND STORAGE
Configuration 1 10 GB 1 TB
### 3. SPECIFICATIONS TABLE
**BATTERY**Wireless100W**NEW CATEGORY**TestValue`;
  const first = parseMobileImport(text, specs);
  assert.equal(first.fields.expectedReleaseDate, undefined);
  assert.equal(first.fields.ramStorage, undefined);
  assert.equal(first.warnings.length, 2);
  assert.match(first.warnings.join(' '), /Wireless100W.*NEW CATEGORY/);
  const updatedSpecs = [...specs.map(s => s.name === 'Battery' ? { ...s, subnames: [...s.subnames, 'Wireless'] } : s),
    { name: 'New Category', subnames: ['Test'] }];
  const retry = parseMobileImport(text, updatedSpecs);
  assert.equal(retry.fields.ramStorage, undefined);
  assert.equal(retry.sections.Battery[0].description, '100W');
  assert.equal(retry.sections['New Category'][0].description, 'Value');
  assert.deepEqual(retry.warnings, []);
});

test('matches NEW-marked categories and sub-specifications already in the catalog', () => {
  const catalog = [{ name: 'EU LABEL', subnames: ['Energy', 'Battery', 'Free fall', 'Repairability'] }];
  const tables = [
    `| Category | Sub-specification | Value |
| --- | --- | --- |
| **[NEW] EU LABEL** | Energy | Class A |
| [NEW] EU LABEL | [NEW] Battery | 79:06h endurance, 1800 cycles |
| [new] EU LABEL | Free fall | Class A (300 falls) |
| [NEW] EU LABEL | Repairability | Class B |`,
    `**Category****Sub-specification****Value****[NEW] EU LABEL**EnergyClass A**[NEW] EU LABEL**[NEW] Battery79:06h endurance, 1800 cycles**[new] EU LABEL**Free fallClass A (300 falls)**[NEW] EU LABEL**RepairabilityClass B`,
  ];
  for (const table of tables) {
    const result = parseMobileImport(`### 3. SPECIFICATIONS TABLE\n${table}`, catalog);
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(result.sections['EU LABEL'].map(({ title, description }) => [title, description]), [
      ['Energy', 'Class A'], ['Battery', '79:06h endurance, 1800 cycles'],
      ['Free fall', 'Class A (300 falls)'], ['Repairability', 'Class B'],
    ]);
  }
});

test('still warns for missing NEW-marked entries and prefers literal catalog names', () => {
  const text = '### 3. SPECIFICATIONS TABLE\n| Category | Sub-specification | Value |\n| [NEW] EU LABEL | [NEW] Energy | Class A |';
  const missing = parseMobileImport(text, []);
  assert.match(missing.warnings[0], /Category not found: \[NEW\] EU LABEL/);
  const missingSubname = parseMobileImport(text, [{ name: 'EU LABEL', subnames: [] }]);
  assert.match(missingSubname.warnings[0], /Sub-specification not found.*\[NEW\] Energy/);
  const exact = parseMobileImport(text, [
    { name: 'EU LABEL', subnames: ['Energy'] },
    { name: '[NEW] EU LABEL', subnames: ['[NEW] Energy'] },
  ]);
  assert.equal(exact.sections['[NEW] EU LABEL'][0].title, '[NEW] Energy');
  assert.deepEqual(exact.warnings, []);
});

test('reads tab-separated and Markdown tables and preserves other section values on retry', () => {
  for (const table of [
    'Category\tSub-specification\tValue\nMEMORY\tCard Slot\tNo\nBATTERY\tCharging\t80W',
    '| Category | Sub-specification | Value |\n| --- | --- | --- |\n| **MEMORY** | Card Slot | No |\n| BATTERY | Charging | 80W |',
  ]) {
    const result = parseMobileImport(`### 3. SPECIFICATIONS TABLE\n${table}`, specs);
    assert.deepEqual(result.warnings, []);
    const merged = mergeImportedSections({
      Memory: [{ title: 'Card Slot', description: 'Old', link: 'https://example.com' }, { title: 'Internal', description: '256GB', link: '' }],
    }, result.sections);
    assert.equal(merged.Memory[0].description, 'No');
    assert.equal(merged.Memory[0].link, 'https://example.com');
    assert.equal(merged.Memory[1].description, '256GB');
    assert.equal(merged.Battery[0].description, '80W');
  }
});

test('imports rendered text without Markdown heading markers, including vertical table cells', () => {
  for (const table of [
    'Category\tSub-specification\tValue\nMEMORY\tCard Slot\tNo\nBATTERY\tCharging\t80W',
    'Category\nSub-specification\nValue\nMEMORY\nCard Slot\nNo\nBATTERY\nCharging\n80W',
  ]) {
    const text = `1. BASIC & SEO DETAILS
Mobile Name: Oppo Reno 17
2. RAM AND STORAGE
Configuration 1 12 GB 256 GB
3. SPECIFICATIONS TABLE
${table}`;
    const result = parseMobileImport(text, specs);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.fields.ramStorage, undefined);
    assert.equal(result.sections.Memory[0].description, 'No');
    assert.equal(result.sections.Battery[0].description, '80W');
  }
});

test('does not shift vertical table cells when a value is missing', () => {
  const result = parseMobileImport('3. SPECIFICATIONS TABLE\nCategory\nSub-specification\nValue\nMEMORY\nCard Slot\n\nBATTERY\nCharging\n80W', specs);
  assert.deepEqual(result.sections, {});
  assert.match(result.warnings[0], /empty cells/);
});

test('reports malformed specifications without modifying manual fields', () => {
  const text = `### 1. BASIC & SEO DETAILS
- **Mobile Name:** Unknown Phone
- **Release Date:** February 30, 2026
### 2. RAM AND STORAGE
Configuration 1 8 GB 256 GB
Configuration 2 7 GB 512 GB
### 3. SPECIFICATIONS TABLE
**MEMORY**MysteryFoo`;
  const result = parseMobileImport(text, specs);
  assert.equal(result.fields.ramStorage, undefined);
  assert.equal(result.fields.releaseDate, undefined);
  assert.equal(result.fields.brand, undefined);
  assert.equal(result.fields.model, undefined);
  assert.equal(result.warnings.length, 1);
});
