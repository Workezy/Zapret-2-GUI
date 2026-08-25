<div align="center">

# 🛡️ Zapret-2 GUI

<<<<<<< Updated upstream
**Современный и мощный графический интерфейс для zapret2 под Windows (x64)**  
=======
**Современный и производительный графический интерфейс для управления zapret2 под Windows (x64)**  
*Утилита для настройки сетевых профилей десинхронизации, оптимизации сетевых пакетов YouTube и Discord, а также управления локальным DNS.*
>>>>>>> Stashed changes

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6?logo=windows)](https://microsoft.com)
[![Zapret2 Core](https://img.shields.io/badge/Zapret2%20Core-v1.0.4%20(bol--van)-00ff88)](https://github.com/bol-van/zapret2)

</div>

---

## ⚡ Особенности и возможности

<<<<<<< Updated upstream
- 🚀 **Ядро zapret2 нового поколения**
- 🎧 **Каталог стратегий**
- 🔍 **Встроенный чекер и автоподбор стратегий**
- ⚡ **Нулевая потеря скорости и пинга**
- 🌐 **Встроенный локальный DNS-прокси**: Перехват и подмена DNS-ответов (UDP :53) со встроенным чекером резолвинга.
- 🗄️ **Раздельное хранение конфигураций**: Стратегии хранятся в отдельном файле `strategies.json`, который легко редактировать, импортировать и переносить.

---

=======
- 🚀 **Ядро zapret2 нового поколения**: Полная поддержка модульного движка сетевой десинхронизации с исполнением Lua-скриптов (`zapret-lib.lua` и `zapret-antidpi.lua`).
- 🎧 **Каталог готовых пресетов Flowseal**: Набор популярных профилей для YouTube и Discord, адаптированных под синтаксис zapret2.
- 🧬 **10 авторских расширенных стратегий**:
  1. *Anti-Reassembly (Seq Overlap + Midsld)* — профиль с перекрытием номеров последовательностей
  2. *White-SNI Masquerade (gosuslugi.ru)* — профиль с маскировкой SNI заголовка
  3. *Triple-Pos Disorder (1 + sniext + midsld)* — тройное сегментирование и перестановка порядка
  4. *TCP MD5 Signature Desync* — десинхронизация TCP-сессий через контрольные суммы MD5
  5. *Turbo YouTube Streamer (Fast-Cutoff n4)* — профиль с быстрым отсечением для потокового видео
  6. *Discord Ultra-Voice (12x STUN Repeats)* — оптимизация UDP/STUN пакетов голосовых каналов
  7. *Universal HTTP/HTTPS (HostCase + TLS Split)*
  8. *Aggressive 16-Burst* — высокоинтенсивная генерация проверочных пакетов
  9. *PadEncap TLS Length Obfuscation* — модификация длины TLS-записей
  10. *Stealth Pure Split* — чистый сплит без дополнительных фейковых пакетов
- 🔍 **Автоматическое тестирование доступности**: Многопоточная проверка эндпоинтов (YouTube, Discord Gateway, Voice, Cloudflare, Google, DNS) через чистые TCP-сокеты.
- ⚡ **Технология Conntrack Cutoff (`--out-range=-s34228`)**: Модификация затрагивает только начальный этап рукопожатия TLS, после чего весь основной поток передается напрямую на полной скорости сетевого адаптера.
- 🌐 **Встроенный локальный DNS-сервер**: Перехват и перенаправление DNS-запросов (UDP :53) со встроенным чекером резолвинга.
- 🗄️ **Модульное хранение конфигураций**: Стратегии хранятся в файле `strategies.json`, доступном для редактирования и переноса.
- 🔔 **Интеграция с Windows**: Сворачивание в системный трей, уведомления и возможность смены стратегий на лету (Hot-Reload).

---

## 🛠️ Принцип работы

```
[ Приложение / Браузер ]
         ↓ (TLS ClientHello)
[ Драйвер сетевого перехвата WinDivert64.sys ]
         ↓ (порты 80, 443, 50000-65535, фильтрация локальной сети LAN)
[ winws2.exe ]
         ↓ (Lua-движок обработки пакетов)
[ zapret-lib.lua + zapret-antidpi.lua ]
         ↓ (выполнение правил десинхронизации)
[ Сетевой шлюз ] ──> [ Удаленный сервер ]
```

>>>>>>> Stashed changes
---

## 📦 Запуск приложения

### Готовый файл (Portable)
1. Скачайте файл **`Zapret-2 GUI.exe`** со страницы **[Releases](https://github.com/Workezy/Zapret-2-GUI/releases)**.
2. Запустите файл (требуются права администратора для работы с сетевым драйвером).
3. На панели **Dashboard** запустите службу или перейдите в раздел **Стратегии** для выбора и тестирования нужного профиля.

### Сборка из исходного кода
Требуется: **Node.js 18+** и **Git**.

```bash
# 1. Клонировать репозиторий
git clone https://github.com/Workezy/Zapret-2-GUI.git
cd Zapret-2-GUI

# 2. Установить зависимости
npm install

# 3. Запустить в режиме разработки
npm run dev

# 4. Собрать исполняемый файл (.exe)
npm run package
```

---

## 🤝 Благодарности

<<<<<<< Updated upstream
* **[bol-van](https://github.com/bol-van/zapret2)** — автор `zapret` и `zapret2`.
* **[Flowseal](https://github.com/Flowseal/zapret-discord-youtube)** — автор комбинаций параметров десинхронизации для YouTube и Discord.
=======
* **[bol-van](https://github.com/bol-van/zapret2)** — автор ядра `zapret2` и скриптов `zapret-antidpi.lua`.
* **[Flowseal](https://github.com/Flowseal/zapret-discord-youtube)** — автор профилей параметров десинхронизации.
* **[WinDivert](https://reqrypt.org/windivert.html)** — драйвер перехвата сетевых пакетов Windows.
>>>>>>> Stashed changes

---

## 📄 Лицензия

Проект распространяется под открытой лицензией [MIT License](LICENSE).
Бинарные файлы `winws2.exe` и драйвер `WinDivert` лицензированы их соответствующими авторами (GNU GPL / LGPL).
