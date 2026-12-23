import sqlite3
from pathlib import Path


DATABASE_PATH = Path(__file__).with_name("gym_plans.sqlite3")


def initialize_database() -> None:
    with sqlite3.connect(DATABASE_PATH) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS workouts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                workout_date TEXT NOT NULL,
                workout_time TEXT NOT NULL,
                workout TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS workouts_user_date_idx "
            "ON workouts (user_id, workout_date, workout_time)"
        )


def save_workout(user_id: int, workout_date: str, workout_time: str, workout: str) -> None:
    with sqlite3.connect(DATABASE_PATH) as connection:
        connection.execute(
            "INSERT INTO workouts (user_id, workout_date, workout_time, workout) "
            "VALUES (?, ?, ?, ?)",
            (user_id, workout_date, workout_time, workout),
        )


def upcoming_workouts(user_id: int) -> list[tuple[str, str, str]]:
    with sqlite3.connect(DATABASE_PATH) as connection:
        rows = connection.execute(
            "SELECT workout_date, workout_time, workout FROM workouts "
            "WHERE user_id = ? AND workout_date >= date('now', 'localtime') "
            "ORDER BY workout_date, workout_time, id",
            (user_id,),
        ).fetchall()
    return rows
