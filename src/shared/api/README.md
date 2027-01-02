# shared/api

### Как сделать запрос.

Для начала нужно сделать импорт.

```ts
import { useQuery } from "@vue/apollo-composable";
import { graphql } from "@/shared/api";
```

Типы запросов лежат в `generated/`. После того как добавили или изменили запрос, перезапустите `npm run codegen`.
`graphql` -- функция для написания запросов.
`useQuery` -- функция для выполнения запроса.
Пример:
Запрос на кол-во плагинов.

```ts
const PluginsCountQuery = graphql(`
  query PluginsCount {
    getAllPlugins(request: { pagination: { page: 0, pageSize: 1 } }) {
      pagination {
        totalCount
      }
    }
  }
`);
const { result, error } = useQuery(PluginsCountQuery);
```

При сборке `graphql()` заменяется готовым запросом, чтобы страница грузила только свои запросы (`build/inlineGraphqlDocuments.ts`). Поэтому запрос пишется прямо в вызове, строкой в обратных кавычках, и всегда с именем.

### Токены

Бэк при входе, регистрации и сбросе пароля отдаёт пару токенов: короткий `accessToken` и долгий `refreshToken`. Оба лежат в `localStorage`, работа с ними — в `token.ts`:

- `getToken()` и `getRefreshToken()` — прочитать;
- `setTokens(token, refreshToken)` — сохранить пару (это делает `useUserStore().logIn`);
- `removeTokens()` — стереть оба (выход или конец сессии).

`accessToken` сам прикладывается к запросам (`client.ts`). Если бэк ответил «не авторизован», клиент один раз вызывает `refreshTokens()` из `refresh.ts` (мутация `refreshToken`) и повторяет тот же запрос с новым токеном. Если несколько запросов упали одновременно, обновление всё равно одно. Не получилось обновить — токены стираются и человека отправляют на вход, как раньше. При загрузке приложения `useUserStore` тоже сначала пробует обновить просроченный токен, а не выходит сразу.

### Код возврата 401

При коде возврата 401 или ошибке `UNAUTHORIZED` клиент сначала пробует обновить токены (см. выше). Если не вышло или запрос уже был повторён, токены стираются и вызывается обработчик, заданный через `setUnauthorizedHandler`. Решение принимает чистая функция `shouldEndSession` в `session.ts`. Запрос с `context: { keepSession: true }` не завершает сессию на `UNAUTHORIZED` в ответе — так делает смена пароля, потому что неверный текущий пароль бэк отдаёт как `UNAUTHORIZED`. HTTP 401 завершает сессию всегда.

Чтобы обновить схему, когда бэкенд поменяется, скачайте её заново из репозитория бэка и перезапустите codegen. Команды выполняются из корня проекта:

```bash
mkdir -p schema
for name in common graph plugin profile schema statistic task; do
  curl -sSL -o schema/$name.graphqls https://raw.githubusercontent.com/wisetask/wise-task-gateway/main/src/main/resources/graphql/$name.graphqls
done
npm run codegen
```

После форматирования файла с запросом (`npm run format`) codegen тоже нужно перезапустить: он находит запрос по точному тексту.

### Кэш

`apolloClient` хранит ответы в `InMemoryCache`. Чтобы кэш правильно читал ответы с `... on TaskGraph` и `... on SolutionGraph`, ему нужно знать, какие типы реализуют интерфейсы `Task` и `Solution` — это `possibleTypes.ts`. Тест `possibleTypes.test.ts` сверяет список со схемой в `schema/`: если на бэке появится новый тип задачи или решения, тест упадёт, и его нужно дописать.

Кэш собирает `createCache` (`cache.ts`). Обычно Apollo считает объекты с одинаковыми `__typename` и `id` одним и тем же. У вершин `id` — просто номер внутри графа (1, 2, 3…), поэтому для `Vertex` стоит `keyFields: false`: вершины хранятся вместе со своим графом. Без этого вершина 1 одного графа подменяла вершину 1 другого. Если появится ещё тип, у которого `id` не уникален, добавьте его туда же.

`readCached(query, variables)` (`readCached.ts`) возвращает ответ из кэша или `null`, если такого запроса ещё не было. Так списки показывают прошлый ответ сразу, а свежий запрашивают как обычно с `fetchPolicy: "network-only"` (он сам перезаписывает кэш). `QueryData<typeof SomeQuery>` — тип ответа запроса, удобен для функций, которые принимают и ответ из кэша, и ответ сервера.
