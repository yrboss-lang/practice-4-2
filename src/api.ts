import { Book } from './task1-types';

const API_URL = 'https://6b05ca20db01cf4636090c1b.mockapi.io/api/books';

interface BookDTO {
  id: string;
  title: string;
  author: string;
  year: number;
  rating: number;
}

function mapFromServer(dto: BookDTO): Book {
  return {
    id: dto.id,
    title: dto.title,
    authors: dto.author ? [dto.author] : [],
    year: dto.year,
    rating: dto.rating,
  };
}

function mapToServer(book: Book): BookDTO {
  return {
    id: book.id,
    title: book.title,
    author: book.authors[0] ?? '',
    year: book.year,
    rating: book.rating,
  };
}

export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const dtos: BookDTO[] = await response.json();
  return dtos.map(mapFromServer);
}

export async function saveBook(book: Book): Promise<Book> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapToServer(book)),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const dto: BookDTO = await response.json();
  return mapFromServer(dto);
}

export async function deleteBook(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}

/*
ТАБЛИЦА ДОКАЗАТЕЛЬСТВ
Действие в UI: Загрузка страницы | Метод: GET | URL: .../api/books | Статус: 200 | Тело: Массив с книгами (JSON)
Действие в UI: Добавление книги | Метод: POST | URL: .../api/books | Статус: 201 | Тело: Созданный объект с id
Действие в UI: Удаление книги | Метод: DELETE | URL: .../api/books/{id} | Статус: 200 | Тело: Пусто

ЧЕТЫРЕ ЭКСПЕРИМЕНТА
1. Без проверки response.ok и с испорченным URL (404) приложение зависнет на загрузке или упадет с ошибкой парсинга JSON. Fetch не считает 404 ошибкой, поэтому без проверки ok мы попытаемся прочитать страницу ошибки как JSON.
2. Без await перед response.json() в переменной dtos окажется Promise, а не массив. Приложение упадет на строке dtos.map, так как у Promise нет метода map.
3. Без заголовка Content-Type сервер не поймет, что мы передаем JSON. Книга создастся, но все ее поля (кроме id) будут пустыми.
4. Если написать authors: dto.author, компилятор TypeScript сразу подчеркнет ошибку типов (строка не может быть присвоена массиву строк). Код не запустится, это защита от неверных данных.

ОТВЕТЫ НА ВОПРОСЫ 13-17
13. Пустая база возвращает []. С одной книгой сервер возвращает массив объектов с полями title, author, year, rating и сгенерированным id.
14. При удалении уходит метод DELETE на URL .../api/books/{id}. Сервер возвращает статус 200 OK.
15. При создании книги сервер возвращает статус 201 Created и JSON с созданным объектом.
16. Открыть приложение в режиме инкогнито (или в другом браузере). Если книги отображаются, значит они на сервере, а не в локальном кэше.
17. CORS - механизм, разрешающий браузеру делать запросы к другому домену, если сервер это одобряет. В заголовках ответа сервера есть access-control-allow-origin: *, и в консоли нет ошибок CORS.
*/