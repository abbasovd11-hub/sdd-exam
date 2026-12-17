Правила для агента

Стек
React 19 + TypeScript (без any)
Vite, React Router DOM, Vitest
Данные: старт из JSON в src/data/, сохранение в localStorage

Команды
npm i — поставить пакеты
npm run dev — запустить
npm run build — собрать
npm test — тесты

Папки
src/data/ — services.json, bookings.json
src/types/ — типы
src/domain/ — цена, время, боксы, статусы
src/pages/ — страницы (/ , /time, /checkout, /bookings, мойщик)
src/components/ — шапка и остальное
specs/ — спека и задачи

Правила
1. Делаем по одной задаче из specs/tasks.md.
2. Не добавляем то, чего нет в specs/spec.md.
3. Не пишем any и @ts-ignore.
4. Всю логику (цена, время, боксы, статусы) кладём в src/domain/.
5. Нельзя дать поменять статус туда, куда нельзя по спеке — ни в кнопках, ни в коде.
6. Называем вещи теми же словами, что в словаре спеки.
7. Не ломаем старый код без дела.

Когда задача готова
- Всё по задаче сделано.
- npm run build и npx tsc --noEmit без ошибок.
- Тесты по задаче проходят (npm test).