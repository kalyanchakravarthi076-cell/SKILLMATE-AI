import { describe, expect, it } from 'vitest';
import { AppError, extractAndParseJson } from '../utils/jsonParser.js';

describe('extractAndParseJson', () => {
  it('parses clean JSON objects', () => {
    expect(extractAndParseJson('{"jobTitle":"AI/ML Intern"}')).toEqual({
      jobTitle: 'AI/ML Intern'
    });
  });

  it('strips markdown json code fences', () => {
    const raw = '```json\n{"status":"ok","items":[1,2]}\n```';
    expect(extractAndParseJson(raw)).toEqual({ status: 'ok', items: [1, 2] });
  });

  it('extracts outermost JSON object when surrounded by prose', () => {
    const raw = 'Here is the analysis:\n{"role":"Intern","count":3}\nHope that helps!';
    expect(extractAndParseJson(raw)).toEqual({ role: 'Intern', count: 3 });
  });

  it('throws AppError on empty input', () => {
    expect(() => extractAndParseJson('')).toThrow(AppError);
  });

  it('throws AppError on malformed JSON', () => {
    expect(() => extractAndParseJson('{not valid json')).toThrow(AppError);
  });
});
