/** Справка к книге Библии. */
export type BookContext = {
  /** Кто писал. */
  author: string;
  /** Кому. */
  audience: string;
  /** Когда и где. */
  when: string;
  /** Что происходило вокруг. */
  setting: string;
  /** Главная мысль книги. */
  idea: string;
  /** [первая глава, последняя глава, главная мысль отрывка]. */
  parts: [number, number, string][];
};

/** Ключ — номер книги getBible (1–66). */
export type BookContextMap = Record<number, BookContext>;
