"""Update Letterboxd metadata and generate the data used by D3."""

import json
import time
from getpass import getpass
from pathlib import Path

import pandas as pd
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw"

DIARY_FILE = RAW / "diary.csv"
LEGACY_CACHE_FILE = RAW / "diary_complete.csv"
CACHE_FILE = RAW / "metadata_cache.csv"

BASE_URL = "https://api.themoviedb.org/3"

DIARY_COLS = [
    "tmdb_id", "Watched Date", "Rating", "Rewatch", "Tags"
]

FILM_COLS = [
    "tmdb_id", "Name", "Year", "original_title", "runtime_min",
    "original_language", "genres", "countries", "director",
    "writers", "cinematography", "editors", "composers", "top_cast"
]

LIST_COLS = [
    "genres", "countries", "director", "writers",
    "cinematography", "editors", "composers", "top_cast"
]

COUNTRY_MAP = {
    "United States of America": "United States"
}

METADATA_COLS = [
    col for col in FILM_COLS if col not in ("Name", "Year")
]




def create_session():
    session = requests.Session()
    retry = Retry(
        total=4,
        backoff_factor=1,
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["GET"]
    )
    session.mount("https://", HTTPAdapter(max_retries=retry))
    return session


def tmdb_request(session, api_key, endpoint, params=None):
    params = dict(params or {})
    params["api_key"] = api_key

    response = session.get(
        f"{BASE_URL}/{endpoint}",
        params=params,
        timeout=20
    )
    response.raise_for_status()
    return response.json()


def get_tmdb_id(session, api_key, title, year):
    results = tmdb_request(
        session, api_key, "search/movie",
        {"query": title, "year": int(year)}
    ).get("results", [])

    if not results:
        results = tmdb_request(
            session, api_key, "search/movie", {"query": title}
        ).get("results", [])

    candidates = [
        movie for movie in results
        if movie.get("release_date")
        and abs(int(movie["release_date"][:4]) - int(year)) <= 1
    ]

    return candidates[0]["id"] if candidates else None


def get_movie_details(session, api_key, tmdb_id):
    data = tmdb_request(
        session, api_key, f"movie/{int(tmdb_id)}",
        {"append_to_response": "credits"}
    )

    crew = data.get("credits", {}).get("crew", [])
    cast = sorted(
        data.get("credits", {}).get("cast", []),
        key=lambda person: person.get("order", 999)
    )

    def people_by_job(*jobs):
        return list(dict.fromkeys(
            person["name"] for person in crew
            if person.get("job") in jobs
        ))

    return {
        "tmdb_id": int(tmdb_id),
        "original_title": data.get("original_title"),
        "runtime_min": data.get("runtime"),
        "original_language": data.get("original_language"),
        "genres": [x["name"] for x in data.get("genres", [])],
        "countries": [
            x["name"] for x in data.get("production_countries", [])
        ],
        "director": people_by_job("Director"),
        "writers": people_by_job("Writer", "Screenplay", "Story"),
        "cinematography": people_by_job("Director of Photography"),
        "editors": people_by_job("Editor"),
        "composers": people_by_job("Original Music Composer"),
        "top_cast": [person["name"] for person in cast[:5]]
    }




def to_list(value):
    
    if isinstance(value, list):
        return value

    if not isinstance(value, str) or not value.strip():
        return []

    if value.lstrip().startswith("["):
        try:
            parsed = json.loads(value)
            if isinstance(parsed, list):
                return parsed
        except json.JSONDecodeError:
            pass

    return [part.strip() for part in value.split(",") if part.strip()]


def load_cache():
    source = CACHE_FILE if CACHE_FILE.exists() else LEGACY_CACHE_FILE
    if not source.exists():
        return {}

    old = pd.read_csv(source)
    old = old.rename(columns={"TMDB ID": "tmdb_id"})

    cache = {}
    for _, row in old.iterrows():
        if (pd.notna(row.get("tmdb_id"))
                and pd.notna(row.get("Name"))
                and pd.notna(row.get("Year"))
                and pd.notna(row.get("original_title"))
                and all(col in old.columns for col in METADATA_COLS)):
            key = (row["Name"], int(row["Year"]))
            details = {col: row.get(col) for col in METADATA_COLS}
            for col in LIST_COLS:
                details[col] = to_list(details[col])
            cache[key] = details

    return cache


