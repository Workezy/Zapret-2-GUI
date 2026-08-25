<div align="center">

# 🛡️ Zapret-2 GUI

**Современный и мощный графический интерфейс для zapret2 под Windows (x64)**  
*Обход замедлений YouTube (4K), блокировок Discord (Voice & Gateway) и DPI-фильтрации ТСПУ без использования сторонних VPN и потери скорости.*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6?logo=windows)](https://microsoft.com)
[![Zapret2 Core](https://img.shields.io/badge/Zapret2%20Core-v1.0.4%20(bol--van)-00ff88)](https://github.com/bol-van/zapret2)
[![Electron](https://img.shields.io/badge/Electron-39-47848F?logo=electron)](https://www.electronjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)](https://www.typescriptlang.org/)

</div>

---

## ⚡ Особенности и возможности

- 🚀 **Ядро zapret2 нового поколения**: Полная поддержка модульного движка десинхронизации пакетов с Lua-скриптами (`zapret-lib.lua` и `zapret-antidpi.lua`).
- 🎧 **Каталог стратегий Flowseal**: Все популярные пресеты из `zapret-discord-youtube` (Original, DROP QUIC, ALT 1, ALT 2, Fake TLS), полностью адаптированные под zapret2.
- 🧬 **10 авторских продвинутых стратегий**:
  1. *Anti-Reassembly (Seq Overlap + Midsld)* — обход продвинутых буферов ТСПУ
  2. *White-SNI Masquerade (gosuslugi.ru)* — маскировка под разрешённые домены
  3. *Triple-Pos Disorder (1 + sniext + midsld)* — тройное разрезание и перестановка
  4. *TCP MD5 Signature Desync* — десинхронизация через контрольные суммы MD5
  5. *Turbo YouTube Streamer (Fast-Cutoff n4)* — мгновенная отдача 4K-видеопотока
  6. *Discord Ultra-Voice (12x STUN Repeats)* — стабильный голос в каналах Discord
  7. *Universal HTTP/HTTPS (HostCase + TLS Split)*
  8. *Aggressive 16-Burst* — шторм фейковых пакетов для Ростелеком/ТТК
  9. *PadEncap TLS Length Obfuscation* — обход анализа длины пакета
  10. *Stealth Pure Split* — 100% чистый сплит без фейков
- 🔍 **Встроенный чекер и автоподбор стратегий**: Тестирует реальные эндпоинты Flowseal (`discord.com`, `gateway.discord.gg`, `youtube.com`, `googlevideo.com`, `gstatic.com`, `1.1.1.1`) через свежие сокеты с аппаратной защитой от сбоев интернета.
- ⚡ **Нулевая потеря скорости и пинга**: Благодаря технологии *Conntrack Cutoff (`--out-range=-s34228`)* zapret модифицирует только 1-й пакет рукопожатия TLS ClientHello, после чего весь гигабайтный поток идёт напрямую на максимальной скорости вашего провайдера.
- 🌐 **Встроенный локальный DNS-прокси**: Перехват и подмена DNS-ответов (UDP :53) со встроенным чекером резолвинга.
- 🗄️ **Раздельное хранение конфигураций**: Стратегии хранятся в отдельном файле `strategies.json`, который легко редактировать, импортировать и переносить.
- 🔔 **Системный трей Windows**: Сворачивание в трей при закрытии, уведомления Windows Balloon и Hot-Reload (мгновенная смена стратегии на лету).

---

## 📸 Скриншоты интерфейса

* **Dashboard**: Управление службой winws2 и DNS-прокси, статистика и журнал событий в реальном времени.
* **Каталог стратегий**: Выборочный бенчмарк стратегий, удобные карточки с откликом и детальный редактор Lua-атак.
* **DNS Подмена & Чекер**: Управление таблицей DNS-правил и проверка доступности через реальные сокеты.
* **Настройки & О программе**: Автозапуск, параметры трея и актуальная информация о ядре.

---

## 🛠️ Архитектура и технологии

```
[ Браузер / Discord ]
         ↓ (TLS ClientHello: SNI = youtube.com)
[ Драйвер ядра WinDivert64.sys ]
         ↓ (перехват по портам 80, 443, 50000-65535, исключая локальную сеть LAN)
[ winws2.exe (userspace процесс) ]
         ↓ (LuaJIT интерпретатор)
[ zapret-lib.lua + zapret-antidpi.lua ]
         ↓ (выполнение атак: fake sni, badseq, multidisorder, multisplit)
[ ТСПУ / DPI провайдера (обманут) ] ──> [ Сервер YouTube / Discord (успешно собирает TCP поток) ]
```

---

## 📦 Установка и запуск

### Вариант 1: Готовый бинарник из Releases (Рекомендуется)
1. Скачайте свежий установщик или Portable версию со страницы **[Releases](https://github.com/Workezy/Zapret-2-GUI/releases)**.
2. Запустите `zapret2 GUI.exe` (программа запросит права администратора для загрузки драйвера WinDivert).
3. Нажмите кнопку питания на странице **Dashboard** или перейдите в **Стратегии** и запустите **Автоподбор**.

### Вариант 2: Сборка из исходного кода
Требуется: **Node.js 18+** и **Git**.

```bash
# 1. Клонировать репозиторий
git clone https://github.com/Workezy/Zapret-2-GUI.git
cd Zapret-2-GUI

# 2. Установить зависимости
npm install

# 3. Запустить в режиме разработки
npm run dev

# 4. Собрать установочный пакет (.exe)
npm run package
```

---

## 🤝 Благодарности и авторы

* **[bol-van](https://github.com/bol-van/zapret2)** — автор гениального ядра `zapret` и `zapret2`, а также скриптов `zapret-antidpi.lua`.
* **[Flowseal](https://github.com/Flowseal/zapret-discord-youtube)** — автор лучших комбинаций параметров десинхронизации для YouTube и Discord.
* **[WinDivert](https://reqrypt.org/windivert.html)** — драйвер перехвата сетевых пакетов на уровне ядра Windows.

---

## 📄 Лицензия

Проект распространяется под открытой лицензией [MIT License](LICENSE).
Бинарные файлы `winws2.exe` и драйвер `WinDivert` являются собственностью их авторов (GNU GPL / LGPL).
