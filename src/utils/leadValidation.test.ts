import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isHoneypotTriggered,
  normalizeEmail,
  validateLeadInput,
} from './leadValidation';

test('normalizeEmail trims whitespace and lowercases address', () => {
  assert.equal(normalizeEmail('  Owner@ApexHVAC.COM  '), 'owner@apexhvac.com');
});

test('isHoneypotTriggered detects non-empty bot input', () => {
  assert.equal(isHoneypotTriggered(''), false);
  assert.equal(isHoneypotTriggered('   '), false);
  assert.equal(isHoneypotTriggered(undefined), false);
  assert.equal(isHoneypotTriggered('https://spam.example'), true);
});

test('validateLeadInput rejects empty and malformed emails', () => {
  const empty = validateLeadInput({ email: '   ', source: 'hero' });
  assert.equal(empty.status, 'invalid');

  const noAt = validateLeadInput({ email: 'owner-apexhvac.com', source: 'hero' });
  assert.equal(noAt.status, 'invalid');

  const shortTld = validateLeadInput({ email: 'owner@shop.c', source: 'hero' });
  assert.equal(shortTld.status, 'invalid');

  const tooLong = validateLeadInput({
    email: `${'a'.repeat(250)}@shop.com`,
    source: 'hero',
  });
  assert.equal(tooLong.status, 'invalid');
});

test('validateLeadInput returns honeypot status when hidden field is filled', () => {
  const result = validateLeadInput({
    email: 'owner@shop.com',
    source: 'hero',
    honeypot: 'bot-filled',
  });
  assert.deepEqual(result, { status: 'honeypot' });
});

test('validateLeadInput returns clean payload with optional tier', () => {
  const heroLead = validateLeadInput({
    email: '  Dave@NorthHVAC.com ',
    source: 'hero',
  });
  assert.deepEqual(heroLead, {
    status: 'valid',
    payload: {
      email: 'dave@northhvac.com',
      source: 'hero',
    },
  });

  const tierLead = validateLeadInput({
    email: 'maria@metroair.com',
    source: 'pricing_tier',
    tier: 'Five-Day Workload Audit ($750)',
  });
  assert.deepEqual(tierLead, {
    status: 'valid',
    payload: {
      email: 'maria@metroair.com',
      source: 'pricing_tier',
      tier: 'Five-Day Workload Audit ($750)',
    },
  });
});
