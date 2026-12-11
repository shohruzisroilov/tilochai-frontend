import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateBand, feedbackMessage } from '../src/components/ExamMode';

test('estimateBand: 1–5 o\'rtacha taxminiy band\'ga (0.5 qadam)', () => {
  assert.equal(estimateBand([1, 1, 1, 1]), 3);
  assert.equal(estimateBand([3, 3, 3, 3]), 5);
  assert.equal(estimateBand([5, 5, 5, 5]), 7);
  assert.equal(estimateBand([4, 4, 3, 3]), 5.5);
  assert.equal(estimateBand([4, 4, 3, 4]), 6);
  assert.equal(estimateBand([]), 0);
});

test('feedbackMessage: rasmiy emasligini aytadi va hamma mezonni yozadi', () => {
  const msg = feedbackMessage({ Fluency: 4, Vocabulary: 3, Grammar: 3, Pronunciation: 4 }, 'Aziza');
  assert.match(msg, /for Aziza/);
  assert.match(msg, /Fluency 4\/5 · Vocabulary 3\/5 · Grammar 3\/5 · Pronunciation 4\/5/);
  assert.match(msg, /Estimated band ≈ 5\.5/);
  assert.match(msg, /not an official score/);
});
