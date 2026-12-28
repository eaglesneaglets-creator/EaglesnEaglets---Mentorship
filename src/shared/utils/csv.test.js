import { describe, expect, it, vi } from 'vitest';
import { fetchAllPages, toCSV } from './csv';

describe('toCSV', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(toCSV(['Name', 'Amount'], [['Mensah, "Kofi"\nJr', 5]]))
      .toBe('"Name","Amount"\r\n"Mensah, ""Kofi""\nJr","5"');
  });

  it('stops names from running as spreadsheet formulas', () => {
    expect(toCSV(['Name'], [['=HYPERLINK("http://x")']])).toContain(`"'=HYPERLINK`);
    expect(toCSV(['Name'], [[-5]])).toContain('"-5"');
  });
});

describe('fetchAllPages', () => {
  it('collects every page', async () => {
    const fetchPage = vi.fn(async (page) => ({ rows: [page], totalPages: 3 }));
    expect(await fetchAllPages(fetchPage)).toEqual([1, 2, 3]);
  });
});
