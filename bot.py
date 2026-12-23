import asyncio
import json
import os
import re
from datetime import date

from aiogram import Bot, Dispatcher, F
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
    WebAppInfo,
)
from dotenv import load_dotenv

from database import initialize_database, save_workout, upcoming_workouts


load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
WEBAPP_URL = os.getenv("WEBAPP_URL", "").strip()

dp = Dispatcher()


def app_keyboard() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [
                KeyboardButton(
                    text="📅 Запланувати тренування",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ]
        ],
        resize_keyboard=True,
        is_persistent=True,
    )


@dp.message(CommandStart())
async def start(message: Message) -> None:
    await message.answer(
        "Привіт! Тут можна скласти план тренування: вибери дату в календарі, "
        "час і напиши вправу або групу м’язів.\n\n"
        "Натисни кнопку нижче, щоб відкрити планувальник.",
        reply_markup=app_keyboard(),
    )


@dp.message(Command("help"))
async def help_command(message: Message) -> None:
    await message.answer(
        "Натисни «📅 Запланувати тренування», вибери день і час, "
        "додай вправу чи групу м’язів і збережи план.",
        reply_markup=app_keyboard(),
    )


@dp.message(Command("plans"))
async def plans_command(message: Message) -> None:
    plans = upcoming_workouts(message.from_user.id)
    if not plans:
        await message.answer(
            "Поки немає запланованих тренувань. Натисни кнопку нижче, щоб додати перше.",
            reply_markup=app_keyboard(),
        )
        return

    lines = ["🗓 Твої майбутні тренування:"]
    for workout_date, workout_time, workout in plans:
        formatted_date = date.fromisoformat(workout_date).strftime("%d.%m.%Y")
        lines.append(f"\n📆 {formatted_date} о {workout_time}\n💪 {workout}")
    await message.answer("\n".join(lines), reply_markup=app_keyboard())


@dp.message(F.web_app_data)
async def receive_workout(message: Message) -> None:
    try:
        payload = json.loads(message.web_app_data.data)
        workout_date = date.fromisoformat(payload.get("date", ""))
        workout_time = payload.get("time", "")
        description = payload.get("workout", "").strip()
    except (ValueError, TypeError, json.JSONDecodeError, AttributeError):
        await message.answer("Не вдалося прочитати план. Відкрий календар і спробуй ще раз.")
        return

    if not isinstance(workout_time, str) or not re.fullmatch(r"(?:[01]\d|2[0-3]):00", workout_time):
        await message.answer("Не вдалося прочитати час. Обери годину в календарі ще раз.")
        return
    if not description or len(description) > 100:
        await message.answer("Додай назву вправи або групу м’язів (до 100 символів).")
        return
    if workout_date < date.today():
        await message.answer("Ця дата вже минула. Відкрий планувальник і вибери майбутній день.")
        return

    save_workout(message.from_user.id, workout_date.isoformat(), workout_time, description)
    await message.answer(
        "✅ Тренування заплановано!\n\n"
        f"📆 {workout_date.strftime('%d.%m.%Y')} о {workout_time}\n"
        f"💪 {description}",
        reply_markup=app_keyboard(),
    )


async def main() -> None:
    if not BOT_TOKEN:
        raise SystemExit("Додай BOT_TOKEN у файл .env")
    if not WEBAPP_URL.startswith("https://"):
        raise SystemExit("WEBAPP_URL має бути HTTPS-адресою опублікованого Mini App")

    initialize_database()
    bot = Bot(token=BOT_TOKEN)
    try:
        await dp.start_polling(bot)
    finally:
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
