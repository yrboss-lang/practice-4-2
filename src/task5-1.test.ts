/**
 * task5-1.test.ts — тесты для практики 5.1 (контракт источника данных + валидация).
 */

import { describe, it, expect } from "vitest";
import { parseBookList } from "../src/api";
import { initApp } from "../src/loading";
import type { BookSource, AsyncState } from "../src/loading";
import type { Book } from "../src/task1-types";

const validDto = {
  id: "b-101",
  title: "Солярис",
  author: "Станислав Лем",
  year: 1961,
  rating: 5,
};

// ИСПРАВЛЕНО: используем authors: string[] вместо author: string
const validBook: Book = {
  id: "b-101",
  title: "Солярис",
  authors: ["Станислав Лем"], 
  year: 1961,
  rating: 5,
};

// ===========================================================================
// 1. parseBookList — маппинг и валидация неизвестного ответа сервера
// ===========================================================================

describe("parseBookList — маппинг и валидация", () => {

  it("маппит одну корректную запись в Book", () => {
    const result = parseBookList([validDto]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("b-101");
    expect(result[0].title).toBe("Солярис");
    // ИСПРАВЛЕНО: обращаемся к authors[0]
    expect(result[0].authors[0]).toBe("Станислав Лем"); 
  });

  it("бросает books[i].field для повреждённой записи", () => {
    const damaged: unknown[] = [
      validDto,
      { ...validDto, id: "b-102", author: null },
    ];

    expect(() => parseBookList(damaged)).toThrow("books[1].author");
  });

  it("возвращает пустой массив для пустого ответа", () => {
    expect(parseBookList([])).toEqual([]);
  });

  it("бросает 'books' если корень не массив", () => {
    expect(() => parseBookList({})).toThrow("books");
    expect(() => parseBookList(42)).toThrow("books");
  });
});

// ===========================================================================
// 2. initApp — сценарий загрузки и публикация состояний в AsyncState
// ===========================================================================

describe("initApp — сценарий загрузки", () => {

  it("показывает пустой каталог после успешной загрузки", async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: async () => [] };

    await initApp(source, (state) => states.push(state));

    expect(states).toEqual([
      { status: "loading" },
      { status: "success", data: [] },
    ]);
  });

  it("показывает один Book после успешной загрузки", async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: async () => [validBook] };

    await initApp(source, (s) => states.push(s));

    expect(states).toEqual([
      { status: "loading" },
      { status: "success", data: [validBook] },
    ]);
  });

  it("публикует error с сообщением 4.1 при отказе источника", async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = {
      load: async () => { throw new Error("Источник недоступен"); },
    };

    await initApp(source, (s) => states.push(s));

    expect(states).toEqual([
      { status: "loading" },
      { status: "error", message: "Сбой сети. Не удалось загрузить книги." },
    ]);
  });

  it("повторный вызов после отказа завершается успехом (сценарий Retry)", async () => {
    const states: AsyncState<Book[]>[] = [];
    let attempts = 0;
    const source: BookSource = {
      load: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("Источник недоступен");
        return [];
      },
    };

    await initApp(source, (s) => states.push(s));
    await initApp(source, (s) => states.push(s));

    expect(states).toEqual([
      { status: "loading" },
      { status: "error", message: "Сбой сети. Не удалось загрузить книги." },
      { status: "loading" },
      { status: "success", data: [] },
    ]);
  });
});