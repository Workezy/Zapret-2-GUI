<div align="center">

# 🛡️ Zapret-2 GUI

**Современный и производительный графический интерфейс для управления zapret2 под Windows (x64)**  
*Утилита для настройки сетевых профилей десинхронизации, оптимизации сетевых пакетов YouTube и Discord, а также управления локальным DNS.*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6?logo=windows)](https://microsoft.com)
[![Zapret2 Core](https://img.shields.io/badge/Zapret2%20Core-v1.0.4%20(bol--van)-00ff88)](https://github.com/bol-van/zapret2)

</div>

---

## ⚡ Особенности и возможности

- 🚀 **Ядро zapret2 нового поколения**: Полная поддержка модульного движка сетевой десинхронизации с исполнением Lua-скриптов (`zapret-lib.lua` и `zapret-antidpi.lua`).
- 🎧 **Каталог готовых пресетов**
- 🔍 **Автоматическое тестирование доступности**
- 🌐 **Встроенный локальный DNS-сервер**: Перехват и перенаправление DNS-запросов (UDP :53) со встроенным чекером резолвинга.
- 🗄️ **Модульное хранение конфигураций**: Стратегии хранятся в файле `strategies.json`, доступном для редактирования и переноса.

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
---
<img width="1274" height="796" alt="image" src="https://github.com/user-attachments/assets/5e25e4e1-29ef-4175-b0e9-e15f6d2c5cbe" />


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

* **[bol-van](https://github.com/bol-van/zapret2)** — автор ядра `zapret2` и скриптов `zapret-antidpi.lua`.
* **[Flowseal](https://github.com/Flowseal/zapret-discord-youtube)** — за стратегии и TGproxy.

---

## 📄 Лицензия

Проект распространяется под открытой лицензией [MIT License](LICENSE).
Бинарные файлы `winws2.exe` и драйвер `WinDivert` лицензированы их соответствующими авторами (GNU GPL / LGPL).
