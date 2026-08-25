<div align="center">

# 🛡️ Zapret-2 GUI

**Современный и мощный графический интерфейс для zapret2 под Windows (x64)**  

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6?logo=windows)](https://microsoft.com)
[![Zapret2 Core](https://img.shields.io/badge/Zapret2%20Core-v1.0.4%20(bol--van)-00ff88)](https://github.com/bol-van/zapret2)

</div>

---

## ⚡ Особенности и возможности

- 🚀 **Ядро zapret2 нового поколения**
- 🎧 **Каталог стратегий**
- 🔍 **Встроенный чекер и автоподбор стратегий**
- ⚡ **Нулевая потеря скорости и пинга**
- 🌐 **Встроенный локальный DNS-прокси**: Перехват и подмена DNS-ответов (UDP :53) со встроенным чекером резолвинга.
- 🗄️ **Раздельное хранение конфигураций**: Стратегии хранятся в отдельном файле `strategies.json`, который легко редактировать, импортировать и переносить.

---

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

* **[bol-van](https://github.com/bol-van/zapret2)** — автор `zapret` и `zapret2`.
* **[Flowseal](https://github.com/Flowseal/zapret-discord-youtube)** — автор комбинаций параметров десинхронизации для YouTube и Discord.

---

## 📄 Лицензия

Проект распространяется под открытой лицензией [MIT License](LICENSE).
Бинарные файлы `winws2.exe` и драйвер `WinDivert` являются собственностью их авторов (GNU GPL / LGPL).
