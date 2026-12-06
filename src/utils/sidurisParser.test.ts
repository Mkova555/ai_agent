import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMediaFromReply,
  extractLinksFromText,
  extractYouTubeVideoId,
  makeConversationTitle,
  parseSidurisMessage,
} from './sidurisParser';

test('extractYouTubeVideoId parses standard, short, and shorts YouTube URLs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtu.be/9bZkp7q19f0?t=12'),
    '9bZkp7q19f0'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/shorts/abcDEF12345'),
    'abcDEF12345'
  );
  assert.equal(extractYouTubeVideoId('https://example.com/datasheet.pdf'), null);
});

test('extractLinksFromText ignores unsafe schemes and classifies videos vs links', () => {
  const text =
    'Pogledaj [Minimoog filter video](https://youtu.be/9bZkp7q19f0) i datasheet https://www.ti.com/lit/ds/symlink/tl072.pdf. Ignoriraj javascript:alert(1).';
  const links = extractLinksFromText(text);
  assert.equal(links.length, 2);
  assert.equal(links[0].type, 'video');
  assert.equal(links[0].videoId, '9bZkp7q19f0');
  assert.equal(links[0].title, 'Minimoog filter video');
  assert.equal(links[1].type, 'link');
  assert.equal(links[1].domain, 'ti.com');
});

test('parseSidurisMessage extracts valid schematic blocks and keeps invalid ones safe', () => {
  const reply = [
    'Evo proračuna RC filtra:',
    '```siduris-schematic',
    '{"kind":"rc","type":"lowpass","resistanceOhms":10000,"capacitanceNf":10}',
    '```',
    'Koristi NP0 kondenzator.',
  ].join('\n');

  const parsed = parseSidurisMessage(reply);
  assert.equal(parsed.schematics.length, 1);
  assert.equal(parsed.schematics[0].kind, 'rc');
  assert.equal(parsed.schematics[0].resistanceOhms, 10000);
  assert.equal(parsed.segments.length, 3);
  assert.equal(parsed.segments[1].kind, 'schematic');
});

test('buildMediaFromReply combines grounded links and inline schematics without duplicates', () => {
  const reply =
    '```siduris-schematic\n{"kind":"timer555","r1Ohms":1000,"r2Ohms":10000,"capacitanceUf":10}\n```\nDetalji na https://www.ti.com/lit/ds/symlink/ne555.pdf';
  const media = buildMediaFromReply(
    reply,
    [
      { url: 'https://www.ti.com/lit/ds/symlink/ne555.pdf', title: 'NE555 Datasheet' },
      { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: '555 Tutorial' },
    ],
    'conv-1',
    1700000000000
  );

  assert.equal(media.length, 3);
  assert.equal(media[0].type, 'schematic');
  assert.equal(media[1].type, 'link');
  assert.equal(media[1].title, 'NE555 Datasheet');
  assert.equal(media[2].type, 'video');
  assert.equal(media[2].videoId, 'dQw4w9WgXcQ');
});

test('makeConversationTitle trims whitespace and truncates cleanly', () => {
  assert.equal(makeConversationTitle('   RC filter   za DAC  '), 'RC filter za DAC');
  const long = makeConversationTitle('Izračunaj mi op-amp pretpojačalo za gitaru s TL072 na 12V napajanju i dodaj shemu');
  assert.ok(long.length <= 46);
  assert.ok(long.endsWith('…'));
});

test('parseSidurisMessage extracts structured siduris-calc blocks alongside schematics', () => {
  const text = [
    'Uvodni odlomak.',
    '```siduris-calc',
    '{"title":"Proračun RC filtra","formula":"fc = 1 / (2π·R·C)","steps":["R = 1.1 kΩ","C = 8.2 nF"],"result":"fc = 17.64 kHz","recommendation":"Koristi NP0 kondenzator"}',
    '```',
    '```siduris-schematic',
    '{"kind":"rc","type":"lowpass","resistanceOhms":1100,"capacitanceNf":8.2}',
    '```',
  ].join('\n');
  const parsed = parseSidurisMessage(text);
  assert.equal(parsed.calcs.length, 1);
  assert.equal(parsed.calcs[0].result, 'fc = 17.64 kHz');
  assert.equal(parsed.schematics.length, 1);
});