def save_cache(cache):
    
    records = [
        {"Name": name, "Year": year, **details}
        for (name, year), details in cache.items()
    ]
    table = pd.DataFrame(records, columns=["Name", "Year"] + METADATA_COLS)

    
    for col in LIST_COLS:
        table[col] = table[col].apply(
            lambda value: json.dumps(to_list(value), ensure_ascii=False)
        )

    table.to_csv(CACHE_FILE, index=False)


def update_diary():
    diary = pd.read_csv(DIARY_FILE)
    diary["Year"] = pd.to_numeric(
        diary["Year"], errors="coerce"
    ).astype("Int64")

    cache = load_cache()
    records = []
    new_count = 0
    failures = []
    api_key = None

    with create_session() as session:
        for _, row in diary.iterrows():
            record = row.to_dict()
            name, year = row["Name"], row["Year"]

            if pd.isna(name) or pd.isna(year):
                failures.append((name, year))
                records.append(record)
                continue

            key = (name, int(year))

            if key not in cache:
                if api_key is None:
                    api_key = getpass("TMDB API key: ").strip()
                    if not api_key:
                        raise ValueError("No se introdujo una API key.")

                try:
                    tmdb_id = get_tmdb_id(session, api_key, *key)
                    if tmdb_id is None:
                        failures.append(key)
                        records.append(record)
                        continue

                    cache[key] = get_movie_details(
                        session, api_key, tmdb_id
                    )
                    new_count += 1
                    print(f"[{new_count}] {name} ({year}) → {tmdb_id}")

                    if new_count % 10 == 0:
                        save_cache(cache)

                    time.sleep(0.4)

                except requests.RequestException as exc:
                    
                    status = (
                        exc.response.status_code
                        if exc.response is not None else "No response"
                    )
                    print(f"Error TMDB: {name} ({year}), HTTP {status}")
                    if status in (401, 403):
                        save_cache(cache)
                        raise RuntimeError("Verifica tu API key de TMDB.") from None
                    failures.append(key)
                    records.append(record)
                    continue

                except (ValueError, KeyError):
                    failures.append(key)
                    records.append(record)
                    continue

            record.update(cache[key])
            records.append(record)

    save_cache(cache)
    print(f"Películas nuevas consultadas: {new_count}")

    if failures:
        print("Películas pendientes de revisar:")
        for name, year in dict.fromkeys(failures):
            print(f"  {name} ({year})")
        raise RuntimeError(
            "No se actualizaron los archivos públicos: faltan metadatos."
        )

    return pd.DataFrame(records)




def prepare_data(df):
    if df["tmdb_id"].isna().any():
        raise ValueError("Hay visionados sin tmdb_id.")

    df = df.copy()
    df["tmdb_id"] = df["tmdb_id"].astype(int)

    diary = df[DIARY_COLS].copy()
    films = df[FILM_COLS].drop_duplicates(subset="tmdb_id").copy()

    for table in (diary, films):
        table.columns = table.columns.str.lower().str.replace(" ", "_")

    films = films.rename(columns={"name": "title"})

    diary["watched_date"] = (
        pd.to_datetime(diary["watched_date"], errors="raise")
        .dt.strftime("%Y-%m-%d")
    )

    for col in LIST_COLS:
        films[col] = films[col].apply(to_list)

    films["countries"] = films["countries"].apply(
        lambda countries: list(dict.fromkeys(
            COUNTRY_MAP.get(country, country) for country in countries
        ))
    )

    return diary, films




def export_data(diary, films):
    missing = (~diary["tmdb_id"].isin(films["tmdb_id"])).sum()

    print(f"Total viewings: {len(diary)}")
    print(f"Unique films: {len(films)}")
    print(f"Unique IDs: {films['tmdb_id'].is_unique}")
    print(f"Missing references: {missing}")

    if missing or not films["tmdb_id"].is_unique:
        raise ValueError("La integridad de los datos no es correcta.")

    diary.to_csv(DATA / "diary.csv", index=False)
    films.to_json(
        DATA / "films.json",
        orient="records",
        force_ascii=False,
        indent=2
    )

    print("Datos exportados correctamente.")


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    df = update_diary()
    diary, films = prepare_data(df)
    export_data(diary, films)


if __name__ == "__main__":
    main()
